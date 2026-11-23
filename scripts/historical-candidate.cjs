'use strict';

const crypto = require('node:crypto');

const queueHash = '032b580a1bda01a2e7ed0bca0ccf30c3015905e2ade1fb3ef7a649ed491f7eb1';

const managerPolish = `<script id="vxHistoricalCandidateManagerPolish">
(() => {
  const validVin = value => /^[A-HJ-NPR-Z0-9]{17}$/i.test(String(value || '').trim());
  const focusCaptureField = (doc, key) => {
    if (key === 'store') {
      const input = doc.getElementById('vxQuickStoreSearch');
      if (!input) return false;
      input.scrollIntoView({ block: 'center', behavior: 'smooth' });
      input.focus({ preventScroll: true });
      return true;
    }
    const field = { customer: 'customer', vehicle: 'vin', finance: 'basePayment' }[key];
    if (field && globalThis.V59CleanupChecker?.focus(field)) return true;
    if (key === 'products') {
      const rows = (v34Deal.products || []).filter(product => /darwin/i.test(product.source || ''));
      const product = rows.find(item => item.price === null || item.price === undefined || item.price === '') || rows[0];
      if (!product) return false;
      if (globalThis.V59CleanupChecker?.focus('price', { productId: product.id })) return true;
      const escapedId = doc.defaultView.CSS.escape(String(product.id));
      const input = doc.querySelector('[data-v38-id="' + escapedId + '"][data-v38-edit="price"]');
      input?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      input?.focus({ preventScroll: true });
      return !!input;
    }
    return false;
  };
  const apply = () => {
    const doc = typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null;
    if (!doc?.head) return;
    if (!doc.getElementById('vxHistoricalCandidateStyle')) {
      const style = doc.createElement('style');
      style.id = 'vxHistoricalCandidateStyle';
      style.textContent = \`
      html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts { gap: 3px !important; }
      html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .vx-product-name { font-size: 14px !important; line-height: 1.25 !important; }
      html body.vx-private.vx-deal-desk.vx-manager-organized.vx-product-lane #v38ManagerProducts .p-row:focus-within { outline: 1px solid #45aaff; outline-offset: -1px; }
      #vxHistoricalQuoteReview { margin: 0 0 10px; padding: 8px 10px; border: 1px solid #bc8e3b; border-radius: 6px; background: #fff8e9; color: #543a0a; font: 600 12px/1.4 Arial,sans-serif; }
      #vxHistoricalPaymentOptionsReview { margin: 0 0 10px; padding: 8px 10px; border: 1px solid #bc8e3b; border-radius: 6px; background: #fff8e9; color: #543a0a; font: 600 12px/1.4 Arial,sans-serif; }
      #vxHistoricalProductTotalReview { margin: 0 0 10px; padding: 8px 10px; border: 1px solid #bc8e3b; border-radius: 6px; background: #fff8e9; color: #543a0a; font: 600 12px/1.4 Arial,sans-serif; }
      #vxHistoricalRamReview { margin: 0 0 10px; padding: 8px 10px; border: 1px solid #bc8e3b; border-radius: 6px; background: #fff8e9; color: #543a0a; font: 600 12px/1.4 Arial,sans-serif; }
      #vxHistoricalReviewDetails { margin: 0 0 8px; padding: 6px 10px; border: 1px solid #bc8e3b; border-radius: 6px; background: #fff8e9; color: #543a0a; font: 600 12px/1.4 Arial,sans-serif; }
      #vxHistoricalReviewDetails[hidden] { display: none !important; }
      #vxHistoricalReviewDetails > summary { cursor: pointer; }
      #vxHistoricalReviewDetails aside { margin: 6px 0 0; }
      #vxHistoricalCaptureStatus { display: grid; gap: 6px; margin: 0 0 10px; padding: 8px 10px; border: 1px solid #52718d; border-left: 3px solid #1688d4; border-radius: 6px; background: #f3f6fa; color: #263b50; font: 600 12px/1.4 Arial,sans-serif; }
      #vxHistoricalCaptureStatus[hidden] { display: none !important; }
      #vxHistoricalCaptureStatus .vx-capture-title { color: #176da8; letter-spacing: .04em; }
      #vxHistoricalCaptureStatus .vx-capture-grid { display: flex; flex-wrap: wrap; gap: 5px 8px; }
      #vxHistoricalCaptureStatus .vx-capture-item { display: grid; grid-template-columns:auto auto; gap: 2px 6px; padding: 3px 7px; border: 1px solid #c5d0dc; border-radius: 4px; background: #fff; color: inherit; text-align: left; cursor: pointer; font: inherit; }
      #vxHistoricalCaptureStatus .vx-capture-item:hover,#vxHistoricalCaptureStatus .vx-capture-item:focus-visible { outline: 2px solid #1688d4; outline-offset: 1px; }
      #vxHistoricalCaptureStatus .vx-capture-detail { grid-column: 1/-1; color: #40546a; font-size: 11px; font-weight: 500; }
      #vxHistoricalCaptureStatus:not([data-show-details="true"]) .vx-capture-detail { display: none; }
      #vxHistoricalCaptureStatus .vx-capture-toggle { justify-self: start; cursor: pointer; font: inherit; }
      #vxHistoricalCaptureStatus [data-capture-state="review"] .vx-capture-state { color: #805a0a; }
      #vxHistoricalCaptureStatus [data-capture-state="missing"] .vx-capture-state { color: #8a3d35; }
    \`;
      doc.head.append(style);
    }
    const header = doc.querySelector('header');
    if (!header) return;
    let reviewDetails = doc.getElementById('vxHistoricalReviewDetails');
    if (!reviewDetails) {
      reviewDetails = doc.createElement('details');
      reviewDetails.id = 'vxHistoricalReviewDetails';
      const summary = doc.createElement('summary');
      reviewDetails.append(summary);
      header.append(reviewDetails);
    }
    let warning = doc.getElementById('vxHistoricalQuoteReview');
    if (!warning) {
      warning = doc.createElement('aside');
      warning.id = 'vxHistoricalQuoteReview';
      warning.setAttribute('role', 'status');
      reviewDetails.append(warning);
    }
    let importReview = doc.getElementById('vxHistoricalImportReview');
    if (!importReview) {
      importReview = doc.createElement('aside');
      importReview.id = 'vxHistoricalImportReview';
      importReview.setAttribute('role', 'status');
      reviewDetails.append(importReview);
    }
    importReview.hidden = v34Deal.warnings.length === 0;
    importReview.textContent = v34Deal.warnings.join(' ');
    const facts = v34Deal.facts || {};
    const structure = doc.getElementById('v38Struct');
    let cashField = doc.getElementById('vxHistoricalCashAmount');
    if (structure && !cashField) {
      cashField = doc.createElement('label');
      cashField.id = 'vxHistoricalCashAmount';
      cashField.className = 'field';
      cashField.innerHTML = 'Darwin cash amount<input type="number" min="0" step=".01" aria-label="Darwin cash amount"><small>Captured amount; not assumed to be vehicle-only or an out-the-door quote.</small>';
      const input = cashField.querySelector('input');
      input.addEventListener('change', () => {
        const raw = input.value.trim();
        if (raw && (!Number.isFinite(Number(raw)) || Number(raw) < 0)) {
          input.setCustomValidity('Enter a nonnegative amount.');
          input.reportValidity();
          return;
        }
        input.setCustomValidity('');
        const value = raw === '' ? null : Number(raw);
        v34Deal.facts.cashAmount = value;
        globalThis.VXDealSession?.mark?.('cashAmount', value);
        globalThis.v49ScheduleSave?.();
      });
      structure.append(cashField);
    }
    if (cashField) {
      cashField.hidden = String(state.form?.dealtype || '').toUpperCase() !== 'CASH';
      const input = cashField.querySelector('input');
      if (doc.activeElement !== input) input.value = facts.cashAmount ?? '';
    }
    let optionsWarning = doc.getElementById('vxHistoricalPaymentOptionsReview');
    if (!optionsWarning) {
      optionsWarning = doc.createElement('aside');
      optionsWarning.id = 'vxHistoricalPaymentOptionsReview';
      optionsWarning.setAttribute('role', 'status');
      reviewDetails.append(optionsWarning);
    }
    optionsWarning.hidden = !facts.vxPaymentOptionsNeedReview && !facts.vxFinanceActivePanel;
    optionsWarning.textContent = facts.vxPaymentOptionsNeedReview ?
      'Payment Options detected. Verify the active Finance panel payments; newly read payments were not imported.' :
      optionsWarning.hidden ? '' : 'Payment Options detected. Verify the captured Finance panel payments; alternatives were not used.';
    const cents = value => typeof value === 'number' && Number.isFinite(value) && value >= 0
      ? Math.round(value * 100) : null;
    let productTotal = doc.getElementById('vxHistoricalProductTotalReview');
    if (!productTotal) {
      productTotal = doc.createElement('aside');
      productTotal.id = 'vxHistoricalProductTotalReview';
      productTotal.setAttribute('role', 'status');
      reviewDetails.append(productTotal);
    }
    productTotal.hidden = cents(facts.productTotal) === null;
    productTotal.textContent = productTotal.hidden ? '' :
      'Darwin product total: ' + v34Money(facts.productTotal) +
      '. Verify included products in Darwin; offered rows and package selections do not establish purchase.';
    const captured = key => {
      const readings = (facts.vxFinanceEvidence?.[key] || [])
        .filter(item => item.origin === 'captured').map(item => cents(item.value));
      const unique = [...new Set(readings)];
      return unique.length === 1 ? unique[0] : null;
    };
    const hasValue = value => value !== undefined && value !== null && String(value).trim() !== '';
    const captureRows = (v34Deal.products || []).filter(p => /darwin/i.test(p.source || ''));
    let captureStatus = doc.getElementById('vxHistoricalCaptureStatus');
    if (!captureStatus) {
      captureStatus = doc.createElement('section');
      captureStatus.id = 'vxHistoricalCaptureStatus';
      captureStatus.setAttribute('role', 'region');
      captureStatus.setAttribute('aria-label', 'Screenshot capture status; not verified');
      const title = doc.createElement('strong');
      title.className = 'vx-capture-title';
      title.textContent = 'VINORYX | DEAL CAPTURE - OCR; VERIFY BEFORE PRESENTING';
      const grid = doc.createElement('div');
      grid.className = 'vx-capture-grid';
      const toggle = doc.createElement('button');
      toggle.type = 'button';
      toggle.className = 'vx-capture-toggle';
      toggle.textContent = 'Show capture details';
      toggle.setAttribute('aria-expanded', 'false');
      toggle.addEventListener('click', () => {
        const expanded = captureStatus.dataset.showDetails !== 'true';
        captureStatus.dataset.showDetails = String(expanded);
        toggle.setAttribute('aria-expanded', String(expanded));
        toggle.textContent = expanded ? 'Hide capture details' : 'Show capture details';
      });
      captureStatus.append(title, grid, toggle);
      header.prepend(captureStatus);
    }
    const grid = captureStatus.querySelector('.vx-capture-grid');
    if (!grid.dataset.vxCaptureActionsBound) {
      grid.dataset.vxCaptureActionsBound = '1';
      grid.addEventListener('click', event => {
        const action = event.target.closest('[data-capture-key]');
        if (action) focusCaptureField(doc, action.dataset.captureKey);
      });
    }
    const hasCaptureData = [
      facts.customer, facts.salesperson, facts.year, facts.make, facts.model, facts.trim, facts.vin,
      facts.term, facts.apr, facts.cashDown, facts.basePayment, facts.payment, facts.productTotal,
      facts.storeName, facts.storeNumber, facts.storeRegion,
    ].some(hasValue) || captureRows.length > 0;
    captureStatus.hidden = !hasCaptureData;
    if (hasCaptureData) {
      const form = state.form || {};
      const buyer = String(form.customer || facts.customer || '').trim();
      const vehicleValue = key => {
        const input = doc.querySelector('#vxUnifiedVehicle [data-vx-vehicle-field="' + key + '"]');
        return String(input ? input.value : form[key] ?? facts[key] ?? '').trim();
      };
      const vin = vehicleValue('vin');
      const customerManual = hasValue(buyer) &&
        String(form._vxManualFields?.customer || '').trim() === buyer;
      const vehicleManual = validVin(vin) &&
        String(form._vxManualFields?.vin || '').trim().toUpperCase() === vin.toUpperCase();
      const vehicleAny = ['year', 'make', 'model', 'vin'].some(key => hasValue(form[key] ?? facts[key]));
      const vehicleComplete = /^(?:19|20)\\d{2}$/.test(vehicleValue('year')) &&
        hasValue(vehicleValue('make')) && hasValue(vehicleValue('model')) && validVin(vin);
      const financeAny = ['term', 'apr', 'cashDown', 'basePayment', 'payment', 'amountFinanced', 'sellingPrice', 'productTotal']
        .some(key => hasValue(facts[key]));
      const financeComplete = hasValue(facts.term) && hasValue(facts.apr) &&
        captured('basePayment') !== null && captured('payment') !== null;
      const storeId = String(globalThis.v50GetStore?.() || '').trim();
      const storeRow = storeId && globalThis.VXStoreDirectory?.rows?.find(row => String(row.id) === storeId);
      const storeMatched = !!storeRow && hasValue(storeRow.region || storeRow.dmsRegion);
      const storeCaptured = !!facts.vxCapturedStoreName || hasValue(facts.storeName) || hasValue(facts.storeNumber) || hasValue(facts.storeRegion);
      const status = available => available ? 'review' : 'missing';
      const statusText = value => ({ review: 'REVIEW REQUIRED', missing: 'NOT CAPTURED' })[value];
      const makeEntry = (key, label, stateName, detail) => [key, label, stateName, detail];
      const entries = [
        makeEntry('customer', 'Customer', status(hasValue(buyer)),
          !hasValue(buyer) ? 'Buyer name not captured' : customerManual
            ? 'Buyer name manually entered; verify against the deal and salesperson'
            : hasValue(facts.salesperson) ? 'Buyer captured; salesperson remains separate' : 'Confirm buyer is not the salesperson'),
        makeEntry('vehicle', 'Vehicle', status(vehicleAny),
          !vehicleAny ? 'Vehicle identity not captured' : vehicleManual && vehicleComplete
            ? 'VIN manually entered; verify vehicle identity against the deal' : vehicleComplete
            ? 'VIN format and core identity present; verify they match the deal' : 'Enter a matching year, make, model and valid 17-character VIN'),
        makeEntry('finance', 'Finance', status(financeAny),
          financeComplete ? 'Quoted figures captured; verify against the active Darwin quote' : 'Quote is incomplete or ambiguous; estimates are not a substitute'),
        makeEntry('products', 'Products', status(captureRows.length > 0),
          captureRows.length ? captureRows.length + ' offers; check sell prices and confirm selections separately' : 'No product rows captured'),
        makeEntry('store', 'Store', status(storeCaptured || storeMatched),
          storeMatched ? 'Directory entry and region found; verify they match this deal' : storeCaptured
            ? 'Captured store needs a verified directory match' : 'Dealership not captured; search by name or store number'),
      ];
      grid.replaceChildren(...entries.map(([key, label, stateName, detail]) => {
        const item = doc.createElement('button');
        item.type = 'button';
        item.className = 'vx-capture-item';
        item.dataset.captureKey = key;
        item.dataset.captureState = stateName;
        item.setAttribute('aria-label', label + ': ' + statusText(stateName) + '. ' + detail);
        const name = doc.createElement('span');
        name.textContent = label;
        const state = doc.createElement('span');
        state.className = 'vx-capture-state';
        state.textContent = statusText(stateName);
        item.append(name, state);
        const note = doc.createElement('span');
        note.className = 'vx-capture-detail';
        note.textContent = detail;
        item.append(note);
        return item;
      }));
    }
    const base = captured('basePayment'), total = captured('payment');
    const rows = (v34Deal.products || []).filter(p => /darwin/i.test(p.source || ''));
    const monthly = rows.map(p => cents(p.vxHistoricalCapturedMonthly));
    const usable = base !== null && total !== null && rows.length > 0 && monthly.every(value => value !== null);
    const sum = usable ? monthly.reduce((a, value) => a + value, 0) : 0;
    const difference = usable ? Math.abs(total - base - sum) : 0;
    warning.hidden = !usable || difference === 0;
    warning.textContent = warning.hidden ? '' :
      'Review captured quote: total minus base ' + v34Money((total - base) / 100) +
      '; captured product row monthly amounts ' + v34Money(sum / 100) +
      ' (difference ' + v34Money(difference / 100) +
      '). Verify selections, missing rows, taxes and separate SPP against Darwin. No amounts changed.';
    let ramWarning = doc.getElementById('vxHistoricalRamReview');
    if (!ramWarning) {
      ramWarning = doc.createElement('aside');
      ramWarning.id = 'vxHistoricalRamReview';
      ramWarning.setAttribute('role', 'status');
      reviewDetails.append(ramWarning);
    }
    const form = state.form || {};
    ramWarning.hidden = String(form.make || '').trim().toLowerCase() !== 'ram';
    const extension = String(form.year || '').trim() === '2026'
      ? ' The 2026 original-owner retail powertrain extension can be up to 10 years / 100,000 miles, subject to program conditions; it excludes fully electric vehicles and does not transfer to later owners.'
      : '';
    ramWarning.textContent = ramWarning.hidden ? '' :
      'Needs warranty verification: basic and powertrain coverage differ; historical Ram defaults may be wrong.' + extension +
      ' Verify VIN, model, powertrain, original ownership, purchase channel, in-service date and mileage with the manufacturer.' +
      ' The customer presentation may still show unverified defaults.';
    const pending = [
      [importReview, 'import warnings'], [optionsWarning, 'payment options'], [warning, 'payment difference'],
      [productTotal, 'product total and selection'], [ramWarning, 'warranty'],
    ].filter(([item]) => !item.hidden).map(([, label]) => label);
    reviewDetails.hidden = pending.length === 0;
    reviewDetails.querySelector('summary').textContent =
      'Review required: ' + pending.join(', ') + ' - show details';
  };
  const dealSession = globalThis.VXDealSession;
  if (typeof dealSession?.mark !== 'function') throw new Error('Historical manual-field provenance handler unavailable');
  const markDealField = dealSession.mark;
  dealSession.mark = function (key, value) {
    const result = markDealField.call(this, key, value);
    if (key === 'customer' || key === 'vin') apply();
    return result;
  };
  for (const name of ['v38OpenManager', 'v38RenderManager', 'v52RenderManagerAudit']) {
    const original = globalThis[name];
    if (typeof original !== 'function') throw new Error('Historical Manager hook unavailable: ' + name);
    globalThis[name] = function (...args) {
      const result = original.apply(this, args);
      apply();
      return result;
    };
  }
  const getWorker = globalThis.v20GetWorker;
  if (typeof getWorker !== 'function') throw new Error('Historical OCR worker hook unavailable');
  const guardedWorkers = new WeakSet();
  globalThis.v20GetWorker = async function (...args) {
    const worker = await getWorker.apply(this, args);
    if (worker && !guardedWorkers.has(worker)) {
      for (const method of ['recognize', 'setParameters']) {
        const original = worker[method];
        if (typeof original !== 'function') throw new Error('Historical OCR worker is missing ' + method + '.');
        worker[method] = function (...input) {
          if (worker.vxTimedOut) return Promise.reject(new Error('Screenshot text recognition timed out. The current deal was kept; try the screenshot again.'));
          return new Promise((resolve, reject) => {
            let settled = false;
            const timer = setTimeout(() => {
              if (settled) return;
              settled = true;
              worker.vxTimedOut = true;
              if (v20OcrWorker === worker) { v20OcrWorker = null; v20OcrPromise = null; }
              try {
                Promise.resolve(worker.terminate()).catch(error => console.warn('Could not terminate timed-out OCR worker.', error));
              } catch (error) {
                console.warn('Could not terminate timed-out OCR worker.', error);
              }
              reject(new Error('Screenshot text recognition timed out. The current deal was kept; try the screenshot again.'));
            }, 90000);
            Promise.resolve().then(() => original.apply(worker, input)).then(value => {
              if (settled) return;
              settled = true; clearTimeout(timer); resolve(value);
            }, error => {
              if (settled) return;
              settled = true; clearTimeout(timer); reject(error);
            });
          });
        };
      }
      guardedWorkers.add(worker);
    }
    return worker;
  };
  const findTable = globalThis.v59FindTable;
  if (typeof findTable !== 'function') throw new Error('Historical OCR table detector unavailable');
  globalThis.v59FindTable = function (lines, width, height) {
    const table = findTable.call(this, lines, width, height);
    if (!table || table.priceLeft === null) return table;
    const headerWords = lines.filter(line =>
      Math.abs(line.y - table.headerY) < Math.max(14, Math.min(42, height * .035))
    ).flatMap(line => line.words);
    const monetaryHeadings = headerWords.filter(word =>
      /^(?:sell(?:ing)?|price|amount|cost)$/i.test(word.text.replace(/[^a-z]/gi, '')) &&
      word.x > table.nameHeadingLeft);
    const sells = monetaryHeadings.filter(word => /^sell(?:ing)?$/i.test(word.text.replace(/[^a-z]/gi, '')));
    const prices = monetaryHeadings.filter(word => /^price$/i.test(word.text.replace(/[^a-z]/gi, '')));
    const pairs = sells.flatMap(sell => prices.filter(price => {
      const glyph = Math.max(sell.y1 - sell.y0, price.y1 - price.y0);
      return price.x0 >= sell.x0 - glyph && price.x0 - sell.x1 <= glyph * 3 &&
        Math.abs(price.y - sell.y) <= glyph * 1.5;
    }).map(price => [sell, price]));
    const firstHeading = [...monetaryHeadings].sort((a, b) => a.x0 - b.x0)[0];
    if (pairs.length !== 1 || !pairs[0].includes(firstHeading)) {
      const amountStarts = lines.filter(line => line.y >= table.firstY && line.y < table.bottomY)
        .flatMap(line => line.words).filter(word =>
          word.x0 > table.nameHeadingLeft + width * .095 &&
          /^(?:\\$\\s*)?\\d[\\d,]*(?:\\.\\d{2})$/.test(word.text)).map(word => word.x0);
      const unknownLeft = Math.min(table.priceLeft, ...amountStarts);
      table.nameRight = Math.min(table.nameRight, unknownLeft - 3);
      table.vxUnknownSellLeft = unknownLeft;
      table.priceLeft = null;
      return table;
    }
    const priceHeadings = pairs[0];
    const sellRight = Math.max(...priceHeadings.map(word => word.x1));
    const nextHeading = headerWords.filter(word =>
      /^(?:daily|monthly|mo|payment|biweekly|status|selected?|decision|term|months|mileage|miles|deductible)$/i
        .test(word.text.replace(/[^a-z]/gi, '')) && word.x0 > sellRight
    ).sort((a, b) => a.x0 - b.x0)[0];
    const interveningHeading = nextHeading && headerWords.some(word =>
      !priceHeadings.includes(word) && word.x0 > sellRight && word.x0 < nextHeading.x0 &&
      /[a-z]/i.test(word.text));
    if (interveningHeading) {
      const sell = sells[0], sellLeft = table.cells?.price?.left ?? sell.x0 - (sell.y1 - sell.y0) * 1.2;
      table.nameRight = Math.min(table.nameRight, sellLeft - 3);
      table.vxUnknownSellLeft = sellLeft;
      table.priceLeft = null;
      return table;
    }
    const daily = headerWords.filter(word =>
      /^daily$/i.test(word.text.replace(/[^a-z]/gi, '')) &&
      priceHeadings.some(price => word.x0 > price.x1)
    ).sort((a, b) => a.x0 - b.x0)[0];
    if (daily) {
      const margin = Math.max(3, (daily.y1 - daily.y0) * .3);
      const sellHeading = priceHeadings.filter(word => word.x1 < daily.x0)
        .sort((a, b) => a.x0 - b.x0)[0];
      const sellLeft = table.cells?.price?.left ?? sellHeading.x0 - (sellHeading.y1 - sellHeading.y0) * 1.2;
      table.priceLeft = Math.min(table.priceLeft, sellLeft);
      table.nameRight = Math.min(table.nameRight, table.priceLeft - margin);
      table.priceRight = Math.min(table.priceRight, daily.x0 - margin);
      if (table.cells?.price) table.cells.price.right = Math.min(table.cells.price.right, table.priceRight);
      if (table.priceLeft >= table.priceRight) table.priceLeft = null;
    } else if (priceHeadings.length) {
      const sellHeading = priceHeadings.sort((a, b) => a.x0 - b.x0)[0];
      const next = headerWords.some(word =>
        /^(?:monthly|mo|payment|biweekly|status|selected?|decision|term|months|mileage|miles|deductible)$/i
          .test(word.text.replace(/[^a-z]/gi, '')) && word.x0 > sellHeading.x1);
      if (!next) {
        const sellLeft = table.cells?.price?.left ?? sellHeading.x0 - (sellHeading.y1 - sellHeading.y0) * 1.2;
        table.nameRight = Math.min(table.nameRight, sellLeft - 3);
        table.vxUnknownSellLeft = sellLeft;
        table.priceLeft = null;
      }
    }
    return table;
  };
  const readProducts = globalThis.v59ReadProducts;
  if (typeof readProducts !== 'function') throw new Error('Historical OCR product reader unavailable');
  globalThis.v59ReadProducts = function (canvas, lines, table) {
    const result = readProducts.apply(this, arguments);
    const sellWords = row => row.words.filter(word => !word.wholeLine &&
      word.x >= table.priceLeft && word.x1 <= table.priceRight);
    const rows = table?.priceLeft != null ? lines.filter(row => row.y >= table.firstY && row.y < table.bottomY) : [];
    for (const product of result.products) {
      const row = rows.find(item => item.y === product.v59SourceY);
      const uncertain = row && sellWords(row).find(word =>
        /^\\$\\d[\\d,]*$/.test(word.text) && /[1-9]/.test(word.text));
      if (uncertain) {
        product.vxUncertainSellPriceText = uncertain.text;
        product.price = null;
        product.vxCapturedSellPrice = null;
        product.v59PriceUncertain = true;
        product.v59NeedsReview = true;
        product.decision = 'review';
        result.warnings.push('Review ' + product.name.slice(0, 55) + ' (sell price punctuation unclear)');
      }
      product.vxHistoricalCapturedMonthly = product.vxCapturedMonthly ?? product.monthly ?? null;
    }
    return result;
  };
  const readFinanceRows = globalThis.vxReadFinanceRows;
  if (typeof readFinanceRows !== 'function') throw new Error('Historical finance row reader unavailable');
  globalThis.vxReadFinanceRows = function (rows, ...args) {
    const separated = [];
    for (const row of rows) {
      if (!row.words?.length) { separated.push(row); continue; }
      let start = 0;
      for (let i = 1; i + 1 < row.words.length; i++) {
        const previous = row.words[i - 1], current = row.words[i], next = row.words[i + 1];
        const glyph = Math.max(current.y1 - current.y0, previous.y1 - previous.y0);
        if (!/^cash$/i.test(current.text) || !/^down[:|]?$/i.test(next.text) ||
            current.x0 - previous.x1 < glyph * 2) continue;
        const words = row.words.slice(start, i);
        if (words.length) separated.push({ ...row, words, text: words.map(word => word.text).join(' ') });
        start = i;
      }
      const words = row.words.slice(start);
      if (words.length) separated.push({ ...row, words, text: words.map(word => word.text).join(' ') });
    }
    return readFinanceRows.call(this, separated, ...args);
  };
  const extract = globalThis.v58ExtractDeal;
  if (typeof extract !== 'function') throw new Error('Historical OCR extraction hook unavailable');
  const holdScenarioPayments = read => {
    if (!read?.facts) return;
    delete read.facts.vxFinanceActivePanel;
    for (const key of ['basePayment', 'payment']) {
      delete read.facts[key];
      if (read.fields) delete read.fields[key];
      if (read.facts.vxFinanceEvidence) delete read.facts.vxFinanceEvidence[key];
    }
    read.facts.vxPaymentOptionsNeedReview = true;
  };
  const activeFinancePanel = (read, lines) => {
    const evidence = read?.facts?.vxFinanceEvidence;
    const bases = (evidence?.basePayment || []).filter(item =>
      /^payment\\s*\\(\\s*base\\s*\\)$/i.test(item.label) && item.box?.length === 4);
    if (bases.length !== 1 || (evidence.basePayment || []).length !== 1) return null;
    const base = bases[0], height = base.box[3] - base.box[1];
    if (!(height > 0)) return null;
    const payments = (evidence.payment || []).filter(item =>
      /^payment$/i.test(item.label) && item.box?.length === 4 &&
      Math.abs(item.box[0] - base.box[0]) <= height &&
      item.box[1] > base.box[3] && item.box[1] - base.box[3] <= height * 4);
    if (payments.length !== 1) return null;
    const headers = lines.flatMap(line => line.words || []).filter(word =>
      /^finance$/i.test(word.text) && Math.abs(word.x0 - base.box[0]) <= height * 2 &&
      word.y1 < base.box[1] && base.box[1] - word.y1 <= height * 16);
    if (headers.length !== 1) return null;
    const optionRows = lines.filter(line => /\\bpayment\\s+options?\\b/i.test(line.text));
    if (!optionRows.length) return null;
    for (const row of optionRows) {
      const words = row.words || [];
      const index = words.findIndex((word, i) => /^payment$/i.test(word.text) &&
        /^options?$/i.test(words[i + 1]?.text || ''));
      if (index < 0) return null;
      const left = words[index].x0, right = words[index + 1].x1;
      if (!(left > Math.max(base.box[2], payments[0].box[2]) + height ||
            right < Math.min(base.box[0], payments[0].box[0]) - height)) return null;
    }
    return { basePayment: base.value, payment: payments[0].value };
  };
  const applyActiveFinancePanel = (facts, pair) => {
    facts.basePayment = pair.basePayment;
    facts.payment = pair.payment;
    facts.vxFinanceActivePanel = pair;
    if (facts.vxFinanceConflicts) {
      facts.vxFinanceConflicts = facts.vxFinanceConflicts.filter(key => key !== 'basePayment' && key !== 'payment');
      if (!facts.vxFinanceConflicts.length) delete facts.vxFinanceConflicts;
    }
  };
  globalThis.v58ExtractDeal = function (...args) {
    const result = extract.apply(this, args);
    if (args[2].some(row => /\\bpayment\\s+options?\\b/i.test(row.text))) {
      const pair = activeFinancePanel(result, args[2]);
      if (pair) {
        applyActiveFinancePanel(result.facts, pair);
        if (result.fields) {
          result.fields.basePayment = pair.basePayment;
          result.fields.payment = pair.payment;
        }
      } else holdScenarioPayments(result);
    }
    const coBuyers = [];
    for (const row of args[2]) {
      const words = row.words;
      const coBuyer = words.findIndex(word => /^cobuyer[:|]?$/i.test(word.text));
      if (coBuyer >= 0) {
        const parts = [];
        let previous = words[coBuyer];
        let uncertain = false;
        for (const word of words.slice(coBuyer + 1)) {
          if (word.x0 - previous.x1 > Math.max(12, (previous.y1 - previous.y0) * 3)) {
            uncertain = !/^(?:term|apr|base|total|products?)[:|]?$/i.test(word.text);
            break;
          }
          if (!/^[A-Za-z][A-Za-z'-]*$/.test(word.text) || !Number.isFinite(word.confidence) || word.confidence < 85) {
            uncertain = true;
            break;
          }
          parts.push(word.text);
          previous = word;
        }
        if (!uncertain && parts.length >= 2 && parts.length <= 5) coBuyers.push(parts.join(' '));
      }
      const buyer = words.findIndex(word => /^buyer[:|]?$/i.test(word.text));
      if (buyer < 0) continue;
      const boundary = words.findIndex((word, index) => {
        if (index <= buyer + 1) return false;
        const label = /^(?:term|apr|products?)[:|]?$/i.test(word.text) ||
          /^(?:base|total)$/i.test(word.text) && /^payment[:|]?$/i.test(words[index + 1]?.text || '');
        const previous = words[index - 1];
        return label && word.x0 - previous.x1 > Math.max(12, (previous.y1 - previous.y0) * 3);
      });
      if (boundary < 0) continue;
      const isolated = v20ParseOCRText(words.slice(buyer, boundary).map(word => word.text).join(' ')).customer;
      if (!isolated) continue;
      const contaminated = isolated + ' ' + words[boundary].text.replace(/[:|]$/, '');
      for (const target of [result.fields, result.facts]) {
        if (target?.customer?.toLowerCase() === contaminated.toLowerCase()) target.customer = isolated;
      }
    }
    if (!result.facts.coBuyer && coBuyers.length === 1) result.facts.coBuyer = coBuyers[0];
    return result;
  };
  const combineFinance = globalThis.vxCombineFinanceReads;
  if (typeof combineFinance !== 'function') throw new Error('Historical finance evidence combiner unavailable');
  globalThis.vxCombineFinanceReads = function (primary, additional) {
    const pair = primary.vxFinanceActivePanel;
    const otherPair = additional.vxFinanceActivePanel;
    const result = combineFinance.apply(this, arguments);
    if (primary.vxPaymentOptionsNeedReview || additional.vxPaymentOptionsNeedReview) {
      holdScenarioPayments({ facts: primary });
    } else if (pair || otherPair) {
      if (pair && otherPair && pair.basePayment === otherPair.basePayment && pair.payment === otherPair.payment) {
        applyActiveFinancePanel(primary, pair);
      } else holdScenarioPayments({ facts: primary });
    }
    return result;
  };
  const validateSnapshot = globalThis.v59ValidateSnapshot;
  if (typeof validateSnapshot !== 'function') throw new Error('Historical import validation hook unavailable');
  globalThis.v59ValidateSnapshot = function (facts, products, warnings) {
    if (facts.vxPaymentOptionsNeedReview) {
      warnings.push('Payment Options detected: verify the active Finance panel payments in Manager Controls.');
    } else if (facts.vxFinanceActivePanel) {
      warnings.push('Payment Options detected: verify the captured Finance panel payments; alternatives were not used.');
    }
    return validateSnapshot.apply(this, arguments);
  };
  const determineDealType = globalThis.v46DetermineDealType;
  if (typeof determineDealType !== 'function') throw new Error('Historical deal-type detector unavailable');
  globalThis.v46DetermineDealType = function (facts) {
    const manual = String(facts?.vxManualDealType || '').toUpperCase();
    if (['CASH', 'FINANCE', 'LEASE'].includes(manual)) {
      return { type: manual, reason: 'manager-selected deal type' };
    }
    const detected = determineDealType.call(this, facts);
    const declared = String(facts?.declaredDealType || facts?.dealtype || facts?.dealType || facts?.transactionType || '').toUpperCase();
    if (detected.type === 'LEASE' || detected.type === 'FINANCE' ||
        declared === 'CASH' || facts?.vxFinanceConflicts?.length) return detected;
    if (facts?.vxDealTypeEvidence === 'CASH') {
      return { type: 'CASH', reason: 'explicit Cash transaction or panel heading' };
    }
    return detected.type === 'CASH'
      ? { type: 'UNKNOWN', reason: 'deal type requires explicit evidence' }
      : detected;
  };
  const extractDeal = globalThis.v58ExtractDeal;
  if (typeof extractDeal !== 'function' || typeof globalThis.v58AnchoredValue !== 'function') {
    throw new Error('Historical anchored deal-field reader unavailable');
  }
  globalThis.v58ExtractDeal = function (...args) {
    const result = extractDeal.apply(this, args);
    const facts = result.facts || (result.facts = {});
    const lines = Array.isArray(args[2]) ? args[2] : [];
    const table = args[3];
    const beforeProducts = lines.filter(line => table == null || line.y < table.headerY);
    const hasCashHeading = beforeProducts.some(line =>
      /\\bCASH\\s+(?:TRANSACTION|PURCHASE|DEAL)\\b/i.test(line.text) ||
      /^\\s*CASH(?:\\s*[:|])?\\s*$/i.test(line.text)
    );
    if (hasCashHeading) facts.vxDealTypeEvidence = 'CASH';
    const cashAmount = globalThis.v58AnchoredValue(lines, /\\bCASH\\s+AMOUNT\\b/i, 'money');
    if (cashAmount !== null && Number.isFinite(Number(cashAmount)) && Number(cashAmount) >= 0) {
      facts.cashAmount = Number(cashAmount);
    }
    let dealNumber = null;
    for (const line of lines) {
      const match = String(line.text || '').match(
        /\\bDEAL\\s+(?:NUMBER|NUM|NO\\.?|ID)\\b\\s*[:#|]?\\s*([A-Z0-9]+(?:\\s*-\\s*[A-Z0-9]+)*)/i
      );
      if (!match) continue;
      const value = match[1].replace(/\\s+/g, '').toUpperCase();
      if (value && !/^(?:DASHBOARD|STORE|CASH|FINANCE|LEASE)$/i.test(value)) {
        dealNumber = value;
        break;
      }
    }
    if (dealNumber) facts.darwinDealNumber = dealNumber;
    else if (/^(?:DASHBOARD|DEAL\\s+DASHBOARD)$/i.test(String(facts.darwinDealNumber || '').trim())) {
      delete facts.darwinDealNumber;
    }
    return result;
  };
  const readProductsWithSourceColumn = globalThis.v59ReadProducts;
  if (typeof readProductsWithSourceColumn !== 'function' ||
      typeof globalThis.v59MoneyTokens !== 'function' ||
      typeof globalThis.v58Median !== 'function') {
    throw new Error('Historical product-price reader unavailable');
  }
  globalThis.v59ReadProducts = function (canvas, lines, table) {
    const result = readProductsWithSourceColumn.apply(this, arguments);
    if (!table || !Number.isFinite(table.priceLeft) || !Number.isFinite(table.priceRight)) return result;
    const glyphs = lines.flatMap(line => line.words || [])
      .map(word => word.y1 - word.y0).filter(value => Number.isFinite(value) && value > 0);
    const glyph = globalThis.v58Median(glyphs) || 12;
    const headerWords = lines.filter(line => Math.abs(line.y - table.headerY) < Math.max(14, glyph * 1.6))
      .flatMap(line => line.words || []);
    const sell = headerWords.find(word => /^sell(?:ing)?$/i.test(String(word.text || '').replace(/[^a-z]/gi, '')));
    const price = sell && headerWords.find(word =>
      /^price$/i.test(String(word.text || '').replace(/[^a-z]/gi, '')) &&
      word.x0 >= sell.x0 && word.x0 - sell.x1 <= glyph * 4
    );
    if (!sell || !price) return result;
    const originalPriceLeft = table.priceLeft;
    const left = Math.max(table.tableStart || 0, table.priceLeft - Math.max(150, glyph * 10));
    if (left < table.priceLeft) {
      table.priceLeft = left;
      table.nameRight = Math.min(table.nameRight, left - 3);
      if (table.cells?.price) table.cells.price.left = Math.min(table.cells.price.left, left);
    }
    const rows = lines.filter(row => row.y >= table.firstY && row.y < table.bottomY);
    for (const product of result.products) {
      const row = rows.find(item => item.y === product.v59SourceY);
      if (!row) continue;
      const words = row.words.filter(word => !word.wholeLine &&
        word.x0 >= table.priceLeft && word.x1 > originalPriceLeft && word.x1 <= table.priceRight);
      if (product.vxUncertainSellPriceText || words.some(word =>
        /^\\$\\d[\\d,]*$/.test(word.text) && /[1-9]/.test(word.text))) continue;
      const tokens = globalThis.v59MoneyTokens(words);
      if (tokens.length !== 1) continue;
      const value = tokens[0];
      if (product.price !== value) {
        product.price = value;
        product.vxCapturedSellPrice = value;
        product.vxCapturedSellPriceSource = 'Darwin Sell Price column';
      }
      product.v59PriceUncertain = false;
    }
    return result;
  };
  const originalCashPricing = globalThis.v38Pricing;
  if (typeof originalCashPricing !== 'function') throw new Error('Historical package pricing unavailable');
  const cashProtectionPricing = tier => {
    const products = (v38Packages[tier || v38TierActive] || []).map(v38Find)
      .filter(product => product && !v38Ineligible(product));
    const pricesKnown = products.every(product => product.price !== null && product.price !== undefined && String(product.price).trim() !== '' &&
      Number.isFinite(Number(product.price)) && Number(product.price) >= 0);
    const sum = pricesKnown ? products.reduce((total, product) => total + Number(product.price), 0) : null;
    return {
      label: 'Cash protection amount',
      value: sum === null ? 'Price to verify' : v38Money(sum),
      info: 'Selected cash-protection sell prices only; taxes and fees require a verified quote.',
      sum,
    };
  };
  globalThis.v38Pricing = function (tier, ...args) {
    if (String(state.form?.dealtype || '').toUpperCase() === 'CASH') return cashProtectionPricing(tier);
    return originalCashPricing.call(this, tier, ...args);
  };
  const originalSetStructure = globalThis.v38SetStructure;
  if (typeof originalSetStructure !== 'function') throw new Error('Historical Manager deal-type control unavailable');
  globalThis.v38SetStructure = function (key, value, ...args) {
    const result = originalSetStructure.call(this, key, value, ...args);
    const manual = String(value || '').toUpperCase();
    if (key === 'dealtype' && ['CASH', 'FINANCE', 'LEASE'].includes(manual)) {
      v34Deal.facts = v34Deal.facts || {};
      v34Deal.facts.vxManualDealType = manual;
      state.form.dealtype = manual;
      globalThis.VXDealSession?.mark?.('dealtype', manual);
      if (typeof globalThis.v38Update === 'function') globalThis.v38Update();
    }
    return result;
  };
  const originalMenuRender = globalThis.v38RenderMenu;
  if (typeof originalMenuRender !== 'function') throw new Error('Historical customer menu renderer unavailable');
  const originalAutoBuild = globalThis.v38AutoBuild;
  if (typeof originalAutoBuild !== 'function') throw new Error('Historical package builder unavailable');
  globalThis.v38AutoBuild = function (keepSelected = false, ...args) {
    const facts = v34Deal.facts || {};
    if (facts.vxDealTypeEvidence === 'CASH' && facts.vxCashPackagesInitialized && !keepSelected) return;
    return originalAutoBuild.call(this, keepSelected, ...args);
  };
  globalThis.v38RenderMenu = function (...args) {
    const facts = v34Deal.facts || {};
    let shouldSeedCashPackages = false;
    if (/Darwin full-screen OCR/i.test(v34Deal.source || '')) {
      const manual = String(facts.vxManualDealType || '').toUpperCase();
      const detected = ['CASH', 'FINANCE', 'LEASE'].includes(manual)
        ? { type: manual }
        : globalThis.v46DetermineDealType(facts);
      state.form.dealtype = detected.type;
      shouldSeedCashPackages = facts.vxDealTypeEvidence === 'CASH' &&
        !v59QC.last?.sameDeal && !facts.vxCashPackagesInitialized;
    }
    let result = originalMenuRender.apply(this, args);
    if (shouldSeedCashPackages) {
      const selected = v34Deal.products.filter(product =>
        product.source === 'Darwin screenshot' &&
        product.v59DarwinStatus === 'accepted' &&
        !product.v38Blocked && !product.deleted &&
        v38EligibleForDeal(product)
      ).map(product => product.id);
      for (const tier of V38_TIERS) v38Packages[tier] = [...selected];
      facts.vxCashPackagesInitialized = true;
      v38TierActive = 'premium';
      v38ApplyActive();
      result = originalMenuRender.apply(this, args);
    }
    if (String(state.form?.dealtype || '').toUpperCase() !== 'CASH') return result;
    const menu = document.getElementById('v34Menu');
    for (const tier of V38_TIERS) {
      const card = menu?.querySelector('.v38-tier[data-v38-target="' + tier + '"]');
      const panel = card?.querySelector('.v43-tier-payment');
      if (!panel) continue;
      const pricing = cashProtectionPricing(tier);
      const label = panel.querySelector('.v43-payment-label');
      const value = panel.querySelector('.v43-payment-value');
      const qualifier = panel.querySelector('.v43-payment-qualifier');
      if (label) label.textContent = pricing.label;
      if (value) value.textContent = pricing.value;
      if (qualifier) qualifier.textContent =
        (tier === v38TierActive ? 'Selected package' : 'Click to compare') +
        ' · product sell prices before taxes and fees';
      panel.setAttribute('aria-label', 'Select ' + V38_TITLES[tier] + ' package; ' +
        pricing.label + ': ' + pricing.value);
    }
    const quote = cashProtectionPricing(v38TierActive);
    const mode = document.getElementById('v34PayMode');
    const amount = document.getElementById('v34HeroPrice');
    const subtitle = document.getElementById('v34HeroSub');
    const note = document.getElementById('v34PricingNote');
    if (mode) mode.textContent = quote.label;
    if (amount) amount.textContent = quote.value;
    if (subtitle) subtitle.textContent = 'Selected product sell prices before applicable taxes; no monthly payment applies.';
    if (note) note.textContent = 'Cash purchase: only selected product sell prices are shown. Taxes, fees and out-the-door figures need a verified quote.';
    return result;
  };
  const originalFullRead = globalThis.v34ReadFullScreenshot;
  if (typeof originalFullRead !== 'function') throw new Error('Historical full-screen import handler unavailable');
  const finalizeImportedDeal = async function (...args) {
    const priorManualType = String(v34Deal.facts?.vxManualDealType || '').toUpperCase();
    const result = await originalFullRead.apply(this, args);
    if (v34Deal.source !== 'Darwin full-screen OCR · spatial V59') return result;
    if (v59QC.last?.sameDeal && ['CASH', 'FINANCE', 'LEASE'].includes(priorManualType)) {
      v34Deal.facts.vxManualDealType = priorManualType;
    }
    const detected = globalThis.v46DetermineDealType(v34Deal.facts || {});
    state.form.dealtype = detected.type;
    globalThis.v38RenderMenu();
    if (typeof globalThis.v38RenderManager === 'function') globalThis.v38RenderManager();
    if (v59QC.last) v59QC.last.vxCashImportReady = true;
    apply();
    return result;
  };
  globalThis.v34ReadFullScreenshot = finalizeImportedDeal;
  globalThis.v59ReadFullScreenshot = finalizeImportedDeal;
  apply();
})();
</script>`;

