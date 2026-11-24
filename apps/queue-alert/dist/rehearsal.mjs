import { FEATURE_WIDTH, FEATURE_HEIGHT, learnEmptyView } from './detector.mjs';
import { WatchSession } from './watch-session.mjs';

const width = 960;
const height = 540;
const button = { x: 294, y: 301, width: 160, height: 52 };
const tile = { x: 208, y: 96, width: 544, height: 324 };
const phases = [
  { end: 1000, id: 'waiting' },
  { end: 1250, id: 'flash' },
  { end: 2000, id: 'clear' },
  { end: 4250, id: 'first' },
  { end: 7000, id: 'rearm' },
  { end: 9500, id: 'second' },
  { end: Infinity, id: 'complete' },
];
const instructions = {
  auto: {
    waiting: 'The customer area is empty. Zoom shows Ready below.',
    flash: 'A brief flicker crosses the empty area.',
    clear: 'The empty area returns.',
    first: 'The first customer appears automatically and moves in the tile.',
    rearm: 'The first customer left. The empty area returns.',
    second: 'A different customer appears in the same area.',
  },
  popup: {
    waiting: 'Learning the waiting view.', flash: 'A brief change appears in the selected area.',
    clear: 'The brief change has cleared.', first: 'First incoming call is showing.',
    rearm: 'The popup cleared. Waiting for the next call.', second: 'Second incoming call is showing.',
  },
};

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function label(ctx, text, x, y, size, color = '#e8f0f4') {
  ctx.fillStyle = color;
  ctx.font = size + 'px system-ui, sans-serif';
  ctx.fillText(text, x, y);
}
function oval(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  ctx.fill();
}
function paintPopup(canvas, phase) {
  const ctx = canvas.getContext('2d');
  const incoming = phase === 'first' || phase === 'second';
  rect(ctx, 0, 0, width, height, '#16212b');
  rect(ctx, 0, 0, width, 68, '#202e3b');
  label(ctx, 'Practice queue', 36, 44, 24);
  label(ctx, 'Ready', 827, 44, 20, '#79e0bd');
  rect(ctx, 248, 152, 452, 249, '#2b3947');
  label(ctx, incoming ? 'Incoming call' : 'Waiting for a call', 294, 219, 32);
  label(ctx, incoming ? 'Virtual finance queue' : 'Your status is Ready', 294, 262, 20, '#b9c9d1');
  if (incoming) {
    rect(ctx, button.x, button.y, button.width, button.height, '#3ab780');
    rect(ctx, 476, button.y, button.width, button.height, '#b95162');
    label(ctx, 'Accept', 342, 334, 20, '#061911');
    label(ctx, 'Decline', 522, 334, 20);
  } else if (phase === 'flash') {
    rect(ctx, button.x, button.y, button.width, button.height, '#c8d27b');
  }
}

function paintAuto(canvas, phase, elapsed) {
  const ctx = canvas.getContext('2d');
  rect(ctx, 0, 0, width, height, '#16212b');
  rect(ctx, 0, 0, width, 68, '#202e3b');
  label(ctx, 'Practice queue', 36, 44, 24);
  rect(ctx, tile.x, tile.y, tile.width, tile.height, '#202d3b');
  if (phase === 'first' || phase === 'second') {
    const first = phase === 'first';
    // The background, clothes and head all change between customers. Movement
    // within one session exercises continuous occupancy without a second alert.
    rect(ctx, tile.x, tile.y, tile.width, tile.height, first ? '#aab9be' : '#594b5c');
    ctx.save();
    ctx.beginPath();
    ctx.rect(tile.x, tile.y, tile.width, tile.height);
    ctx.clip();
    const x = (first ? 450 : 505) + 24 * Math.sin(elapsed / 290);
    const y = (first ? 239 : 229) + 7 * Math.cos(elapsed / 310);
    oval(ctx, x, y + 189, 141, 115, first ? '#35596e' : '#a26450');
    oval(ctx, x, y, 57, 74, first ? '#6b493c' : '#342c33');
    oval(ctx, x, y + 14, 46, 56, first ? '#c08b6e' : '#b58369');
    ctx.restore();
  } else {
    label(ctx, 'Waiting for a customer', 363, 267, 23, '#a9bcc8');
    // A mouse cursor wanders across the tile, including during calibration.
    const x = tile.x + 25 + (Math.floor(elapsed / 75) * 7) % (tile.width - 50);
    ctx.fillStyle = '#e4edf0';
    ctx.beginPath();
    ctx.moveTo(x, 177); ctx.lineTo(x + 4, 192); ctx.lineTo(x + 13, 188); ctx.fill();
    if (phase === 'flash') rect(ctx, tile.x, tile.y, tile.width, tile.height, '#8099ad');
  }
  rect(ctx, 0, 460, width, 80, '#202e3b');
  oval(ctx, 52, 501, 7, 7, '#79e0bd');
  label(ctx, 'Ready', 70, 509, 21, '#b9f4dd');
}

