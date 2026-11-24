// Capture state and activity recognition have no notification/audio dependencies.
// References move only AFTER comparison, so small accumulating changes survive.
export const SENSITIVITY = Object.freeze({
  high: { delta: 16, localPixels: 3, globalRatio: 0.0004 },
  balanced: { delta: 26, localPixels: 6, globalRatio: 0.0015 },
  low: { delta: 42, localPixels: 12, globalRatio: 0.005 },
});

export function frameDifference(current, reference, width, sensitivity = 'high') {
  if (!current || !reference || current.length !== reference.length || current.length % 4 || !width || (current.length / 4) % width) throw new Error('Capture frame dimensions do not match.');
  const config = SENSITIVITY[sensitivity] || SENSITIVITY.high;
  const count = current.length / 4, height = count / width, columns = Math.ceil(width / 16);
  const tiles = new Uint16Array(columns * Math.ceil(height / 16));
  // Full-window captures are mostly stationary. Skip exact RGBA matches with
  // one native pixel read; the per-channel sensitivity test still handles
  // actual changes and typed-array views with unaligned offsets.
  const aligned = current.byteOffset % 4 === 0 && reference.byteOffset % 4 === 0;
  const currentPixels = aligned ? new Uint32Array(current.buffer, current.byteOffset, count) : null;
  const referencePixels = aligned ? new Uint32Array(reference.buffer, reference.byteOffset, count) : null;
  let changed = 0, coherent = 0, maxTile = 0, previous = -2, hash = 2166136261;
  let left = width, top = height, right = -1, bottom = -1;
  for (let p = 0; p < count; p++) {
    if (aligned && currentPixels[p] === referencePixels[p]) continue;
    const i = p * 4;
    const delta = Math.max(Math.abs(current[i] - reference[i]), Math.abs(current[i+1] - reference[i+1]), Math.abs(current[i+2] - reference[i+2]));
    if (delta < config.delta) continue;
    const x = p % width, y = Math.floor(p / width), tile = Math.floor(y / 16) * columns + Math.floor(x / 16);
    changed++; maxTile = Math.max(maxTile, ++tiles[tile]);
    const up=i-width*4;
    const vertical=y>0&&Math.max(Math.abs(current[up]-reference[up]),Math.abs(current[up+1]-reference[up+1]),Math.abs(current[up+2]-reference[up+2]))>=config.delta;
    if (previous === p - 1 && x || vertical) coherent++;
    previous = p;
    left = Math.min(left,x); top = Math.min(top,y); right = Math.max(right,x); bottom = Math.max(bottom,y);
    hash = Math.imul(hash ^ (p + (current[i] >> 3) * 31 + (current[i+1] >> 3) * 17 + (current[i+2] >> 3)), 16777619);
  }
  const significant = changed >= config.localPixels &&
    (coherent >= Math.max(1,Math.floor(config.localPixels/3)) || changed / count >= config.globalRatio);
  return { significant, changed, ratio: changed/count, maxTile, signature: (hash>>>0).toString(36),
    bounds: changed ? {x:left,y:top,width:right-left+1,height:bottom-top+1} : null };
}

const quietBaselineMs = 1000, maximumBaselineMs = 4000, confirmChangeMs = 300, maximumSampleGapMs = 2000;

function overlappingBounds(a, b) {
  return a.x < b.x + b.width && b.x < a.x + a.width &&
    a.y < b.y + b.height && b.y < a.y + a.height;
}

// Screen sharing can produce opaque black frames before the first desktop paint.
// A deliberately cropped black queue region is valid, so callers only use this
// check for captures of the entire surface while establishing the reference.
export function isBlankSurface(frame) {
  for (let i = 0; i < frame.length; i += 4) {
    if (frame[i] > 8 || frame[i + 1] > 8 || frame[i + 2] > 8) return false;
  }
  return true;
}

export class ActivitySession {
  constructor({id = () => globalThis.crypto.randomUUID()} = {}) {
    this.makeId = id; this.sequence = 0; this.sensitivity = 'high';
    this.stop();
  }
  arm() { this.armed = true; this.health = this.settling ? 'settling' : 'watching'; }
  pause() { this.armed = false; this.discardReference(); this.health = 'paused'; }
  stop() { this.armed = false; this.discardReference(); this.health = 'stopped'; }
  setHealth(health) { this.health = this.armed ? health : this.health === 'stopped' ? 'stopped' : 'paused'; }
  discardReference() {
    this.reference = null; this.width = 0; this.settling = true;
    this.lastSampleAt = null; this.lastDifference = null; this.pendingChange = null;
    this.lastClock = null; this.baselineSince = null; this.quietSince = null;
    if (this.armed) this.health = 'settling';
  }
  rememberFrame(frame, width) {
    if (!this.reference || this.reference.length !== frame.length) this.reference = new Uint8ClampedArray(frame);
    else this.reference.set(frame);
    this.width = width;
  }
  setReference(frame, width) {
    if (!frame || !width || frame.length % (width*4)) throw new Error('Select a valid capture area.');
    this.rememberFrame(frame, width);
    this.settling = false; this.pendingChange = null; this.lastClock = null;
  }
  sample(frame, width, now, clock = now) {
    if (!this.armed) return null;
    const interrupted = this.lastClock === null || clock < this.lastClock || clock - this.lastClock > maximumSampleGapMs;
    this.lastClock = clock; this.lastSampleAt = now;

    if (this.settling) {
      this.health = 'settling';
      if (!this.reference || width !== this.width || frame.length !== this.reference.length || interrupted) {
        this.baselineSince = this.quietSince = clock;
      } else {
        const delta = frameDifference(frame, this.reference, width, this.sensitivity);
        if (delta.significant) this.quietSince = clock;
        // A queue with a continuously animated badge should also finish startup.
        if (clock - this.quietSince >= quietBaselineMs || clock - this.baselineSince >= maximumBaselineMs) {
          this.settling = false; this.health = 'watching';
        }
      }
      this.rememberFrame(frame, width);
      return null;
    }

    if (!this.reference || width !== this.width || frame.length !== this.reference.length) return null;
    const delta = frameDifference(frame, this.reference, width, this.sensitivity);
    this.health = 'watching'; this.lastDifference = delta;
    if (!delta.significant) { this.pendingChange = null; return null; }
    // A changed region must still be present in later samples. The contents may
    // animate (for example a participant joining); an exact image match would
    // miss those offers. A disjoint change starts its own confirmation period.
    if (interrupted || !this.pendingChange || !overlappingBounds(delta.bounds, this.pendingChange.bounds)) {
      this.pendingChange = {since:clock, bounds:delta.bounds};
      return null;
    }
    if (clock - this.pendingChange.since < confirmChangeMs) return null;
    this.pendingChange = null;
    this.rememberFrame(frame, width);
    const event = {id:this.makeId(), sequence:++this.sequence, detectedAt:now, test:false, ...delta};
    this.lastEvent = event;
    return event;
  }
  state() { return {armed:this.armed, health:this.health, events:this.sequence, lastSampleAt:this.lastSampleAt, lastEventId:this.lastEvent?.id || null}; }
}
