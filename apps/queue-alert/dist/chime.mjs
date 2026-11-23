// One Web Audio source owns the entire ring. The audio clock enforces the time
// limit even if the page's JavaScript timers pause.
const cycleSeconds = 1.65;
const previewSeconds = 0.81;
const callSeconds = 15;
const rampSeconds = 0.014;
const maximumGain = 0.85;

let context;
let ringBuffer;
let active;
let selectedSound = 'clear';
export function audioHealth() { return context?.state || 'not-initialized'; }

export async function prepareChime() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) throw new Error('This browser cannot play the desk ringer.');
  context ??= new Audio();
  await context.resume();
  if (context.state !== 'running') {
    throw new Error('Allow sound in this browser, then preview the desk ringer.');
  }
  ringBuffer ??= createRingBuffer(context);
}

function createRingBuffer(audio, sound = selectedSound) {
  const rate = audio.sampleRate;
  const buffer = audio.createBuffer(1, Math.ceil(rate * cycleSeconds), rate);
  const samples = buffer.getChannelData(0);
  const factor = sound === 'soft' ? 0.64 : sound === 'bright' ? 1.28 : 1;
  const bursts = [
    { start: 0.015, duration: 0.28, lower: 730, upper: 1020 },
    { start: 0.385, duration: 0.36, lower: 840, upper: 1150 },
  ];
  for (const { start, duration, lower, upper } of bursts) {
    const offset = Math.round(start * rate);
    for (let i = 0; i < Math.floor(duration * rate); i++) {
      const t = i / rate;
      const envelope = Math.min(1, t / 0.012, (duration - t) / 0.045);
      const phase = 2 * Math.PI * t;
      const tone = 0.57 * Math.sin(lower * factor * phase) + 0.32 * Math.sin(upper * factor * phase)
        + 0.11 * Math.sin(lower * 2 * factor * phase);
      samples[offset + i] = tone * envelope;
    }
  }
  return buffer;
}

function ring(volumePercent, repeat) {
  if (!context || context.state !== 'running' || !ringBuffer) return false;
  stopChime();
  const requested = Number(volumePercent);
  const percent = Number.isFinite(requested) ? Math.max(0, Math.min(100, requested)) : 85;
  if (percent === 0) return true;
  const peak = maximumGain * (percent / 100);
  const start = context.currentTime;
  const duration = repeat ? callSeconds : previewSeconds;
  const source = context.createBufferSource();
  const output = context.createGain();
  source.buffer = ringBuffer;
  source.loop = repeat;
  source.connect(output);
  output.connect(context.destination);
  output.gain.setValueAtTime(0, start);
  output.gain.linearRampToValueAtTime(peak, start + rampSeconds);
  output.gain.setValueAtTime(peak, start + duration - rampSeconds);
  output.gain.linearRampToValueAtTime(0, start + duration);
  const playback = { source, output, start, peak, end: start + duration };
  source.onended = () => {
    source.disconnect();
    output.disconnect();
    if (active === playback) active = null;
  };
  active = playback;
  source.start(start);
  source.stop(playback.end);
  return true;
}

function chooseSound(sound) { if (['clear','soft','bright'].includes(sound) && sound !== selectedSound) {selectedSound=sound;if(context)ringBuffer=createRingBuffer(context);} }
export function startCallRing(volumePercent = 85, sound = 'clear') {
  chooseSound(sound);
  return ring(volumePercent, true);
}

export function previewChime(volumePercent = 85, sound = 'clear') {
  chooseSound(sound);
  return ring(volumePercent, false);
}

export function stopChime() {
  if (!active) return;
  const { source, output, start, peak, end } = active;
  active = null;
  const now = context.currentTime;
  if (now >= end) return;
  const fadeEnd = Math.min(now + rampSeconds, end);
  const level = peak * Math.max(0, Math.min(1, (now - start) / rampSeconds, (end - now) / rampSeconds));
  output.gain.cancelScheduledValues(now);
  output.gain.setValueAtTime(level, now);
  output.gain.linearRampToValueAtTime(0, fadeEnd);
  source.stop(fadeEnd);
}