function replaceOnce(text, before, after, label) {
  const first = text.indexOf(before);
  if (first < 0 || text.indexOf(before, first + before.length) !== -1) {
    throw new Error(`Historical candidate: expected exactly one ${label}.`);
  }
  return text.slice(0, first) + after + text.slice(first + before.length);
}

function replaceAllLiteral(text, before, after, label) {
  if (!before) throw new Error(`Historical candidate: empty literal for ${label}.`);
  const count = text.split(before).length - 1;
  if (count === 0) return text;
  return text.split(before).join(after);
}


/**
 * Prevent the known broken historic scene from displaying a green/blurred artifact.
 * The original image node is preserved when scenicAssetAvailable is explicitly true.
 * This does not manufacture or replace the owner's approved mountain photograph.
 */
function neutralizeMissingScenery(html) {
  const withoutMissingImage = replaceOnce(
    html, "    surface.appendChild(element('image',{href:'/presentation/mountain-stage-r51025.webp',x:0,y:0,width:1600,height:900,preserveAspectRatio:'xMidYMid slice','data-vx-scenic-background':'mountain-stage'}));",
    "    // Approved mountain-stage image is not packaged with this historical build; retain the existing neutral silver backdrop.", 'missing customer scenic image');
  return replaceOnce(
    withoutMissingImage, "  background:linear-gradient(180deg,#f8fafcf7,#f7f9fbf0 38%,#f4f7fae3 65%,#edf1f4cf),url('/presentation/mountain-stage-r51025.webp') center/cover no-repeat,#eff3f7!important;",
    "  background:linear-gradient(180deg,#f8fafc,#f7f9fb 55%,#edf1f4)!important;", 'missing customer menu scenic image');
}

