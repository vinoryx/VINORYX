/** Local-only image comparison. No storage, timers, DOM, or network calls. */
export const FEATURE_WIDTH = 48;
export const FEATURE_HEIGHT = 24;

function assertFrame(frame, expectedLength) {
  if (!frame || !Number.isInteger(frame.length) || frame.length < 4 || frame.length % 4 !== 0) {
    throw new TypeError('A nonempty RGBA frame is required.');
  }
  if (expectedLength !== undefined && frame.length !== expectedLength) {
    throw new RangeError('All RGBA frames must have the same dimensions.');
  }
}

/** Downsample a normalized crop, using nearest pixel centers. */
export function sampleRGBA(data, width, height, roi = null, outWidth = FEATURE_WIDTH, outHeight = FEATURE_HEIGHT) {
  assertFrame(data);
  if (![width, height, outWidth, outHeight].every(n => Number.isInteger(n) && n > 0) || data.length !== width * height * 4) {
    throw new RangeError('Image dimensions must match the RGBA frame.');
  }
  const crop = roi || { x: 0, y: 0, width: 1, height: 1 };
  if (![crop.x, crop.y, crop.width, crop.height].every(Number.isFinite) || crop.x < 0 || crop.y < 0 || crop.width <= 0 || crop.height <= 0 || crop.x + crop.width > 1.000001 || crop.y + crop.height > 1.000001) {
    throw new RangeError('Crop must be a normalized rectangle inside the image.');
  }
  const output = new Uint8ClampedArray(outWidth * outHeight * 4);
  for (let y = 0; y < outHeight; y++) {
    const sourceY = Math.min(height - 1, Math.floor((crop.y + (y + 0.5) / outHeight * crop.height) * height));
    for (let x = 0; x < outWidth; x++) {
      const sourceX = Math.min(width - 1, Math.floor((crop.x + (x + 0.5) / outWidth * crop.width) * width));
      const sourceIndex = (sourceY * width + sourceX) * 4;
      const targetIndex = (y * outWidth + x) * 4;
      output[targetIndex] = data[sourceIndex];
      output[targetIndex + 1] = data[sourceIndex + 1];
      output[targetIndex + 2] = data[sourceIndex + 2];
      output[targetIndex + 3] = 255;
    }
  }
  return output;
}

function compare(a, b) {
  let total = 0;
  let changed = 0;
  for (let i = 0; i < a.length; i += 4) {
    const red = Math.abs(a[i] - b[i]);
    const green = Math.abs(a[i + 1] - b[i + 1]);
    const blue = Math.abs(a[i + 2] - b[i + 2]);
    total += red + green + blue;
    if (Math.max(red, green, blue) > 35) changed++;
  }
  return { distance: total / (a.length / 4 * 3 * 255), changed: changed / (a.length / 4) };
}

/**
 * Baseline mode detects a fraction of substantially changed pixels. Pattern mode
 * additionally requires a closer match to the incoming reference than to idle.
 * Scores are normalized to 0..1. A smaller threshold is more sensitive in
 * baseline mode, but stricter in pattern mode (maximum target distance).
 */
export function classify(frame, baseline, target = null, threshold = 0.18) {
  assertFrame(frame);
  assertFrame(baseline, frame.length);
  if (target) assertFrame(target, frame.length);
  if (!Number.isFinite(threshold) || threshold <= 0 || threshold > 1) {
    throw new RangeError('Threshold must be greater than 0 and at most 1.');
  }
  const base = compare(frame, baseline);
  const incoming = target ? compare(frame, target) : null;
  const match = incoming
    ? incoming.distance <= threshold && incoming.distance + 0.025 < base.distance && base.changed >= 0.06
    : base.changed >= threshold;
  const clear = incoming
    ? base.distance <= 0.035 && base.changed <= 0.08
    : base.changed <= Math.min(0.08, threshold * 0.35);
  return {
    match,
    clear,
    changed: base.changed,
    baselineDistance: base.distance,
    targetDistance: incoming ? incoming.distance : null,
    mode: incoming ? 'pattern' : 'change',
  };
}

const presencePixels = FEATURE_WIDTH * FEATURE_HEIGHT;
const blockWidth = 8;
const blockHeight = 6;
const blockColumns = FEATURE_WIDTH / blockWidth;
const blockCount = blockColumns * (FEATURE_HEIGHT / blockHeight);

