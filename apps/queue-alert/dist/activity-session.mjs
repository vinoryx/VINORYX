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
  let changed = 0, coherent = 0, maxTile = 0, previous = -2, hash = 2166136261;
  let left = width, top = height, right = -1, bottom = -1;
  for (let p = 0; p < count; p++) {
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

export class ActivitySession {
  constructor({id = () => globalThis.crypto.randomUUID()} = {}) {
    this.makeId = id; this.armed = false; this.health = 'stopped'; this.sequence = 0;
    this.reference = null; this.width = 0; this.sensitivity = 'high'; this.lastSampleAt = null;
  }
  arm() { this.armed = true; this.health = this.reference ? 'recovering' : 'needs-source'; }
  pause() { this.armed = false; this.health = 'paused'; }
  stop() { this.armed = false; this.health = 'stopped'; this.reference = null; this.lastSampleAt = null; }
  setHealth(health) { this.health = this.armed ? health : this.health === 'stopped' ? 'stopped' : 'paused'; }
  setReference(frame, width) {
    if (!frame || !width || frame.length % (width*4)) throw new Error('Select a valid capture area.');
    this.reference = new Uint8ClampedArray(frame); this.width = width;
  }
  sample(frame, width, now) {
    if (!this.armed || !this.reference || width !== this.width || frame.length !== this.reference.length) return null;
    const delta = frameDifference(frame, this.reference, width, this.sensitivity);
    this.lastSampleAt = now; this.health = 'watching'; this.lastDifference = delta;
    if (!delta.significant) return null;
    this.reference.set(frame); // Comparison precedes reference update.
    const event = {id:this.makeId(), sequence:++this.sequence, detectedAt:now, test:false, ...delta};
    this.lastEvent = event;
    return event;
  }
  state() { return {armed:this.armed, health:this.health, events:this.sequence, lastSampleAt:this.lastSampleAt, lastEventId:this.lastEvent?.id || null}; }
}