function prepareCandidate(html, { presentationProposal = false, scenicAssetAvailable = false } = {}) {
  const pattern = /(\/\* Embedded Queue Alert build [^*]+\*\/[\s\S]*?const encoded=')([^']+)(')/g;
  const matches = [...html.matchAll(pattern)];
  if (matches.length !== 1) throw new Error('Historical candidate: expected one embedded Queue payload.');
  const queue = Buffer.from(matches[0][2], 'base64');
  if (crypto.createHash('sha256').update(queue).digest('hex') !== queueHash) {
    throw new Error('Historical candidate: embedded Queue does not match the recorded original.');
  }
  let patched = queue.toString('utf8');
  patched = replaceOnce(patched, '  var lastFrameCount = null;',
    '  var retrySample = false;\n  var lastFrameCount = null;', 'Queue frame counter');
  patched = replaceOnce(patched, '  var picker = new CropEditor({ canvas: $("preview"), viewport: $("previewViewport"), onChange: updateCrop, onApply(area, { remember }) {',
    '  var picker = new CropEditor({ canvas: $("preview"), viewport: $("previewViewport"), onChange: updateCrop, onApply(area, { remember }) {\n    retrySample = false;', 'Queue area application');
  patched = replaceOnce(patched, '      session.pause();',
    '      retrySample = false;\n      session.pause();', 'Queue pause');
  patched = replaceOnce(patched, '      session.arm();',
    '      retrySample = false;\n      session.arm();', 'Queue arm');
  patched = replaceOnce(patched, '    session.stop();',
    '    retrySample = false;\n    session.stop();', 'Queue stop');
  patched = replaceOnce(patched,
    '    if (!session.armed || !owner.owned || !validActiveArea()) return;\n    if (!fresh) return;\n    const frame = readSample();\n    if (!frame) return;',
    `    if (!session.armed || !owner.owned || !validActiveArea()) {
      retrySample = false;
      return;
    }
    if (!fresh && !retrySample) return;
    let frame;
    try {
      frame = readSample();
    } catch (error) {
      retrySample = true;
      throw error;
    }
    if (!frame) return;
    retrySample = false;`, 'Queue sample read');
  const replacement = matches[0][1] + Buffer.from(patched).toString('base64') + matches[0][3];
  let result = html.slice(0, matches[0].index) + replacement + html.slice(matches[0].index + matches[0][0].length);
  result = replaceOnce(result,
    `async function v20GetWorker(){
 if(v20OcrWorker)return v20OcrWorker;
 if(!v20OcrPromise){
  v20OcrPromise=(async()=>{
   v20Status('Loading the screenshot text reader (first use only)…');
   await v20LoadLibrary();
   const ocrRoot=new URL('/ocr/tesseract-5.1.1/',document.baseURI).href;
   const worker=await Tesseract.createWorker('eng',1,{
     workerPath:ocrRoot+'worker.min.js',corePath:ocrRoot,langPath:ocrRoot,workerBlobURL:false,logger:(m)=>{
    if(m.status==='recognizing text'&&m.progress!==undefined)v20Status('Reading screenshot… '+Math.round(m.progress*100)+'%');
   }});
   await worker.setParameters({tessedit_pageseg_mode:'6', preserve_interword_spaces:'1'});
   v20OcrWorker=worker;return worker;
  })().catch(e=>{v20OcrPromise=null;throw e;});
 }
 return v20OcrPromise;
}`,
    `async function v20GetWorker(){
 if(v20OcrWorker)return v20OcrWorker;
 if(!v20OcrPromise){
  const attempt={worker:null,timedOut:false,retired:false};
  const retire=()=>{
   if(!attempt.worker||attempt.retired)return;
   attempt.retired=true;
   try{Promise.resolve(attempt.worker.terminate()).catch(error=>console.warn('Could not terminate OCR initialization worker.',error));}
   catch(error){console.warn('Could not terminate OCR initialization worker.',error);}
  };
  const timeoutError=()=>Error('Screenshot text reader initialization timed out. The current deal was kept; try the screenshot again.');
  const load=(async()=>{
   v20Status('Loading the screenshot text reader (first use only)…');
   await v20LoadLibrary();
   if(attempt.timedOut)throw timeoutError();
   const ocrRoot=new URL('/ocr/tesseract-5.1.1/',document.baseURI).href;
   attempt.worker=await Tesseract.createWorker('eng',1,{
     workerPath:ocrRoot+'worker.min.js',corePath:ocrRoot,langPath:ocrRoot,workerBlobURL:false,logger:(m)=>{
    if(m.status==='recognizing text'&&m.progress!==undefined)v20Status('Reading screenshot… '+Math.round(m.progress*100)+'%');
   }});
   if(attempt.timedOut){retire();throw timeoutError();}
   await attempt.worker.setParameters({tessedit_pageseg_mode:'6', preserve_interword_spaces:'1'});
   if(attempt.timedOut){retire();throw timeoutError();}
   v20OcrWorker=attempt.worker;return attempt.worker;
  })();
  let timer;
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{attempt.timedOut=true;retire();reject(timeoutError());},90000);});
  const promise=Promise.race([load,timeout]).catch(error=>{retire();if(v20OcrPromise===promise)v20OcrPromise=null;throw error;}).finally(()=>clearTimeout(timer));
  v20OcrPromise=promise;
 }
 return v20OcrPromise;
}`,
    'OCR worker initialization recovery');
  result = replaceOnce(result,
    'async function v20ImageForOCR(file){\n if(file.size>48*1024*1024)',
    `async function vxDecodeScreenshot(file){
 let timedOut=false,timer;
 const error=()=>Object.assign(Error('Screenshot image decoding timed out. The current deal was kept; try the screenshot again.'),{vxImageTimeout:true});
 const decoded=Promise.resolve().then(()=>createImageBitmap(file)).then(bitmap=>{
  if(timedOut){bitmap.close();throw error();}
  return bitmap;
 });
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{timedOut=true;reject(error());},90000);});
 try{return await Promise.race([decoded,timeout]);}finally{clearTimeout(timer);}
}
async function v20ImageForOCR(file){
 if(file.size>48*1024*1024)`,
    'OCR bounded image decode');
  result = replaceOnce(result, 'const img=await createImageBitmap(file);',
    'const img=await vxDecodeScreenshot(file);', 'OCR image preparation decode');
  result = replaceOnce(result,
    "try{\n  bitmap=await createImageBitmap(file);\n  if(vxImportEpoch!==globalThis.VXDealSession?.epoch)return;",
    "try{\n  bitmap=await vxDecodeScreenshot(file);\n  if(vxImportEpoch!==globalThis.VXDealSession?.epoch)return;",
    'OCR dispatch image decode');
  result = replaceOnce(result,
    "}catch(e){if(vxImportEpoch!==globalThis.VXDealSession?.epoch)return;console.warn('V59 image dimensions unavailable',e);}",
    "}catch(e){if(vxImportEpoch!==globalThis.VXDealSession?.epoch)return;if(e?.vxImageTimeout){VXDealSession.failed(null,e);return;}console.warn('V59 image dimensions unavailable',e);}",
    'OCR dispatch decode timeout');
  result = replaceOnce(result,
    "bitmap=await createImageBitmap(record.file);if(!current())return '';",
    "bitmap=await vxDecodeScreenshot(record.file);if(!current())return '';",
    'OCR VIN image decode');
  result = replaceOnce(result,
    "}catch(_){return '';}\n  finally{\n    try{bitmap?.close();}catch(_){}",
    "}catch(error){if(error?.vxImageTimeout)throw error;console.warn('VIN reread unavailable.',error);return '';}\n  finally{\n    try{bitmap?.close();}catch(_){}",
    'OCR VIN decode timeout');
  result = replaceOnce(result,
    "const canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);",
    "const canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.vxSourceSize={width:img.width,height:img.height};",
    'OCR source dimensions');
  result = replaceOnce(result,
    "v34Status('Locating deal fields and product columns across the full screenshot…');\n  const worker=await v20GetWorker(),canvas=await v20ImageForOCR(file);",
    `v34Status('Locating deal fields and product columns across the full screenshot…');
  const vxBytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const vxImageFormat=vxBytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>vxBytes[i]===v)?'image/png':
   vxBytes.length>=3&&vxBytes[0]===255&&vxBytes[1]===216&&vxBytes[2]===255?'image/jpeg':
   vxBytes.length>=12&&String.fromCharCode(...vxBytes.slice(0,4))==='RIFF'&&String.fromCharCode(...vxBytes.slice(8,12))==='WEBP'?'image/webp':
   vxBytes.length>=2&&vxBytes[0]===66&&vxBytes[1]===77?'image/bmp':'unknown';
  const worker=await v20GetWorker(),canvas=await v20ImageForOCR(file);canvas.vxNativeFile=file;`,
    'OCR native image preparation');
  result = replaceOnce(result,
    'const priceWords=table.priceLeft!==null?row.words.filter(w=>w.x>=table.priceLeft&&w.x<table.priceRight):[];',
    'const priceWords=table.priceLeft!==null?row.words.filter(w=>w.x>=table.priceLeft&&w.x1<=table.priceRight):[];',
    'OCR sell-price cell');
  result = replaceOnce(result,
    "if(!category.mapped&&price===null&&!priceTokens.length&&monthly===null&&status.darwinStatus==='unverified'&&!Object.keys(coverage).length)continue;",
    "if(!category.mapped&&price===null&&!priceTokens.length&&monthly===null&&status.darwinStatus==='unverified'&&!Object.keys(coverage).length&&!(table.vxUnknownSellLeft!=null&&v59MoneyTokens(row.words.filter(w=>!w.wholeLine&&w.x>=table.vxUnknownSellLeft)).length))continue;",
    'OCR unresolved product row');
  result = replaceOnce(result,
    'const right=Math.min(canvas.width,Math.ceil(Math.max(...known.map(w=>w.x1))+glyph));',
    'const right=Math.min(canvas.width,Math.floor(table.priceRight),Math.ceil(Math.max(...known.map(w=>w.x1))+glyph));',
    'OCR price retry boundary');
  result = replaceOnce(result,
    'const missing=body.filter(row=>v59MoneyTokens(sell(row)).length!==1&&',
    "const missing=body.filter(row=>(v59MoneyTokens(sell(row)).length!==1||sell(row).some(w=>/^\\$\\d[\\d,]*$/.test(w.text)&&/[1-9]/.test(w.text)))&&",
    'OCR ambiguous integer price retry');
  result = replaceOnce(result,
    "const replacements=new Map();\n try{\n  await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:''});",
    "const replacements=new Map();let vxNativeBitmap=null;\n try{\n  if(canvas.vxNativeFile)vxNativeBitmap=await vxDecodeScreenshot(canvas.vxNativeFile);\n  await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:''});",
    'OCR native price image');
  result = replaceOnce(result,
    "const ctx=crop.getContext('2d',{willReadFrequently:true});ctx.drawImage(canvas,left,top,right-left,bottom-top,0,0,crop.width,crop.height);",
    "const ctx=crop.getContext('2d',{willReadFrequently:true}),source=vxNativeBitmap||canvas,sx=source.width/canvas.width,sy=source.height/canvas.height;ctx.fillStyle='#fff';ctx.fillRect(0,0,crop.width,crop.height);ctx.drawImage(source,left*sx,top*sy,(right-left)*sx,(bottom-top)*sy,0,0,crop.width,crop.height);",
    'OCR native price reread');
  result = replaceOnce(result,
    "}catch(_){/* Leave unreadable amounts unknown; never substitute another row. */}\n finally{try{await worker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});}catch(_){}}",
    "}catch(error){if(error?.vxImageTimeout)throw error;console.warn('Price-cell reread unavailable; amounts remain unverified.',error);}\n finally{vxNativeBitmap?.close();try{await worker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});}catch(error){console.warn('Could not restore OCR settings after price reread.',error);}}",
    'OCR native price image cleanup');
  result = replaceOnce(result,
    'const built=v59ReadProducts(canvas,lines,table),warnings=[...built.warnings],facts=read.facts||{},fields=read.fields||{};',
    "if(worker.vxTimedOut)throw Error('Screenshot text recognition timed out. The current deal was kept; try the screenshot again.');\n  const built=v59ReadProducts(canvas,lines,table),warnings=[...built.warnings],facts=read.facts||{},fields=read.fields||{};\n  if(facts.vxPaymentOptionsNeedReview){delete fields.basePayment;delete fields.payment;}",
    'OCR scenario payment fields');
  result = replaceOnce(result,
    'await VXDealSession.prepare(vxCapture,facts,fields,built.products);\n  old=vxCapture.snapshot.tier;',
    "await VXDealSession.prepare(vxCapture,facts,fields,built.products);\n  if(worker.vxTimedOut)throw Error('Screenshot text recognition timed out. The current deal was kept; try the screenshot again.');\n  old=vxCapture.snapshot.tier;",
    'OCR deal preparation timeout');
  result = replaceOnce(result,
    'v59QC.last={table:!!table,tableColumns:table?{nameLeft:table.tableStart,nameRight:table.nameRight,priceLeft:table.priceLeft,monthLeft:table.monthLeft}:null,',
    `const vxScaleX=canvas.vxSourceSize.width/canvas.width,vxScaleY=canvas.vxSourceSize.height/canvas.height;
  const vxSourceX=value=>value==null?null:Math.round(value*vxScaleX),vxSourceY=value=>value==null?null:Math.round(value*vxScaleY);
  v59QC.last={image:{sourceWidth:canvas.vxSourceSize.width,sourceHeight:canvas.vxSourceSize.height,format:vxImageFormat,declaredFormat:file.type,processedWidth:canvas.width,processedHeight:canvas.height},
   productTableNative:table?{nameLeft:vxSourceX(table.tableStart),nameRight:vxSourceX(table.nameRight),priceLeft:vxSourceX(table.priceLeft),priceRight:table.priceLeft==null?null:vxSourceX(table.priceRight),headerY:vxSourceY(table.headerY),bottomY:vxSourceY(table.bottomY)}:null,
   table:!!table,tableColumns:table?{nameLeft:table.tableStart,nameRight:table.nameRight,priceLeft:table.priceLeft,monthLeft:table.monthLeft}:null,`,
    'OCR native table diagnostics');
  result = replaceOnce(result,
    "    standbyText.textContent = message || 'Your presentation will begin shortly.';",
    `    const neutralMessages = new Set(['Your presentation will begin shortly.', 'Preparing your presentation…',
      'Your presentation will appear here.', 'Presentation ended.']);
    if (message && !neutralMessages.has(message)) {
      console.error('Unexpected customer standby message:', message);
      v44ManagerStatus('Customer view is on standby. Check presentation status before continuing.', true);
    }
    standbyText.textContent = neutralMessages.has(message) ? message : 'Your presentation will begin shortly.';`,
    'customer standby message');
  result = replaceOnce(result,
    "const validVIN = value => /^[A-HJ-NPR-Z0-9]{17}$/.test(value);",
    "const validVIN = value => typeof vxExactScreenshotVIN === 'function' && !!vxExactScreenshotVIN(value);",
    'VIN identity check digit');
  result = replaceOnce(result,
    "if (vin && !validVIN(vin)) throw new Error('Enter all 17 VIN characters without I, O or Q, or clear the field.');",
    "if (vin && !validVIN(vin)) throw new Error('Check all 17 VIN characters and the check digit, or clear the field.');",
    'VIN entry validation message');
  result = replaceOnce(result,
    "if (record.status === 'invalid') return {title: 'Check the VIN', detail: 'Use 17 characters without I, O or Q. Manual vehicle entry is available.'};",
    "if (record.status === 'invalid') return {title: 'Check the VIN', detail: 'Check all 17 characters and the check digit. Manual vehicle entry is available.'};",
    'VIN review validation message');
  result = replaceOnce(result,
    "  if (record.manual) return {title: 'Manual vehicle correction saved', detail:",
    "  if (record.vin && !validVIN(record.vin)) return {title: 'Check the VIN', detail: 'Check all 17 characters and the check digit. Manual vehicle corrections remain saved.'};\n  if (record.manual) return {title: 'Manual vehicle correction saved', detail:",
    'manual correction VIN warning');
  result = replaceOnce(result,
    " : 'VIN lookup remains available.')};",
    " : 'VIN lookup remains available.') + (record.warning ? ' ' + record.warning : '') + (record.reason ? ' ' + record.reason : '')};",
    'manual correction decode warning');
  result = replaceOnce(result,
    "    const incoming = {...rawFields}, vin = vinText(incoming.vin || (globalThis.VXDealSession?.captureChoice === 'same' ? currentVIN() : ''));\n    const evidence = pendingCapture?.evidence?.vin === vin",
    "    const incoming = {...rawFields}, vin = vinText(incoming.vin || (globalThis.VXDealSession?.captureChoice === 'same' ? currentVIN() : ''));\n    if (vinText(incoming.vin) && !validVIN(vin)) throw new Error('Check the captured VIN and its check digit before applying the vehicle details.');\n    const evidence = pendingCapture?.evidence?.vin === vin",
    'captured VIN validation');
  if (presentationProposal) {
    result = replaceOnce(result,
    "(function vinoryxOpeningCover() {\n  'use strict';",
    "(function vinoryxOpeningCover() {\n  'use strict';\n  const pruneProposalText=()=>{for(const node of document.querySelectorAll('text')){if(/Then we.?ll review the coverage and options available to you|Group 1\\s*[•·]\\s*ownership protection/i.test(node.textContent||''))node.remove();}};\n  pruneProposalText();\n  new MutationObserver(pruneProposalText).observe(document.body,{subtree:true,childList:true,characterData:true});",
    'proposal customer text observer');
    result = replaceOnce(result,
    " if(t==='Group 1  •  ownership protection' || t==='GROUP 1  •  VIRTUAL FINANCE & INSURANCE'){",
    " if(t==='Group 1  •  ownership protection'){drop(sh);}else if(t==='GROUP 1  •  VIRTUAL FINANCE & INSURANCE'){",
    'proposal verification footer shape drop');
    result = replaceOnce(result,
    "  const nativeRender = liveRenderSlide;",
    `  const removeProposalText = root => {
   for(const node of (root?.querySelectorAll?.('text')||[])){
    if(/Group 1\\s*[•·]\\s*ownership protection|Then we.?ll review the coverage and options available to you/i.test(node.textContent||''))node.remove();
   }
  };
  const nativeRender = liveRenderSlide;`,
    'proposal verification and footer cleanup');
    result = replaceOnce(result,
    "  globalThis.liveRenderSlide = function(xml,...args) {return isOpening(xml) ? render() : nativeRender.call(this,xml,...args);};",
    `  globalThis.liveRenderSlide = function(xml,...args) {
   const output=isOpening(xml)?render():nativeRender.call(this,xml,...args);
   removeProposalText(document.getElementById('liveSlideFrame'));
   return output;
  };`,
    'proposal verification and footer cleanup render');
    result = replaceAllLiteral(result,
      'Then we’ll review the coverage and options available to you.',
      '',
      'verification slide proposed text');
    result = replaceAllLiteral(result,
      'Then we\'ll review the coverage and options available to you.',
      '',
      'verification slide proposed text ASCII');
    for (const footer of [
      'Group 1 • ownership protection',
      'GROUP 1 • ownership protection',
      'Group 1  •  ownership protection',
      'GROUP 1  •  ownership protection',
    ]) {
      result = replaceAllLiteral(result, footer, '', 'customer presentation proposal footer');
    }
    result = replaceAllLiteral(result,
      " txt('Group 1  •  ownership protection',.55,7.20,9,500,'#647389');",
      '',
      'catalog footer render call');
    result = replaceAllLiteral(result,
      " t('Group 1  •  ownership protection',.59,7.20,9,500,'#697d92');",
      '',
      'custom product footer render call');
    result = replaceOnce(result,
    "function v38RenderMenu(){\n if(!document.getElementById('v34Menu'))return;",
    `function v38RenderMenu(){
 if(!document.getElementById('v34Menu'))return;
 if(!document.getElementById('vxPresentationProposalMenuStyle')){
  const style=document.createElement('style');style.id='vxPresentationProposalMenuStyle';
  style.textContent=\`
  #v34Menu.v34-menu{background:#fff!important;color:#142b45!important}
  #v34Menu.v34-menu .v34-menu-head{background:#fff!important;color:#142b45!important;border-bottom:1px solid #dce4ed!important}
  #v34Menu.v34-menu .v34-menu-title,#v34Menu.v34-menu #v34MenuVehicle{color:#142b45!important}
  #v34Menu.v34-menu .v38-package-grid{gap:12px!important}
  #v34Menu.v34-menu .v38-tier{background:#fff!important;border:1px solid #dfe6ed!important;border-radius:12px!important;box-shadow:0 2px 8px #1d36510a!important}
  #v34Menu.v34-menu .v38-tier:first-child{border:2px solid #49b9e8!important}
  #v34Menu.v34-menu .v43-tier-payment{background:#f8fafc!important;border:1px solid #dce5ed!important;border-radius:10px!important}
  #v34Menu.v34-menu .v34-menu-footer{background:#fff!important;border-top:1px solid #dce4ed!important}
  \`;
  document.head.appendChild(style);
 }`,
    'proposal customer package menu');
    result = replaceOnce(result,
    "(function vinoryxOpeningCover() {\n  'use strict';",
    "(function vinoryxOpeningCover() {\n  'use strict';\n  document.body.classList.add('vx-presentation-proposal');",
    'shared customer presentation proposal class');
    result = replaceOnce(result,
    "  function style() {\n    if (document.getElementById('vxOpeningCoverStyle')) return;",
    "  function style() {\n    if (document.getElementById('vxOpeningCoverStyle')) return;",
    'proposal presentation style guard');
    result = replaceOnce(result,
    "    // One static, same-origin photograph is shared by every slide and the menu.\n    // The native silver base remains a fallback if the asset is unavailable.",
    "    // Use a self-contained silver landscape; the original scenic asset is unavailable.",
    'customer scenic description');
    result = replaceOnce(result,
    "    surface.appendChild(element('image',{href:'/presentation/mountain-stage-r51025.webp',x:0,y:0,width:1600,height:900,preserveAspectRatio:'xMidYMid slice','data-vx-scenic-background':'mountain-stage'}));",
    `    const mountains=element('g',{'data-vx-scenic-background':'silver-mountains'});
    mountains.appendChild(element('path',{d:'M0 640L190 448L310 555L500 325L700 552L880 380L1080 576L1260 410L1600 650V900H0Z',fill:'#b9c5ce',opacity:.23}));
    mountains.appendChild(element('path',{d:'M0 700L220 555L400 670L600 482L790 672L1000 500L1190 676L1390 536L1600 685V900H0Z',fill:'#d5dde3',opacity:.36}));
    surface.appendChild(mountains);`,
    'customer scenic fallback');
    result = replaceOnce(result,
    "    gradient(defs,'vx-scene-footer-shade',[[0,'#08121c',0],[1,'#08121c',.66]]);",
    "    gradient(defs,'vx-scene-footer-shade',[[0,'#f8fafc',0],[1,'#bdc9d2',.36]]);",
    'customer satin footer');
    result = replaceOnce(result,
    "    gradient(defs,'vx-blue-edge',[[0,'#1785ff'],[.5,'#63d7ff'],[1,'#008dff']],{x1:0,y1:0,x2:1,y2:0});",
    "    gradient(defs,'vx-blue-edge',[[0,'#1785ff'],[.5,'#63d7ff'],[1,'#008dff']],{x1:0,y1:0,x2:1,y2:0});",
    'approved opening blue edge');
    result = replaceOnce(result,
    "#liveSlideFrame.vx-opening-cover > .vx-model-photo figcaption {position:absolute;left:0;bottom:30px;align-self:flex-start;font:400 clamp(9px,.8vw,13px)/1.25 Arial,Helvetica,sans-serif;color:#fff;background:#101b29b8;border:1px solid #ffffff24;border-radius:4px;padding:3px 6px;margin:0}",
    `#liveSlideFrame.vx-opening-cover > .vx-model-photo figcaption {position:absolute;left:0;bottom:30px;align-self:flex-start;font:400 clamp(9px,.8vw,13px)/1.25 Arial,Helvetica,sans-serif;color:#fff;background:#101b29b8;border:1px solid #ffffff24;border-radius:4px;padding:3px 6px;margin:0}
#liveSlideFrame.vx-opening-cover>#vxOemClean {left:50%!important;top:2.1%!important;width:13%!important;height:8.2%!important;display:flex;align-items:center;justify-content:center;padding:0!important;background:transparent!important;border:0!important}
#liveSlideFrame.vx-opening-cover>#vxOemClean>img {width:100%!important;height:58%!important;max-height:none!important;object-fit:contain;background:#fff!important;border:1px solid #d8dfe6!important;border-radius:12px!important;padding:5px 10px!important;box-sizing:border-box;box-shadow:0 1px 3px #1d365126!important}
#liveSlideFrame.vx-opening-cover>#vxOemClean>[data-vx-dealer-name] {top:calc(100% + 5px)!important;left:50%!important;width:230%!important;max-width:none!important;transform:translateX(-50%)!important;text-align:center;color:#526273!important;font:600 clamp(9px,.95vw,16px)/1.2 Arial,sans-serif!important}
#liveSlideFrame.vx-opening-cover [data-vx-cover-field="congratulations"] {font-style:italic!important;letter-spacing:-1px}
#liveSlideFrame.vx-opening-cover [data-vx-cover-field="vehicle"],#liveSlideFrame.vx-opening-cover [data-vx-cover-field="manager"] {font-weight:700!important}
#liveSlideFrame.vx-opening-cover [data-vx-cover-field="manager-title"] {color:#526273!important}
#liveSlideFrame.vx-opening-cover>.vx-model-photo:not(:has(img)) {display:none!important}
#v34Menu.v34-menu {
 background:#fff!important;color:#142b45!important
}
#v34Menu.v34-menu .v34-menu-head {
 background:#fff!important;color:#142b45!important;border-bottom:1px solid #dce4ed!important
}
#v34Menu.v34-menu .v34-menu-title,
#v34Menu.v34-menu #v34MenuVehicle {
 color:#142b45!important
}
#v34Menu.v34-menu .v38-package-grid {
 gap:12px!important
}
#v34Menu.v34-menu .v38-tier {
 background:#fff!important;border:1px solid #dfe6ed!important;border-radius:12px!important;
 box-shadow:0 2px 8px #1d36510a!important
}
#v34Menu.v34-menu .v38-tier:first-child {
 border:2px solid #49b9e8!important
}
#v34Menu.v34-menu .v43-tier-payment {
 background:#f8fafc!important;border:1px solid #dce5ed!important;border-radius:10px!important
}
#v34Menu.v34-menu .v43-payment-value {
 color:#142b45!important
}
#v34Menu.v34-menu .v34-menu-footer {
 background:#fff!important;border-top:1px solid #dce4ed!important
}
body.vx-presentation-proposal svg.vx-shared-header-art [data-vx-presentation-header] rect[width="1600"][height="129"] {
 fill:#fff!important
}`,
    'approved opening identity layout');
    result = replaceOnce(result,
    "    text(svg,'manager-title',960,337,'Your Virtual Finance & Insurance Manager',20,575,{fill:palette.muted,'font-weight':600});",
    "    text(svg,'manager-title',960,337,'Your Virtual Finance & Insurance Manager',20,575,{fill:palette.muted,'font-weight':600});",
    'approved opening manager title position');
    result = replaceOnce(result,
    "    text(svg,'manager',960,382,value.manager,40,575,{'font-weight':700});",
    "    text(svg,'manager',960,382,value.manager,40,575,{'font-weight':700});",
    'approved opening manager name position');
    result = replaceOnce(result,
    "    svg.appendChild(element('rect',{x:960,y:399,width:181,height:28,rx:14,fill:'url(#vx-carbon-base)',stroke:palette.blue,'stroke-width':1.5,'data-vx-cover-live-badge':''}));",
    "    svg.appendChild(element('rect',{x:960,y:399,width:181,height:28,rx:14,fill:'url(#vx-carbon-base)',stroke:palette.blue,'stroke-width':1.5,'data-vx-cover-live-badge':''}));",
    'approved opening live badge position');
    result = replaceOnce(result,
    "    svg.appendChild(element('circle',{cx:977,cy:413,r:4,fill:'#47ca89'}));",
    "    svg.appendChild(element('circle',{cx:977,cy:413,r:4,fill:'#47ca89'}));",
    'approved opening live badge status');
    result = replaceOnce(result,
    "    text(svg,'live',990,419,'Zoom presentation',16,140,{fill:'#fff','font-weight':600});",
    "    text(svg,'live',990,419,'Zoom presentation',16,140,{fill:'#fff','font-weight':600});",
    'approved opening live badge label');
    result = replaceOnce(result,
    "    svg.appendChild(element('rect',{x:75,y:299,width:208,height:4,fill:palette.red,'data-vx-cover-title-rule':''}));",
    "    svg.appendChild(element('rect',{x:75,y:299,width:208,height:4,fill:palette.red,'data-vx-cover-title-rule':''}));",
    'approved opening title rule position');
    result = replaceOnce(result,
    "  background:linear-gradient(180deg,#f8fafcf7,#f7f9fbf0 38%,#f4f7fae3 65%,#edf1f4cf),url('/presentation/mountain-stage-r51025.webp') center/cover no-repeat,#eff3f7!important;",
    "  background:linear-gradient(180deg,#fff,#f8fafb 55%,#e8eef2)!important;",
    'customer menu missing scenic asset');
    result = replaceOnce(result,
    "    if (!approved && !item) return;\n    const figure = document.createElement('figure');",
    `    if (!approved && !item) return;
    const figure = document.createElement('figure');`,
    'missing model photo fallback');
    result = replaceOnce(result,
    "  function show(frame, step, vehicle) {\n    const previous = frame.querySelector('.vx-model-photo');",
      `  function show(frame, step, vehicle) {
    const previous = frame.querySelector('.vx-model-photo');`,
    'model photo fallback renderer');
    result = replaceOnce(result,
    "      } else {\n        figure.remove();\n      }\n    };\n    img.src = approved || item.src;",
    "      } else { figure.remove(); }\n    };\n    img.src = approved || item.src;",
    'failed model photo fallback');
  }
  // Do not render a missing scenic asset in the private historical preview.
  // When the authorized original WebP is recovered and served, opt in to its native renderer.
  if (!scenicAssetAvailable && !presentationProposal) result = neutralizeMissingScenery(result);
  result = replaceOnce(result,
    '  if(saved&&saved!==selected){',
    "  if(saved&&saved!==selected&&(!/Darwin screenshot/i.test(String(selected.source||''))||v59QC.last?.sameDeal)){",
    'OneCare same-deal option carry');
  result = replaceOnce(result,
    '  if(draft)carry(draft,selected);',
    "  if(draft&&(!/Darwin screenshot/i.test(String(selected.source||''))||v59QC.last?.sameDeal))carry(draft,selected);",
    'OneCare same-deal draft carry');
  result = replaceOnce(result,
    "    if (kind === 'onecare') { configuredCare(p); return p; }",
    `    if (kind === 'onecare') {
      if (/darwin/i.test(String(p.source || '')) && !p.vxOneCarePlaceholder) return p;
      configuredCare(p); return p;
    }`,
    'Darwin OneCare price provenance');
  result = replaceOnce(result,
    "  const choice=initialize(selected);\n  selected.name='1Care';selected.category='other';",
    `  const sourceOffer=/Darwin screenshot/i.test(String(selected.source||''));
  const existingChoice=hasChoice(selected)&&selected.vxOneCareOffer.touched;
  const sourceChoice={version:1,tiers:selected.v59DarwinStatus==='accepted'?[...V38_TIERS]:[],touched:false};
  const choice=sourceOffer?(existingChoice?cloneChoice(selected):sourceChoice):initialize(selected);
  if(sourceOffer)selected.vxOneCareOffer=choice;
  else{selected.name='1Care';selected.category='other';}`,
    'OneCare source selection');
  const end = result.lastIndexOf('</body>');
  if (end < 0) throw new Error('Historical candidate: missing document body end.');
  return result.slice(0, end) + managerPolish + '\n' + result.slice(end);
}

module.exports = { prepareCandidate, neutralizeMissingScenery };
