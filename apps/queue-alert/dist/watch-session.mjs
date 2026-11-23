import { classify, classifyPresence, Gate } from './detector.mjs';

const reminderDelay = 6000;

export class WatchSession {
  constructor() {
    this.gate = new Gate({ cooldownMs: 0 });
    this.sequence = 0;
    this.stop();
  }

  start({ baseline, target = null, threshold = 0.18, phoneVerified, online,
    captureReady, initialFrame, reminder = false, mode = 'popup', localOnly = false }) {
    if (this.active) throw new Error('Monitoring is already active.');
    if (!localOnly && !phoneVerified) throw new Error('Confirm the test on your locked phone.');
    if (!localOnly && !online) throw new Error('Reconnect to the internet and test your phone.');
    if (mode !== 'auto' && mode !== 'popup') throw new Error('Choose a supported monitoring mode.');
    if (!captureReady || !baseline || !initialFrame) {
      throw new Error('Connect the screen and save its waiting view.');
    }
    const auto = mode === 'auto';
    const check = auto ? frame => classifyPresence(frame, baseline, threshold)
      : frame => classify(frame, baseline, target, threshold);
    if (!check(initialFrame).clear) {
      throw new Error(auto ? 'Wait until the participant area is empty or save a fresh empty view.'
        : 'Wait for the popup to clear or save a fresh waiting view.');
    }
    this.checkFrame = check;
    this.reminder = reminder && !localOnly;
    this.localOnly = localOnly;
    this.active = true;
    this.gate = new Gate(auto ? { holdMs: 600, clearMs: 1200, cooldownMs: 0, maxGapMs: 2000 }
      : { cooldownMs: 0 });
  }

  get waitingForClear() {
    return this.active && this.gate.latched;
  }

  interrupt() {
    if (!this.active) return;
    this.currentlyMatching = false;
    this.lastSample = null;
    this.gate.interrupt();
    if (this.offer) this.offer.since = null;
  }

  stop() {
    this.active = false;
    this.currentlyMatching = false;
    this.checkFrame = null;
    this.localOnly = false;
    this.offer = null;
    this.lastSample = null;
    this.gate.reset();
  }

  accepted(id) {
    if (this.active && this.offer?.id === id) this.offer.accepted = true;
  }

  sample(frame, now) {
    if (!this.active) return null;
    const { match, clear } = this.checkFrame(frame);
    this.currentlyMatching = match;
    const interrupted = this.lastSample !== null &&
      (now < this.lastSample || now - this.lastSample > this.gate.maxGapMs);
    this.lastSample = now;

    if (this.gate.tick(match, clear, now)) {
      const id = ++this.sequence;
      this.offer = { id, accepted: false, since: now, reminded: false };
      return { kind: 'call', id };
    }
    if (!this.gate.latched) {
      this.offer = null;
      return null;
    }
    if (!this.offer) return null;
    if (!match || interrupted) this.offer.since = null;
    if (match && this.offer.since === null) this.offer.since = now;
    if (match && this.reminder && this.offer.accepted && !this.offer.reminded &&
        now - this.offer.since >= reminderDelay) {
      this.offer.reminded = true;
      return { kind: 'reminder', id: this.offer.id };
    }
    return null;
  }
}
