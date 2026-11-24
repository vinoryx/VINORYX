/* Keep vehicle photography integrated with the mountain presentation.
 * Source images remain unchanged. Only neutral studio backgrounds connected
 * to the image boundary are removed; enclosed white paint is retained.
 */
(function vinoryxVehiclePhotoBlend() {
  'use strict';
  if (globalThis.VXVehiclePhotoBlend) return;
  const cache = new Map(), pending = new WeakMap();
  const originalAttribute = 'data-vx-photo-original-src';
  let watched = null, observer = null;

  function matte(data, width, height) {
    const count = width * height;
    if (!data || !Number.isInteger(width) || !Number.isInteger(height) || width < 3 || height < 3 || data.length !== count * 4)
      return {mode: 'scene', removed: 0};
    const neutral = (index, floor = 224, spread = 22) => {
      const offset = index * 4, a = data[offset], b = data[offset + 1], c = data[offset + 2];
      return Math.min(a, b, c) >= floor && Math.max(a, b, c) - Math.min(a, b, c) <= spread;
    };
    // An existing cutout needs no conversion, including its soft shadow.
    for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return {mode: 'alpha', removed: 0};
    let border = 0, white = 0;
    const inspect = index => {border++; if (neutral(index, 237, 16)) white++;};
    for (let x = 0; x < width; x++) {inspect(x); inspect((height - 1) * width + x);}
    for (let y = 1; y < height - 1; y++) {inspect(y * width); inspect(y * width + width - 1);}
    const corners = [0, width - 1, (height - 1) * width, count - 1].filter(index => neutral(index, 237, 16)).length;
    if (white / border < .66 || corners < 3) return {mode: 'scene', removed: 0};

    const background = new Uint8Array(count), queue = new Int32Array(count);
    let head = 0, tail = 0;
    const add = index => {
      if (background[index] || !neutral(index)) return;
      background[index] = 1; queue[tail++] = index;
    };
    for (let x = 0; x < width; x++) {add(x); add((height - 1) * width + x);}
    for (let y = 1; y < height - 1; y++) {add(y * width); add(y * width + width - 1);}
    while (head < tail) {
      const index = queue[head++], x = index % width;
      if (x) add(index - 1);
      if (x < width - 1) add(index + 1);
      if (index >= width) add(index - width);
      if (index + width < count) add(index + width);
    }
    // Reject blank/light frames and accidental broad matches.
    if (tail < count * .06 || tail > count * .94) return {mode: 'scene', removed: 0};
    let removed = tail;
    // Studio floors often contain a gray cast shadow that encloses a white
    // gap beneath the body. Convert only neutral floor connected to the lower
    // perimeter into a black alpha shadow. Dark tires/body outline remain a
    // barrier; this cannot reach the upper paint or enclosed bright bodywork.
    const floor = new Uint8Array(count), floorTop = Math.floor(height * .70);
    head = 0; tail = 0;
    const addFloor = index => {
      if (floor[index] || index < floorTop * width || !neutral(index, 64, 8)) return;
      floor[index] = 1; queue[tail++] = index;
    };
    for (let x = 0; x < width; x++) addFloor((height - 1) * width + x);
    for (let y = floorTop; y < height; y++) {addFloor(y * width); addFloor(y * width + width - 1);}
    while (head < tail) {
      const index = queue[head++], x = index % width;
      if (x) addFloor(index - 1);
      if (x < width - 1) addFloor(index + 1);
      if (index >= width) addFloor(index - width);
      if (index + width < count) addFloor(index + width);
    }
    // A studio shadow can completely enclose a thin white opening below the
    // chassis. Only shallow, wide lower openings with a dark upper boundary
    // and a nearby known floor qualify; body-sized white paint stays opaque.
    const inspected = new Uint8Array(count);
    for (let start = floorTop * width; start < count; start++) {
      if (inspected[start] || background[start] || floor[start] || !neutral(start)) continue;
      head = 0; tail = 0;
      let minX = width, maxX = 0, minY = height, maxY = 0;
      const addGap = index => {
        if (index < floorTop * width || inspected[index] || background[index] || floor[index] || !neutral(index)) return;
        inspected[index] = 1; queue[tail++] = index;
      };
      addGap(start);
      while (head < tail) {
        const index = queue[head++], x = index % width, y = Math.floor(index / width);
        minX = Math.min(minX,x);maxX = Math.max(maxX,x);minY = Math.min(minY,y);maxY = Math.max(maxY,y);
        if (x) addGap(index - 1);
        if (x < width - 1) addGap(index + 1);
        if (index >= width) addGap(index - width);
        if (index + width < count) addGap(index + width);
      }
      const gapWidth = maxX - minX + 1, gapHeight = maxY - minY + 1;
      if (minY <= floorTop || tail > count * .05 || gapWidth < width * .15 || gapHeight >= height * .09 || gapWidth < gapHeight * 4) continue;
      let upper = 0, dark = 0;
      for (let i = 0; i < tail; i++) {
        const index = queue[i];
        if (neutral(index - width)) continue;
        upper++;
        for (let distance = 1; distance <= 6 && index >= width * distance; distance++) {
          const offset = (index - width * distance) * 4;
          if (Math.max(data[offset],data[offset + 1],data[offset + 2]) < 140) {dark++;break;}
        }
      }
      if (!upper || dark / upper < .65) continue;
      let floorColumns = 0;
      for (let x = minX; x <= maxX; x++) {
        for (let y = maxY + 1; y < Math.min(height,maxY + Math.ceil(height * .18)); y++) {
          if (floor[y * width + x] || background[y * width + x]) {floorColumns++;break;}
        }
      }
      if (floorColumns / gapWidth < .60) continue;
      for (let i = 0; i < tail; i++) background[queue[i]] = 1;
      removed += tail;
    }
    const pixels = new Uint8ClampedArray(data);
    for (let index = 0; index < count; index++) {
      const offset = index * 4;
      if (background[index]) {pixels[offset + 3] = 0; continue;}
      if (floor[index]) {
        const shade = Math.round((data[offset] + data[offset + 1] + data[offset + 2]) / 3);
        pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = 0;
        pixels[offset + 3] = 255 - shade;
        continue;
      }
      const x = index % width;
      const edge = x && background[index - 1] || x < width - 1 && background[index + 1] ||
        index >= width && background[index - width] || index + width < count && background[index + width];
      if (!edge || !neutral(index, 190, 26)) continue;
      const minimum = Math.min(data[offset], data[offset + 1], data[offset + 2]);
      const alpha = Math.max(.30, Math.min(1, (250 - minimum) / 60));
      pixels[offset + 3] = Math.round(255 * alpha);
      for (let c = 0; c < 3; c++) pixels[offset + c] = Math.max(0, Math.min(255, Math.round((data[offset + c] - 255 * (1 - alpha)) / alpha)));
    }
    return {mode: 'studio', pixels, removed};
  }

  function remember(source, result) {
    cache.delete(source); cache.set(source, result);
    while (cache.size > 24) cache.delete(cache.keys().next().value);
    return result;
  }
  function epoch() {return globalThis.VXDealSession?.epoch;}
  function installStyle(doc) {
    if (doc.getElementById('vxVehiclePhotoBlendStyle')) return;
    const style = doc.createElement('style'); style.id = 'vxVehiclePhotoBlendStyle';
    style.textContent = `
#liveSlideFrame .vx-model-photo[data-vx-photo-blend]{background:transparent!important;border:0!important;box-shadow:none!important}
#liveSlideFrame .vx-model-photo[data-vx-photo-blend] img{background:transparent!important;mix-blend-mode:normal!important;border:0!important;box-shadow:none!important}
#liveSlideFrame .vx-model-photo[data-vx-photo-blend="pending"] img{opacity:0}
#liveSlideFrame .vx-model-photo:is([data-vx-photo-blend="studio"],[data-vx-photo-blend="alpha"]) img{border-radius:0!important;mask-image:none!important;-webkit-mask-image:none!important}
#liveSlideFrame .vx-model-photo[data-vx-photo-blend="untouched"] img{border-radius:0!important;mask-image:none!important;-webkit-mask-image:none!important;filter:none!important;opacity:1!important}
#liveSlideFrame .vx-model-photo[data-vx-photo-blend="scene"] img{border-radius:14px!important;mask-image:linear-gradient(to right,transparent,#000 4%,#000 96%,transparent),linear-gradient(to bottom,transparent,#000 5%,#000 92%,transparent);mask-composite:intersect;-webkit-mask-image:linear-gradient(to right,transparent,#000 4%,#000 96%,transparent),linear-gradient(to bottom,transparent,#000 5%,#000 92%,transparent);-webkit-mask-composite:source-in}
/* A non-studio or cross-origin photo cannot always be cut out. Feather the
   opening image around the car so its own horizon never becomes a hard frame. */
#liveSlideFrame.vx-opening-cover > .vx-model-photo[data-vx-photo-blend="scene"] img{border-radius:0!important;mask-image:radial-gradient(ellipse 49% 52% at 49% 53%,#000 59%,#000a 78%,transparent 100%);-webkit-mask-image:radial-gradient(ellipse 49% 52% at 49% 53%,#000 59%,#000a 78%,transparent 100%);mask-composite:add;-webkit-mask-composite:source-over}
`;
    doc.head.appendChild(style);
  }
  function sourceOf(image) {return image.getAttribute(originalAttribute) || image.getAttribute('src') || '';}
  function process(image) {
    const figure = image.closest?.('.vx-model-photo');
    if (!figure || !image.isConnected) return;
    // A licensed CDN image stays on its provider URL. Its own requested
    // transparency handles the background; never decode, re-encode or recolor it.
    if (image.getAttribute('data-vx-photo-untouched') !== null) {
      pending.delete(image);
      figure.setAttribute('data-vx-photo-blend', 'untouched');
      return;
    }
    const actual = image.getAttribute('src') || '';
    const previous = pending.get(image);
    // A native onerror fallback can replace src on the retained element. Do
    // not mistake that new source for our own processed data URL mutation.
    if (previous && previous.resultSource !== actual) image.removeAttribute(originalAttribute);
    const source = sourceOf(image);
    if (!source || previous?.source === source && previous.epoch === epoch() && (previous.resultSource === actual || previous.running)) return;
    const scope = {source, resultSource: actual, epoch: epoch(), figure, running: true};
    pending.set(image, scope);
    const current = () => image.isConnected && figure.isConnected && image.parentElement === figure &&
      pending.get(image) === scope && epoch() === scope.epoch && sourceOf(image) === source &&
      image.getAttribute('src') === scope.resultSource;
    const apply = result => {
      scope.running = false;
      if (!current()) return;
      image.setAttribute(originalAttribute, source);
      if (result.src && image.getAttribute('src') !== result.src) image.setAttribute('src', result.src);
      scope.resultSource = image.getAttribute('src');
      figure.setAttribute('data-vx-photo-blend', result.mode);
    };
    const cached = cache.get(source);
    if (cached) {apply(cached); return;}
    figure.setAttribute('data-vx-photo-blend', 'pending');
    const doc = image.ownerDocument || document;
    const loader = new Image(); loader.crossOrigin = 'anonymous'; loader.referrerPolicy = 'no-referrer';
    let timer;
    const finish = result => {clearTimeout(timer); loader.onload = loader.onerror = null; apply(remember(source, result));};
    loader.onerror = () => finish({mode: 'scene'});
    loader.onload = () => {
      if (!current()) {clearTimeout(timer); loader.onload = loader.onerror = null; scope.running = false; return;}
      try {
        const scale = Math.min(1, 1100 / loader.naturalWidth, 700 / loader.naturalHeight);
        const canvas = doc.createElement('canvas');
        canvas.width = Math.max(1, Math.round(loader.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(loader.naturalHeight * scale));
        const context = canvas.getContext('2d', {willReadFrequently: true});
        if (!context || !loader.naturalWidth || !loader.naturalHeight) {finish({mode: 'scene'}); return;}
        context.drawImage(loader, 0, 0, canvas.width, canvas.height);
        const original = context.getImageData(0, 0, canvas.width, canvas.height);
        const result = matte(original.data, canvas.width, canvas.height);
        if (result.mode !== 'studio') {finish({mode: result.mode}); return;}
        original.data.set(result.pixels); context.putImageData(original, 0, 0);
        finish({mode: 'studio', src: canvas.toDataURL('image/png')});
      } catch (_) {finish({mode: 'scene'});}
    };
    timer = setTimeout(() => finish({mode: 'scene'}), 5000);
    loader.src = source;
  }
  function refresh() {
    if (typeof document === 'undefined') return;
    installStyle(document);
    const frame = document.getElementById('liveSlideFrame');
    if (!frame) return;
    if (frame !== watched && typeof MutationObserver === 'function') {
      observer?.disconnect(); watched = frame;
      observer = new MutationObserver(records => {
        if (records.some(record => record.type === 'childList' || record.attributeName === 'src')) scan(frame);
      });
      observer.observe(frame, {subtree: true, childList: true, attributes: true, attributeFilter: ['src']});
    }
    scan(frame);
  }
  function scan(frame) {for (const image of frame.querySelectorAll('.vx-model-photo img')) process(image);}
  for (const name of ['liveSetStep', 'v38RenderManager', 'v38OpenManager']) {
    const prior = globalThis[name];
    if (typeof prior === 'function') globalThis[name] = function(...args) {const result = prior.apply(this, args); refresh(); return result;};
  }
  globalThis.VXVehiclePhotoBlend = Object.freeze({version: 1, matte, refresh, sourceOf});
  refresh();
})();