/** Learn the observed range of the empty participant area, in memory only. */
export function learnEmptyView(frames) {
  if (!Array.isArray(frames) || frames.length < 4) {
    throw new Error('Capture the empty area for at least four frames and try again.');
  }
  for (const frame of frames) assertFrame(frame, presencePixels * 4);
  const minimum = new Uint8ClampedArray(frames[0]);
  const maximum = new Uint8ClampedArray(frames[0]);
  const stable = new Uint8Array(presencePixels);
  let stableCount = 0;
  for (let pixel = 0; pixel < presencePixels; pixel++) {
    const i = pixel * 4;
    let range = 0;
    for (let c = i; c < i + 3; c++) {
      for (let f = 1; f < frames.length; f++) {
        minimum[c] = Math.min(minimum[c], frames[f][c]);
        maximum[c] = Math.max(maximum[c], frames[f][c]);
      }
      range = Math.max(range, maximum[c] - minimum[c]);
    }
    // Exclude animated empty-view pixels from both scoring and its denominator.
    if (range <= 26) {
      stable[pixel] = 1;
      stableCount++;
    }
  }
  if (stableCount < presencePixels * 0.78) {
    throw new Error('The empty area was moving. Choose a still part of the empty participant area and save it again.');
  }
  return { minimum, maximum, stable, stableCount };
}

/** Detect new visual content without matching a particular person's image. */
export function classifyPresence(frame, model, threshold = 0.18) {
  assertFrame(frame, presencePixels * 4);
  if (!model || model.stable?.length !== presencePixels ||
      model.minimum?.length !== frame.length || model.maximum?.length !== frame.length ||
      !Number.isInteger(model.stableCount) || model.stableCount < 1) {
    throw new Error('Save a fresh empty participant area before watching.');
  }
  if (!Number.isFinite(threshold) || threshold <= 0 || threshold > 1) {
    throw new RangeError('Threshold must be greater than 0 and at most 1.');
  }
  const blocks = new Uint8Array(blockCount);
  let changedCount = 0;
  for (let y = 0; y < FEATURE_HEIGHT; y++) {
    for (let x = 0; x < FEATURE_WIDTH; x++) {
      const pixel = y * FEATURE_WIDTH + x;
      if (!model.stable[pixel]) continue;
      const i = pixel * 4;
      for (let c = i; c < i + 3; c++) {
        if (frame[c] < model.minimum[c] - 22 || frame[c] > model.maximum[c] + 22) {
          changedCount++;
          blocks[Math.floor(y / blockHeight) * blockColumns + Math.floor(x / blockWidth)]++;
          break;
        }
      }
    }
  }
  // Require a visible patch spanning adjacent blocks. This rejects scattered
  // text/pointer noise even when the user turns the sensitivity up.
  const minPerBlock = 12;
  const coherent = blocks.some((count, i) => count >= minPerBlock &&
    ((i % blockColumns !== 0 && blocks[i - 1] >= minPerBlock) ||
     (i >= blockColumns && blocks[i - blockColumns] >= minPerBlock)));
  const changed = changedCount / model.stableCount;
  return {
    match: coherent && changed >= threshold,
    clear: changed <= Math.min(0.10, threshold * 0.5),
    changed
  };
}

/** Elapsed-time debounce, one alert per event, with stable-clear rearming. */
export class Gate {
  constructor({ holdMs = 700, clearMs = 2000, cooldownMs = 8000, maxGapMs = 2000 } = {}) {
    if (![holdMs, clearMs, cooldownMs, maxGapMs].every(n => Number.isFinite(n) && n >= 0)) {
      throw new RangeError('Gate durations must be nonnegative milliseconds.');
    }
    this.holdMs = holdMs;
    this.clearMs = clearMs;
    this.cooldownMs = cooldownMs;
    this.maxGapMs = maxGapMs;
    this.reset();
  }

  reset() {
    this.latched = false;
    this.matchSince = null;
    this.clearSince = null;
    this.lastAlert = -Infinity;
    this.lastTick = null;
  }

  interrupt() {
    // Preserve an existing event; an unobserved interval is neither a new
    // arrival nor evidence that the participant area stayed empty.
    this.matchSince = null;
    this.clearSince = null;
    this.lastTick = null;
  }

  tick(match, clear, now) {
    if (!Number.isFinite(now)) throw new TypeError('A finite monotonic timestamp is required.');
    // A long stalled capture must not count as continuously observed evidence.
    if (this.lastTick !== null && (now < this.lastTick || now - this.lastTick > this.maxGapMs)) {
      this.interrupt();
    }
    this.lastTick = now;
    if (this.latched) {
      if (clear && !match) {
        if (this.clearSince === null) this.clearSince = now;
        if (now - this.clearSince >= this.clearMs) {
          this.latched = false;
          this.matchSince = null;
          this.clearSince = null;
        }
      } else {
        this.clearSince = null;
      }
      return false;
    }
    if (!match) {
      this.matchSince = null;
      return false;
    }
    if (this.matchSince === null) this.matchSince = now;
    if (now - this.matchSince >= this.holdMs && now - this.lastAlert >= this.cooldownMs) {
      this.latched = true;
      this.lastAlert = now;
      this.matchSince = null;
      this.clearSince = null;
      return true;
    }
    return false;
  }
}
