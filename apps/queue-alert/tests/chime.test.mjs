import assert from 'node:assert/strict';
import test from 'node:test';
import { prepareChime, previewChime, startCallRing, stopChime } from '../dist/chime.mjs';

class FakeAudio {
  static instance;
  constructor() {
    FakeAudio.instance = this;
    this.currentTime = 10;
    this.state = 'suspended';
    this.sampleRate = 8000;
    this.destination = {};
    this.sources = [];
    this.gains = [];
    this.buffers = [];
  }
  async resume() { this.state = 'running'; }
  createBuffer(channels, frames, sampleRate) {
    const data = new Float32Array(frames);
    const buffer = { numberOfChannels: channels, sampleRate, getChannelData: () => data };
    this.buffers.push(buffer);
    return buffer;
  }
  createBufferSource() {
    const source = {
      start(time) { this.started = time; },
      stop(time) { this.ends ??= []; this.ends.push(time); },
      connect(output) { this.output = output; },
      disconnect() { this.disconnected = true; },
    };
    this.sources.push(source);
    return source;
  }
  createGain() {
    const changes = [];
    const node = {
      connect(output) { this.output = output; },
      disconnect() { this.disconnected = true; },
      gain: {
        changes,
        setValueAtTime(value, time) { changes.push(['set', value, time]); },
        linearRampToValueAtTime(value, time) { changes.push(['ramp', value, time]); },
        cancelScheduledValues(time) { changes.push(['cancel', time]); },
      },
    };
    this.gains.push(node);
    return node;
  }
}

test('PC alerts stop after 15 audio-clock seconds, later alerts can ring, and preview/volume/cancellation share one context', async () => {
  assert.equal(startCallRing(100), false);
  globalThis.window = { AudioContext: FakeAudio };
  try {
    await prepareChime();
    const audio = FakeAudio.instance;
    assert.equal(audio.sources.length, 0);
    const waveform = audio.buffers[0].getChannelData(0);
    assert.ok(waveform.every(value => Math.abs(value) <= 1));
    assert.ok(waveform.slice(150, 1800).some(value => Math.abs(value) > 0.5));
    assert.ok(waveform.slice(2650, 2900).every(value => value === 0));
    assert.ok(waveform.slice(3400, 5000).some(value => Math.abs(value) > 0.5));
    assert.equal(startCallRing(300), true);
    const [source] = audio.sources;
    const [output] = audio.gains;
    assert.equal(source.loop, true);
    assert.deepEqual(source.ends, [25], 'the audio clock bounds the real alert even if JavaScript timers stop');
    assert.deepEqual(output.gain.changes.at(-1), ['ramp', 0, 25]);
    assert.equal(output.gain.changes[1][1], 0.85);
    assert.ok(output.gain.changes.every(change => Number.isFinite(change[2])), 'audio automation never receives Infinity');

    audio.currentTime = 10.5;
    assert.equal(previewChime(50), true);
    assert.ok(source.ends.at(-1) < 10.52, 'starting a preview cancels the previous call ring');
    const preview = audio.sources[1];
    assert.equal(preview.loop, false);
    assert.equal(preview.ends[0], 11.31);
    assert.equal(audio.gains[1].gain.changes[1][1], 0.425);
    source.onended();
    assert.ok(source.disconnected && output.disconnected);

    audio.currentTime = 10.8;
    stopChime();
    stopChime();
    assert.equal(preview.ends.length, 2);
    assert.ok(preview.ends.at(-1) < 10.82, 'prior onended does not cancel the new source ownership');
    assert.deepEqual(audio.gains[1].gain.changes.at(-1), ['ramp', 0, preview.ends.at(-1)]);
    preview.onended();
    assert.ok(preview.disconnected && audio.gains[1].disconnected);

    audio.currentTime = 12;
    assert.equal(startCallRing(50), true);
    const automatic = audio.sources[2];
    assert.equal(automatic.loop, true);
    assert.deepEqual(automatic.ends, [27]);
    audio.currentTime = 27;
    automatic.onended();
    assert.ok(automatic.disconnected && audio.gains[2].disconnected);
    audio.currentTime = 32;
    assert.equal(startCallRing(75), true, 'a completed alert does not prevent the next activity from ringing');
    const later = audio.sources[3];
    assert.equal(later.started, 32);
    assert.deepEqual(later.ends, [47]);
    assert.equal(audio.gains[3].gain.changes[1][1], 0.6375);
    automatic.onended();
    audio.currentTime = 33;
    stopChime();
    assert.equal(later.ends.length, 2, 'a stale onended callback cannot clear later playback ownership');
    assert.ok(later.ends.at(-1) < 33.02);
    later.onended();
    assert.equal(previewChime(-8), true);
    assert.equal(audio.sources.length, 4, 'muting creates no new sound source');
    await prepareChime();
    assert.equal(FakeAudio.instance, audio);
    assert.equal(audio.buffers.length, 1);
  } finally {
    stopChime();
    delete globalThis.window;
  }
});