/** The synthetic queue runs through the same local watch session as live capture. */
export class Rehearsal {
  constructor(options = {}, makeCanvas = () => document.createElement('canvas')) {
    // Preserve the timestamp-only constructor used by the original popup drill.
    const legacy = typeof options === 'number';
    this.startTime = legacy ? options : options.startTime ?? performance.now();
    this.mode = legacy ? 'popup' : options.mode ?? 'auto';
    if (!Object.hasOwn(instructions, this.mode)) throw new Error('Unknown rehearsal mode.');
    this.source = makeCanvas();
    this.source.width = width;
    this.source.height = height;
    this.crop = this.mode === 'auto' ? tile : button;
    this.area = Object.freeze({
      x: this.crop.x / width, y: this.crop.y / height,
      width: this.crop.width / width, height: this.crop.height / height,
    });
    const sample = makeCanvas();
    sample.width = FEATURE_WIDTH;
    sample.height = FEATURE_HEIGHT;
    this.sampleContext = sample.getContext('2d', { willReadFrequently: true });
    this.session = new WatchSession();
    this.detections = [];
    this.phase = 'waiting';
    this.sawFlash = false;
    let baseline;
    if (this.mode === 'auto') {
      const frames = [];
      for (let i = 0; i < 8; i++) {
        paintAuto(this.source, this.phase, i * 100);
        frames.push(this.sample());
      }
      baseline = learnEmptyView(frames);
      paintAuto(this.source, this.phase, 0);
    } else {
      paintPopup(this.source, this.phase);
      baseline = this.sample();
    }
    // These setup flags belong only to the local practice capture. No alert is sent.
    this.session.start({ mode: this.mode, baseline, initialFrame: this.sample(),
      phoneVerified: true, captureReady: true, online: true });
  }

  sample() {
    const context = this.sampleContext;
    const { x, y, width: w, height: h } = this.crop;
    context.drawImage(this.source, x, y, w, h, 0, 0, FEATURE_WIDTH, FEATURE_HEIGHT);
    return context.getImageData(0, 0, FEATURE_WIDTH, FEATURE_HEIGHT).data;
  }

  step(now = performance.now()) {
    const elapsed = Math.max(0, now - this.startTime);
    const phase = phases.find(candidate => elapsed < candidate.end);
    if (this.mode === 'auto') paintAuto(this.source, phase.id, elapsed);
    else if (phase.id !== this.phase) paintPopup(this.source, phase.id);
    this.phase = phase.id;
    if (this.phase === 'flash') this.sawFlash = true;

    const done = this.phase === 'complete';
    if (done && this.session.active) this.session.stop();
    const event = this.session.sample(this.sample(), now);
    const edge = event?.kind === 'call';
    if (edge) this.detections.push(this.phase);

    const count = this.detections.length;
    const passed = done
      ? this.sawFlash && count === 2 && this.detections[0] === 'first' && this.detections[1] === 'second'
      : null;
    let message = instructions[this.mode][this.phase];
    if (passed === true) message = this.mode === 'auto'
      ? 'Both customers triggered one alert each. Ready stayed visible throughout.'
      : 'Both calls detected once. The brief change was ignored.';
    if (passed === false) message = 'The rehearsal missed a check. Keep this tab visible and try again.';
    return { phase: this.phase, message, done, passed, count, edge };
  }
}
