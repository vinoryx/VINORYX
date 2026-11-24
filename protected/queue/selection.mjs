const POPUP_STORAGE_KEY = 'queue-alert-area-v2';
const PARTICIPANT_STORAGE_KEY = 'queue-alert-participant-area-v1';
const FULL_VIEW = {x: 0, y: 0, width: 1, height: 1};
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

function validArea(area) {
  if (!area) return false;
  const {x, y, width, height} = area;
  return [x, y, width, height].every(Number.isFinite) &&
    x >= 0 && y >= 0 && width > 0 && height > 0 &&
    x + width <= 1.000001 && y + height <= 1.000001;
}

function centeredArea(center, width, height) {
  width = clamp(width, 0, 1);
  height = clamp(height, 0, 1);
  return {
    x: clamp(center.x - width / 2, 0, 1 - width),
    y: clamp(center.y - height / 2, 0, 1 - height),
    width, height
  };
}

function canvasContent(canvas) {
  const rect = canvas.getBoundingClientRect();
  const style = getComputedStyle(canvas);
  const px = name => parseFloat(style[name]) || 0;
  const insetLeft = px('borderLeftWidth') + px('paddingLeft');
  const insetTop = px('borderTopWidth') + px('paddingTop');
  let left = rect.left + insetLeft;
  let top = rect.top + insetTop;
  let width = rect.width - insetLeft - px('borderRightWidth') - px('paddingRight');
  let height = rect.height - insetTop - px('borderBottomWidth') - px('paddingBottom');
  if (style.objectFit === 'contain' || style.objectFit === 'scale-down') {
    let scale = Math.min(width / canvas.width, height / canvas.height);
    if (style.objectFit === 'scale-down') scale = Math.min(1, scale);
    left += (width - canvas.width * scale) / 2;
    top += (height - canvas.height * scale) / 2;
    width = canvas.width * scale;
    height = canvas.height * scale;
  }
  return {left, top, width, height};
}

function pointInView(event, bounds, view, allowOutside = false) {
  if (bounds.width <= 0 || bounds.height <= 0) return null;
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  if (!allowOutside && (x < 0 || x > 1 || y < 0 || y > 1)) return null;
  return {
    x: view.x + clamp(x, 0, 1) * view.width,
    y: view.y + clamp(y, 0, 1) * view.height
  };
}

function regionForDrag(start, end) {
  return {
    x: Math.min(start.x, end.x),
    y: Math.min(start.y, end.y),
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y)
  };
}

function detailView(area, sourceWidth, sourceHeight, canvas) {
  const aspect = canvas.width / canvas.height;
  const regionWidth = Math.max(area.width * sourceWidth * 2, 150);
  const regionHeight = Math.max(area.height * sourceHeight * 2.4, 80);
  const width = Math.min(Math.max(regionWidth, regionHeight * aspect),
    sourceWidth, sourceHeight * aspect);
  return centeredArea({x: area.x + area.width / 2, y: area.y + area.height / 2},
    width / sourceWidth, width / aspect / sourceHeight);
}

function paint(canvas, context, source, view, area, width, height) {
  context.drawImage(source, view.x * width, view.y * height, view.width * width,
    view.height * height, 0, 0, canvas.width, canvas.height);
  if (!area) return;
  const x = (area.x - view.x) / view.width * canvas.width;
  const y = (area.y - view.y) / view.height * canvas.height;
  const w = area.width / view.width * canvas.width;
  const h = area.height / view.height * canvas.height;
  context.save();
  context.strokeStyle = '#0b2024';
  context.lineWidth = 4;
  context.strokeRect(x, y, w, h);
  context.strokeStyle = '#7ce9d1';
  context.lineWidth = 2;
  context.strokeRect(x, y, w, h);
  context.restore();
}

function defaultStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

/** Manages a whole-screen preview and a detail preview that can refine the selection. */
export class AreaPicker {
  constructor({overview, detail, onChange = () => {}, storage = defaultStorage()}) {
    this.overview = overview;
    this.detail = detail;
    this.overviewContext = overview.getContext('2d');
    this.detailContext = detail.getContext('2d');
    this.storage = storage;
    this.onChange = onChange;
    this._area = null;
    this.editable = true;
    this.width = 0;
    this.height = 0;
    this.saved = null;
    this.gesture = null;
    this.detailRegion = null;
    this.detail.width = 640;
    this.detail.height = 256;
    this.bind(overview);
    this.bind(detail);
  }

  get area() { return this._area && {...this._area}; }
  get canReuse() {
    return Boolean(this.saved && this.saved.width === this.width &&
      this.saved.height === this.height && validArea(this.saved.area));
  }

  configure(width, height, mode = 'popup') {
    this.clear();
    if (![width, height].every(value => Number.isInteger(value) && value > 0)) return;
    this.width = width;
    this.height = height;
    const participant = mode === 'auto';
    this.storageKey = participant ? PARTICIPANT_STORAGE_KEY : POPUP_STORAGE_KEY;
    const displayScale = Math.min(width, height) / 1080;
    this.clickWidth = (participant ? 250 * displayScale : 112) / width;
    this.clickHeight = (participant ? 165 * displayScale : 44) / height;
    const scale = Math.min(1, 1100 / width, 950 / height);
    this.overview.width = Math.max(1, Math.round(width * scale));
    this.overview.height = Math.max(1, Math.round(height * scale));
    try { this.saved = JSON.parse(this.storage?.getItem(this.storageKey) || 'null'); }
    catch { this.saved = null; }
  }

  clear() {
    this._area = null;
    this.gesture = null;
    this.detailRegion = null;
    this.width = 0;
    this.height = 0;
    this.saved = null;
    this.overviewContext.clearRect(0, 0, this.overview.width, this.overview.height);
    this.detailContext.clearRect(0, 0, this.detail.width, this.detail.height);
  }

  setEditable(value) {
    this.editable = !!value;
    if (!this.editable) this.gesture = null;
  }

  remember() {
    if (!validArea(this._area)) return false;
    this.saved = {width: this.width, height: this.height, area: this.area};
    try { this.storage?.setItem(this.storageKey, JSON.stringify(this.saved)); }
    catch { return false; }
    return !!this.storage;
  }

  reuse() {
    if (!this.canReuse || !this.editable) return false;
    this.select(this.saved.area);
    return true;
  }

  select(area) {
    if (!validArea(area) || !this.width || !this.height) return;
    const {x, y, width, height} = area;
    this._area = {x, y, width, height};
    this.detailRegion = detailView(this._area, this.width, this.height, this.detail);
    this.onChange(this.area);
  }

  draw(source) {
    if (!this.width || !this.height || !source) return;
    const area = this.gesture?.draft || this._area;
    paint(this.overview, this.overviewContext, source, FULL_VIEW, area, this.width, this.height);
    if (!area) return;
    const detailDrag = this.gesture?.canvas === this.detail;
    const view = detailDrag ? this.gesture.view : detailView(area, this.width, this.height, this.detail);
    this.detailRegion = view;
    paint(this.detail, this.detailContext, source, view, area, this.width, this.height);
  }

  bind(canvas) {
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', event => {
      if (!this.editable || !this.width || this.gesture || event.button !== 0) return;
      const view = canvas === this.overview ? FULL_VIEW : this.detailRegion;
      if (!view) return;
      const bounds = canvasContent(canvas);
      const start = pointInView(event, bounds, view);
      if (!start) return;
      this.gesture = {canvas, view, bounds, start, pointerId: event.pointerId,
        downX: event.clientX, downY: event.clientY, draft: null};
      canvas.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    canvas.addEventListener('pointermove', event => {
      const gesture = this.gesture;
      if (gesture?.canvas !== canvas || gesture.pointerId !== event.pointerId) return;
      const end = pointInView(event, gesture.bounds, gesture.view, true);
      gesture.draft = regionForDrag(gesture.start, end);
    });
    canvas.addEventListener('pointerup', event => {
      const gesture = this.gesture;
      if (gesture?.canvas !== canvas || gesture.pointerId !== event.pointerId) return;
      const end = pointInView(event, gesture.bounds, gesture.view, true);
      const distance = Math.hypot(event.clientX - gesture.downX, event.clientY - gesture.downY);
      let area = regionForDrag(gesture.start, end);
      if (distance < 4 || area.width * this.width < 4 || area.height * this.height < 4) {
        const current = canvas === this.detail && this._area;
        area = centeredArea(end, current?.width ?? this.clickWidth, current?.height ?? this.clickHeight);
      }
      this.gesture = null;
      this.select(area);
    });
    const cancel = event => {
      if (this.gesture?.canvas === canvas && this.gesture.pointerId === event.pointerId) this.gesture = null;
    };
    canvas.addEventListener('pointercancel', cancel);
    canvas.addEventListener('lostpointercapture', cancel);
  }
}
