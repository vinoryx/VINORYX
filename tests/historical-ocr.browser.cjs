'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

async function screenshot(page, { width = 1920, height = 1080, x = 0, y = 0, scale = 1, blur = 0, type = 'image/png' } = {}) {
  return page.evaluate(({ width, height, x, y, scale, blur, type }) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'black';
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (blur) ctx.filter = 'blur(' + blur + 'px)';
    ctx.font = '32px Arial';
    const entries = [
      ['Buyer: Fictional Customer', 80, 160], ['CoBuyer: Fictional Partner', 80, 220],
      ['Vehicle: 2023 Toyota Camry', 80, 280], ['VIN: 1HGCM82633A004352', 80, 340],
      ['Term 72', 750, 160], ['APR 5.75%', 750, 220],
      ['Base Payment $620.71', 750, 280], ['Total Payment $701.93', 750, 340],
      ['Products', 1160, 160], ['Sell Price', 1490, 160], ['Monthly', 1730, 160],
      ['GAP', 1160, 230], ['$927.61', 1490, 230], ['$31.03', 1730, 230],
      ['Tire & Wheel', 1160, 300], ['$1,500.00', 1490, 300], ['$50.18', 1730, 300],
      ['Product Total', 1160, 380], ['$2,427.61', 1490, 380],
    ];
    for (const [text, px, py] of entries) ctx.fillText(text, px, py);
    return canvas.toDataURL(type, 0.85).split(',')[1];
  }, { width, height, x, y, scale, blur, type });
}

async function dailyScreenshot(page, { width = 1920, height = 1152, x = 0, y = 0, scale = 1, type = 'image/png', dailyHeading = 'Daily', continuation = 0, quote = false, allRows = false, optionsOnly = false, sameOptions = false, withOptions = false } = {}) {
  return page.evaluate(({ width, height, x, y, scale, type, dailyHeading, continuation, quote, allRows, optionsOnly, sameOptions, withOptions }) => {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.fillStyle = 'black'; ctx.font = '32px Arial';
    const entries = sameOptions ? [
      ['Payment Options', 120, 150], ['Total Payment $999.99', 120, 220],
      ['Buyer: Fictional Customer', 120, 400], ['Vehicle: 2023 Toyota Camry', 120, 460],
      ['VIN: 1HGCM82633A004352', 120, 520],
    ] : optionsOnly ? [
      ['Payment Options', 120, 150], ['Total Payment $999.99', 120, 220],
      ['Vehicle: 2026 Ram 1500', 120, 400],
    ] : allRows ? [
      ['Products', 120, 150], ['Sell Price', 900, 150], [dailyHeading, 1180, 150],
      ...[
        ['Mopar Vehicle Protection', '$5,160.00', '$3.07'],
        ['ResistAll Combo', '$2,690.00', '$1.70'],
        ['JM&A Road Hazard Tire & Wheel', '$1,424.00', '$0.85'],
        ['GAP', '$1,500.00', '$0.89'],
        ['Mopar Scheduled Maintenance', '$2,370.00', '$1.41'],
        ['DentZone Paintless Dent Repair', '$1,269.00', '$0.75'],
        ['DOWC Keyfetch Auto+', '$751.00', '$0.45'],
      ].flatMap(([name, price, daily], i) => [[name, 120, 230 + i * 70],
        [price, 900, 230 + i * 70], [daily, 1180, 230 + i * 70]]),
      ['Product Total', 120, 790], ['$8,954.00', 900, 790],
    ] : [
      ['Products', 120, 150], ['Sell Price', 900, 150], [dailyHeading, 1180, 150],
      ...(continuation !== 2 && continuation !== 3 ? [
        ['Mopar Vehicle Protection', 120, 230], ['$5,160.00', 900, 230], ['$3.07', 1180, 230],
      ] : []),
      ...(continuation !== 2 ? [
        ['GAP', 120, 300], ...(continuation === 3 ? [['$1,500.00', 900, 300]] : []), ['$0.89', 1180, 300],
      ] : []),
      ...(continuation !== 1 ? [
        ['ResistAll Combo', 120, 370], ['$2,690.00', 900, 370], ['$1.70', 1180, 370],
      ] : []),
      ['Product Total', 120, 440], ['$8,954.00', 900, 440],
      ...(continuation ? [
        ['Buyer: Fictional Customer', 120, 650], ['Vehicle: 2023 Toyota Camry', 120, 710],
        ['VIN: 1HGCM82633A004352', 120, 770],
      ] : []),
      ...(quote ? [
        ['Vehicle: 2026 Ram 1500', 120, 650], ['Term 72', 900, 650],
        ['APR 8.99%', 900, 710], ['Cash Down $12,000.00', 900, 770],
        ['Base Payment $779.82', 120, 710], ['Total Payment $941.78', 120, 770],
      ] : []),
      ...(withOptions ? [['Payment Options', 120, 900], ['Total Payment $999.99', 120, 970]] : []),
    ];
    for (const [text, px, py] of entries) ctx.fillText(text, px, py);
    return canvas.toDataURL(type, 0.85).split(',')[1];
  }, { width, height, x, y, scale, type, dailyHeading, continuation, quote, allRows, optionsOnly, sameOptions, withOptions });
}

async function fictionalCashDashboardScreenshot(browser) {
  const fixture = await browser.newPage({ viewport: { width: 1720, height: 1392 }, deviceScaleFactor: 1 });
  try {
    await fixture.setContent(`<!doctype html><html><head><style>
      *{box-sizing:border-box}html,body{margin:0;width:1720px;height:1392px;background:#f2f4f7;color:#233649;font:18px Arial,sans-serif}
      .chrome{height:92px;background:#e8ebf0;border-bottom:1px solid #c9ced6;padding:8px 18px;color:#405064;font-size:13px}
      .tabs{height:30px;display:flex;gap:12px;align-items:center}.tab{padding:7px 22px;background:#fff;border:1px solid #cdd3db;border-radius:8px 8px 0 0}
      .address{height:34px;margin-top:8px;padding:8px 16px;background:#fff;border:1px solid #cbd2dc;border-radius:18px}
      .brand{height:64px;background:#173c60;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 30px}
      .brand b{font-size:23px;letter-spacing:.3px}.brand span{color:#d7e5f1}
      .layout{display:grid;grid-template-columns:224px 1fr;height:1236px}
      nav{background:#e8edf2;border-right:1px solid #d4dbe3;padding:28px 20px;color:#566b7e;font-size:16px}
      nav div{padding:13px 10px;border-bottom:1px solid #d7dfe7}nav .active{color:#173c60;font-weight:bold;background:#fff;border-radius:6px}
      main{padding:24px 28px 34px;overflow:hidden}
      .pagehead{display:flex;align-items:center;justify-content:space-between;margin-bottom:18px}
      h1{font-size:27px;margin:0;color:#173c60}h2{font-size:20px;margin:0 0 17px;color:#28465f}
      .dealid{font-weight:bold;color:#315d7c}
      .summary{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:18px}
      .panel{background:#fff;border:1px solid #d7dfe7;border-radius:7px;padding:19px 21px;box-shadow:0 1px 2px #20304010}
      .fields{display:grid;grid-template-columns:1fr;gap:11px}
      .field{display:flex;align-items:baseline;gap:11px}
      .field span{display:inline-block;min-width:145px;color:#6b7b89;font-size:15px}
      .field strong{font-size:20px;color:#1f3447;font-weight:700}
      .cash{display:grid;grid-template-columns:1fr;gap:11px}
      .cash .primary strong{font-size:24px;color:#13714b}
      .products{padding:0 0 18px}.products h2{padding:18px 21px 0}
      table{border-collapse:collapse;width:100%;font-size:17px}
      th{height:54px;background:#f0f3f6;color:#536879;font-size:16px;text-align:left;border-top:1px solid #dde4ea;border-bottom:1px solid #d4dde5}
      th:first-child,td:first-child{padding-left:22px;width:53%}
      th:nth-child(2),td:nth-child(2){width:20%;text-align:right;padding-right:24px}
      th:nth-child(3),td:nth-child(3){width:27%;padding-left:38px}
      td{height:67px;border-bottom:1px solid #e1e6eb;color:#30465a;font-size:20px;font-weight:600}
      .icons{display:flex;gap:19px;align-items:center}
      .dot{width:24px;height:24px;border:2px solid;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:14px;font-weight:bold}
      .green{color:#25814e;border-color:#25814e}.blue{color:#2c79b6;border-color:#2c79b6}.red{color:#bd4a4a;border-color:#bd4a4a}
      .selected.green{background:#25814e;color:white}.selected.blue{background:#2c79b6;color:white}.selected.red{background:#bd4a4a;color:white}
      .unrated{color:#7b8791;font-style:italic}.total td{height:61px;background:#f6f8fa;font-weight:bold;color:#263c50}
      .note{margin-top:14px;color:#657787;font-size:14px}
    </style></head><body>
      <div class="chrome"><div class="tabs"><div class="tab">Darwin F&amp;I Dashboard</div><div>New tab</div></div><div class="address">https://example.invalid/deal-dashboard</div></div>
      <header class="brand"><b>DEALER MANAGEMENT SYSTEM</b><span>Finance &amp; Insurance • TEST ENVIRONMENT</span></header>
      <div class="layout"><nav><div>Dashboard</div><div class="active">Deal Structure</div><div>Products</div><div>Reports</div><div>Settings</div></nav>
        <main>
          <div class="pagehead"><h1>CASH TRANSACTION</h1><div class="dealid">DEAL NUMBER: C-TEST-208&nbsp;&nbsp; STORE ID: TEST-STORE-07</div></div>
          <div class="summary">
            <section class="panel"><h2>Customer &amp; Vehicle</h2><div class="fields">
              <div class="field"><span>Buyer</span><strong>Fictional Customer</strong></div>
              <div class="field"><span>Co-Buyer</span><strong>Fictional Partner</strong></div>
              <div class="field"><span>Vehicle</span><strong>2003 Honda Accord</strong></div>
              <div class="field"><span>VIN</span><strong>1HGCM82633A004352</strong></div>
              <div class="field"><span>Stock</span><strong>UNIT-TEST-208</strong></div>
              <div class="field"><span>Mileage</span><strong>48,250</strong></div>
            </div></section>
            <section class="panel"><h2>Cash</h2><div class="cash">
              <div class="field primary"><span>Cash Amount</span><strong>$28,450.00</strong></div>
              <div class="field"><span>Vehicle Selling Price</span><strong>$27,500.00</strong></div>
              <div class="field"><span>Cash Due</span><strong>$28,450.00</strong></div>
            </div></section>
          </div>
          <section class="panel products"><h2>Products &amp; Protection</h2><table>
            <thead><tr><th>Products</th><th>Sell Price</th><th>Status</th></tr></thead>
            <tbody>
              <tr><td>1Care Maintenance</td><td>$1,299.00</td><td><div class="icons"><i class="dot red"></i><i class="dot blue"></i><i class="dot green"></i></div></td></tr>
              <tr><td>ResistAll Combo</td><td>$899.00</td><td><div class="icons"><i class="dot red"></i><i class="dot blue"></i><i class="dot green selected">✓</i></div></td></tr>
              <tr><td>Dent &amp; Ding</td><td>$0.00</td><td><div class="icons"><i class="dot red"></i><i class="dot blue"></i><i class="dot green"></i></div></td></tr>
              <tr><td>Tire &amp; Wheel</td><td>$450.00</td><td><div class="icons"><i class="dot red"></i><i class="dot blue selected">?</i><i class="dot green"></i></div></td></tr>
              <tr><td>GAP</td><td class="unrated">Unrated</td><td><div class="icons"><i class="dot red"></i><i class="dot blue"></i><i class="dot green"></i></div></td></tr>
              <tr class="total"><td>PRODUCT TOTAL</td><td>$899.00</td><td></td></tr>
            </tbody></table><div class="note">Product pricing shown is synthetic test data. No finance term or APR applies to this cash transaction.</div></section>
        </main>
      </div>
    </body></html>`);
    return await fixture.screenshot({ type: 'png', fullPage: true });
  } finally {
    await fixture.close();
  }
}

test('Issue #17 fictional 1720x1392 Cash dashboard through the Manager paste control', { timeout: 180000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    let manager;
    for (let attempt = 0; attempt < 50 && !manager; attempt++) {
      for (const frame of page.frames()) {
        if (await frame.locator('#vxPasteScreenshot').count()) manager = frame;
      }
      if (!manager) await page.waitForTimeout(100);
    }
    assert.ok(manager, 'Manager screenshot paste control did not render');

    const generatedFixture = await fictionalCashDashboardScreenshot(browser);
    const screenshotBytes = process.env.VINORYX_CASH_FIXTURE_PATH &&
      fs.existsSync(process.env.VINORYX_CASH_FIXTURE_PATH)
      ? fs.readFileSync(process.env.VINORYX_CASH_FIXTURE_PATH) : generatedFixture;
    if (process.env.VINORYX_CASH_FIXTURE_PATH && !fs.existsSync(process.env.VINORYX_CASH_FIXTURE_PATH)) {
      fs.mkdirSync(path.dirname(process.env.VINORYX_CASH_FIXTURE_PATH), { recursive: true });
      fs.writeFileSync(process.env.VINORYX_CASH_FIXTURE_PATH, screenshotBytes, { mode: 0o600 });
    }
    if (process.env.VINORYX_SCREENSHOT_DIR) fs.mkdirSync(process.env.VINORYX_SCREENSHOT_DIR, { recursive: true, mode: 0o700 });
    await page.evaluate(() => {
      const trace = window.__issue17Trace = { stages: [], boxes: {}, statuses: [], tables: [], assignments: [], priceRows: [], priceStages: [] };
      const record = (stage, start, detail = {}) => {
        if (trace.stages.length < 40) trace.stages.push({ stage, ms: Math.round(performance.now() - start), ...detail });
      };
      const capturePrices = (stage, products = v34Deal.products) => {
        if (trace.priceStages.length >= 30) return;
        const row = (products || []).find(product => product.source === 'Darwin screenshot');
        trace.priceStages.push({
          stage,
          firstPrice: row?.price ?? null,
          productCount: (products || []).length,
          packages: (v38Packages[v38TierActive] || []).map(id => v38Find(id)?.category || 'missing'),
        });
      };
      const box = (lines, pattern) => {
        const row = lines.find(line => pattern.test(line.text));
        if (!row) return null;
        const words = row.words.filter(word => pattern.test(word.text));
        return words.length
          ? [Math.min(...words.map(word => word.x0)), Math.min(...words.map(word => word.y0)),
            Math.max(...words.map(word => word.x1)), Math.max(...words.map(word => word.y1))]
          : [row.x0, row.y, row.x1, row.y];
      };
      const priorImage = v20ImageForOCR;
      v20ImageForOCR = async function (...args) {
        const start = performance.now(), canvas = await priorImage.apply(this, args);
        record('image-decode', start, { width: canvas.vxSourceSize?.width || canvas.width,
          height: canvas.vxSourceSize?.height || canvas.height });
        return canvas;
      };
      const priorWorker = v20GetWorker;
      v20GetWorker = async function (...args) {
        const worker = await priorWorker.apply(this, args);
        if (!worker.__issue17TraceWrapped) {
          const recognize = worker.recognize.bind(worker);
          worker.recognize = async function (...recognizeArgs) {
            const start = performance.now(), result = await recognize(...recognizeArgs);
            record('ocr-pass', start, { blocks: Array.isArray(result.data?.blocks) ? result.data.blocks.length : 0 });
            return result;
          };
          Object.defineProperty(worker, '__issue17TraceWrapped', { value: true });
        }
        return worker;
      };
      const priorSections = v58ReadSections;
      v58ReadSections = function (lines, ...args) {
        const start = performance.now(), sections = priorSections.call(this, lines, ...args);
        trace.boxes = {
          dealNumber: box(lines, /\bDEAL\s+(?:NUMBER|NUM|NO|ID)\b/i),
          cashHeading: box(lines, /^\s*CASH(?:\s+(?:TRANSACTION|PURCHASE|DEAL))?\s*$/i),
          cashTransactionHeadingSeen: lines.some(line => /\bCASH\s+TRANSACTION\b/i.test(line.text)),
          isolatedCashHeadingSeen: lines.some(line => /^\s*CASH\s*$/i.test(line.text)),
          dealNumberLabelSeen: lines.some(line => /\bDEAL\s+(?:NUMBER|NUM|NO|ID)\b/i.test(line.text)),
          transactionType: box(lines, /\bTRANSACTION\s+TYPE\b/i),
          cashAmount: box(lines, /\bCASH\s+AMOUNT\b/i),
          sellingPrice: box(lines, /\bSELLING\s+PRICE\b/i),
          productTotal: box(lines, /\bPRODUCT\s+TOTAL\b/i),
          dealNumberValueSeen: lines.some(line => /\bC-TEST-208\b/i.test(line.text)),
          browserDashboardSeen: lines.some(line => /\bDASHBOARD\b/i.test(line.text)),
        };
        record('panel-detection', start, { lineCount: lines.length });
        return sections;
      };
      const priorTable = v59FindTable;
      v59FindTable = function (...args) {
        const start = performance.now(), table = priorTable.apply(this, args);
        if (trace.tables.length < 8) trace.tables.push(table ? {
          headerY: table.headerY, firstY: table.firstY, bottomY: table.bottomY,
          nameLeft: table.tableStart, nameRight: table.nameRight,
          priceLeft: table.priceLeft, priceRight: table.priceRight,
          status: table.cells?.status || null,
        } : null);
        record('table-detection', start, { found: !!table });
        return table;
      };
      const priorExtract = v58ExtractDeal;
      v58ExtractDeal = function (...args) {
        const start = performance.now(), result = priorExtract.apply(this, args), facts = result.facts || {};
        record('deal-extraction', start, { customer: !!facts.customer, vehicle: !!(facts.year && facts.make && facts.model),
          dealNumber: !!facts.darwinDealNumber, cashAmount: facts.cashAmount != null,
          sellingPrice: facts.sellingPrice != null, productTotal: facts.productTotal != null,
          declaredType: !!facts.declaredDealType });
        return result;
      };
      const priorStatus = v59ReadStatus;
      v59ReadStatus = function (...args) {
        const result = priorStatus.apply(this, args), row = args[1];
        if (trace.statuses.length < 20) trace.statuses.push({
          box: [row.x0, row.y, row.x1, row.y], decision: result.decision,
          status: result.darwinStatus, source: result.source,
        });
        return result;
      };
      const priorProducts = v59ReadProducts;
      v59ReadProducts = function (...args) {
        const start = performance.now(), result = priorProducts.apply(this, args);
        const [canvas, lines, table] = args;
        if (table && trace.priceRows.length < 10) trace.priceRows.push(...result.products.map(product => {
          const row = lines.find(item => item.y === product.v59SourceY);
          const words = (row?.words || []).filter(word =>
            word.x1 >= table.priceLeft - 180 && word.x0 <= table.priceRight)
            .map(word => [Math.round(word.x0), Math.round(word.x1), Math.round(word.confidence || 0)]);
          return {
            category: product.category,
            price: product.price ?? null,
            priceBounds: [Math.round(table.priceLeft), Math.round(table.priceRight)],
            nearbyWordBoxes: words,
            wideTokens: row ? v59MoneyTokens(row.words.filter(word =>
              word.x0 >= table.priceLeft - 180 && word.x1 <= table.priceRight)) : [],
          };
        }));
        record('row-extraction', start, {
          count: result.products.length,
          priced: result.products.filter(product => product.price != null).length,
          zero: result.products.filter(product => product.price === 0).length,
          included: result.products.filter(product => product.v38OriginalDecision === 'included').length,
          review: result.products.filter(product => product.v59NeedsReview).length,
        });
        return result;
      };
      const priorValidate = v59ValidateSnapshot;
      v59ValidateSnapshot = function (...args) {
        const start = performance.now(), result = priorValidate.apply(this, args);
        record('review-validation', start, { dealType: result.type, warningCount: args[2].length });
        return result;
      };
      const priorCommit = VXDealSession.committed;
      VXDealSession.committed = function (...args) {
        const start = performance.now(), result = priorCommit.apply(this, args);
        record('commit', start);
        capturePrices('commit');
        return result;
      };
      const priorMerge = VXDealSession.merge;
      const priorMatchOffers = vxMatchImportedOffers;
      vxMatchImportedOffers = function (previous, incoming) {
        trace.matchRows = [previous, incoming].map(rows => rows.map(row => ({
          name: row.v59NameRaw || row.v52OriginalOCRName || row.name,
          source: row.source, price: row.price, captured: row.vxCapturedSellPrice,
          imported: row.v52ImportedPrice, coverage: row.v59CapturedCoverage,
          sourceKey: !!row.v59SourceKey,
        })));
        return priorMatchOffers.apply(this, arguments);
      };
      VXDealSession.merge = function (...args) {
        capturePrices('merge-input', args[3]);
        const result = priorMerge.apply(this, args);
        capturePrices('merge-output', args[3]);
        return result;
      };
      const priorRestore = v59Restore;
      v59Restore = function (...args) {
        const result = priorRestore.apply(this, args);
        capturePrices('restore');
        return result;
      };
      const priorMenu = v38RenderMenu;
      v38RenderMenu = function (...args) {
        const start = performance.now(), result = priorMenu.apply(this, args);
        record('menu-sync', start, {
          dealType: state.form.dealtype,
          firstPrice: v34Deal.products.find(product => product.source === 'Darwin screenshot')?.price ?? null,
          packages: (v38Packages[v38TierActive] || []).map(id => v38Find(id)?.category || 'missing'),
          stack: String(new Error().stack || '').split('\n').slice(1, 4)
            .map(line => line.trim().replace(/https?:\/\/[^/]+/g, 'page')),
        });
        return result;
      };
      const form = state.form, descriptor = Object.getOwnPropertyDescriptor(form, 'dealtype');
      if (!descriptor || descriptor.configurable) {
        let current = form.dealtype;
        Object.defineProperty(form, 'dealtype', {
          configurable: true, enumerable: true,
          get: () => current,
          set: value => {
            if (trace.assignments.length < 20) trace.assignments.push({
              value,
              stack: String(new Error().stack || '').split('\n').slice(1, 4)
                .map(line => line.trim().replace(/https?:\/\/[^/]+/g, 'page')),
            });
            current = value;
          },
        });
      }
    });
    await manager.evaluate(data => {
      const bytes = Uint8Array.from(atob(data), character => character.charCodeAt(0));
      const blob = new Blob([bytes], { type: 'image/png' });
      const item = { types: ['image/png'], getType: async () => blob };
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true, value: { read: async () => [item] },
      });
    }, screenshotBytes.toString('base64'));
    await manager.locator('#vxPasteScreenshot').click();
    await page.waitForFunction(() =>
      v59QC.last?.image?.sourceWidth === 1720 && v59QC.last?.vxCashImportReady &&
      !v20Busy && !v59QC.importBusy,
    null, { timeout: 150000 });
    const result = await page.evaluate(() => {
      const facts = v34Deal.facts || {};
      const rowFacts = v34Deal.products.filter(product => product.source === 'Darwin screenshot')
        .map(product => ({
        name: product.name,
          category: product.category,
          price: product.price ?? null,
          decision: product.decision,
          status: product.v59DarwinStatus || '',
          y: product.v59SourceY ?? null,
          needsReview: !!product.v59NeedsReview,
        }));
      const packages = Object.fromEntries(V38_TIERS.map(tier => [tier,
        (v38Packages[tier] || []).map(id => {
          const product = v38Find(id);
          return product ? { category: product.category, decision: product.v38OriginalDecision } : null;
        }).filter(Boolean)]));
      return {
        source: v34Deal.source,
        dealType: { manager: state.form.dealtype, detected: v46DetermineDealType(facts).type },
        facts: {
          dealNumber: facts.darwinDealNumber || '',
          customerPresent: !!facts.customer,
          vehicle: [facts.year, facts.make, facts.model].filter(Boolean).join(' '),
          vinPresent: !!facts.vin,
          cashAmount: facts.cashAmount ?? null,
          cashEvidence: facts.vxDealTypeEvidence || '',
          sellingPrice: facts.sellingPrice ?? null,
          productTotal: facts.productTotal ?? null,
          financeTermsPresent: ['term', 'apr', 'amountFinanced', 'payment'].some(key => facts[key] != null),
          noEvidenceDealType: v46DetermineDealType({}).type,
        },
        rows: rowFacts,
        packages,
        menu: {
          mode: document.getElementById('v34PayMode')?.textContent || '',
          amount: document.getElementById('v34HeroPrice')?.textContent || '',
          details: document.getElementById('v34PricingNote')?.textContent || '',
          text: document.getElementById('v34Menu')?.innerText || '',
        },
        stages: {
          image: v59QC.last?.image || null,
          table: v59QC.last?.productTableNative || null,
          rowCount: v59QC.last?.productCount ?? 0,
          sameDeal: v59QC.last?.sameDeal ?? null,
          warnings: v34Deal.warnings.length,
          committed: !!v34Deal.source,
        },
        trace: window.__issue17Trace || null,
      };
    });
    result.managerContext = await manager.evaluate(() => ({
      available: typeof state === 'object' && typeof v34Deal === 'object',
      dealType: typeof state === 'object' ? state.form?.dealtype || '' : '',
      sameDeal: typeof v59QC === 'object' ? v59QC.last?.sameDeal ?? null : null,
    }));
    result.managerFields = await manager.evaluate(() => {
      const value = id => document.getElementById(id)?.value ?? '';
      return {
        dealNumber: value('v49DealNumber'),
        cashAmount: document.querySelector('#vxHistoricalCashAmount input')?.value ?? '',
        cashOtd: value('vxCashOtd'),
        context: document.getElementById('vxManagerContext')?.textContent || '',
        products: Array.from(document.querySelectorAll('#v38ManagerProducts .p-row'), row => ({
          name: row.querySelector('[data-v38-edit="name"]')?.value || '',
          price: row.querySelector('[data-v38-edit="price"]')?.value ?? '',
        })),
      };
    });
    console.log('Issue #17 fictional Cash import diagnostic (no OCR text or customer values): ' +
      JSON.stringify({ ...result, menu: { ...result.menu, text: undefined } }));
    assert.equal(result.facts.dealNumber, 'C-TEST-208');
    assert.equal(result.facts.cashAmount, 28450);
    assert.equal(result.facts.cashEvidence, 'CASH');
    assert.equal(result.facts.sellingPrice, 27500);
    assert.equal(result.facts.productTotal, 899);
    assert.equal(result.managerFields.dealNumber, 'C-TEST-208');
    assert.equal(result.managerFields.cashAmount, '28450');
    assert.equal(result.managerFields.cashOtd, '');
    assert.match(result.managerFields.context, /Fictional Customer.*2003 Honda Accord/);
    for (const [name, price] of [[/1care maintenance/i, '1299'], [/resistall combo/i, '899'],
      [/dent.*ding/i, '0'], [/tire.*wheel/i, '450']]) {
      assert.equal(result.managerFields.products.find(product => name.test(product.name))?.price, price);
    }
    assert.equal(result.dealType.manager, 'CASH');
    assert.equal(result.dealType.detected, 'CASH');
    assert.equal(result.facts.noEvidenceDealType, 'UNKNOWN');
    assert.equal(result.trace.boxes.transactionType, null);
    assert.ok(result.trace.boxes.cashTransactionHeadingSeen || result.trace.boxes.isolatedCashHeadingSeen);
    assert.ok(result.rows.some(row => row.category === 'combo' && row.price === 899 && row.status === 'accepted'));
    assert.ok(result.rows.some(row => /1care maintenance/i.test(row.name) && row.price === 1299));
    assert.ok(result.rows.some(row => row.price === 0));
    assert.ok(result.rows.some(row => row.price === 450));
    assert.ok(result.rows.some(row => row.category === 'gap' && row.needsReview));
    for (const tier of ['premium', 'preferred', 'value']) {
      assert.deepEqual(result.packages[tier].map(product => product.category), ['combo']);
    }
    assert.match(result.menu.mode, /cash protection/i);
    assert.doesNotMatch(result.menu.amount, /\/mo/);
    assert.equal(result.menu.amount, '$899.00');
    assert.doesNotMatch(result.menu.text, /1Care/i);
    assert.match(result.menu.text, /cash protection amount/i);
    assert.match(result.menu.text, /\$899\.00/);
    assert.doesNotMatch(result.menu.text, /estimated vehicle OTD/i);
    const customer = context.pages().find(item => item !== page);
    assert.ok(customer, 'Import did not open the customer presentation window');
    await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
    await customer.waitForFunction(() => document.body?.textContent.includes('Fictional Customer'));
    await manager.locator('#v38ShowMenu').click();
    await customer.waitForFunction(() => document.querySelector('#v34Menu:not([hidden])'));
    for (const tier of ['premium', 'preferred', 'value']) {
      const card = customer.locator(`#v34Menu .v38-tier[data-v38-target="${tier}"]`);
      assert.match(await card.innerText(), /ResistAll Combo/);
      assert.match(await card.locator('.v43-payment-label').innerText(), /cash protection amount/i);
      assert.equal(await card.locator('.v43-payment-value').innerText(), '$899.00');
      assert.doesNotMatch(await card.innerText(), /1Care|\/mo|estimated vehicle OTD/i);
    }
    if (process.env.VINORYX_SCREENSHOT_DIR) {
      await manager.locator('body').screenshot({ path: path.join(process.env.VINORYX_SCREENSHOT_DIR, 'manager-after.png') });
      await customer.locator('#v34Menu').screenshot({ path: path.join(process.env.VINORYX_SCREENSHOT_DIR, 'menu-after.png') });
    }
    const unknownPrice = await page.evaluate(() => {
      const product = v38Find(v38Packages.premium[0]);
      const capturedPrice = product.price;
      product.price = '';
      const unknown = v38Pricing('premium').value;
      product.price = 0;
      const zero = v38Pricing('premium').value;
      product.price = capturedPrice;
      return { unknown, zero };
    });
    assert.deepEqual(unknownPrice, { unknown: 'Price to verify', zero: '$0.00' });
    await manager.locator('#vxHistoricalCashAmount input').evaluate(input => {
      for (let parent = input.parentElement; parent; parent = parent.parentElement) {
        if (parent.tagName === 'DETAILS') parent.open = true;
      }
    });
    await manager.locator('#vxHistoricalCashAmount input').fill('28300');
    await manager.locator('#vxHistoricalCashAmount input').dispatchEvent('change');
    const changedScreenshot = await page.evaluate(async data => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(260, 905, 1430, 60);
      return canvas.toDataURL('image/png').split(',')[1];
    }, screenshotBytes.toString('base64'));
    await manager.evaluate(data => {
      const bytes = Uint8Array.from(atob(data), character => character.charCodeAt(0));
      const blob = new Blob([bytes], { type: 'image/png' });
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true, value: { read: async () => [{ types: ['image/png'], getType: async () => blob }] },
      });
    }, changedScreenshot);
    const previousImport = await page.evaluate(() => v59QC.last.at);
    await manager.locator('#vxPasteScreenshot').click();
    try {
      await page.waitForFunction(previous =>
        v59QC.last?.at > previous && v59QC.last?.vxCashImportReady && !v20Busy && !v59QC.importBusy,
      previousImport, { timeout: 30000 });
    } catch (error) {
      const state = await page.evaluate(() => ({
        sameDeal: v59QC.last?.sameDeal, importBusy: v59QC.importBusy, busy: v20Busy,
        status: v38Manager?.document?.getElementById('vxDealSessionStatus')?.textContent,
        decision: v38Manager?.document?.getElementById('vxImportDecision')?.textContent,
        rows: window.__issue17Trace?.matchRows,
      }));
      throw new Error('Second Cash import did not complete: ' + JSON.stringify(state), { cause: error });
    }
    assert.equal(await page.evaluate(() => v59QC.last.sameDeal), true);
    assert.equal(await manager.locator('#vxHistoricalCashAmount input').inputValue(), '28300');
    assert.equal(await page.evaluate(() => v34Deal.facts.cashAmount), 28300);
    assert.ok(await page.evaluate(() => v34Deal.products.some(p => p.source === 'Darwin screenshot' && p.category === 'gap' && p.price === null)));
    assert.equal(await page.locator('#v34Menu .v38-tier[data-v38-target="premium"] .v43-payment-value').textContent(), '$899.00');
    await context.close();
  } finally {
    await browser.close();
  }
});

test('active finance panel and product sell prices survive a separate options panel', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 1920; canvas.height = 1536;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#000'; ctx.font = '26px Arial';
      const entries = [
        ['Customer', 80, 200], ['Buyer', 80, 260], ['Fictional Customer', 260, 260],
        ['Vehicle', 460, 200], ['2024 Toyota Camry', 640, 260],
        ['Finance', 460, 610], ['Term', 460, 680], ['72', 650, 680],
        ['Rate', 460, 740], ['5.75%', 650, 740],
        ['Amount Financed', 460, 800], ['$30,000.00', 650, 800],
        ['Payment (base)', 460, 920], ['$620.71', 650, 920],
        ['Payment', 460, 980], ['$701.93', 650, 980],
        ['Products', 850, 200], ['Name', 900, 260], ['Sell Price', 1290, 260], ['Monthly', 1600, 260],
        ['GAP', 900, 330], ['$927.61', 1290, 330], ['$31.03', 1600, 330],
        ['Tire & Wheel', 900, 400], ['$1,500.00', 1290, 400], ['$50.18', 1600, 400],
        ['Product Total', 900, 470], ['$2,427.61', 1290, 470],
        ['Payment Options', 1080, 900], ['Options', 850, 1050],
        ['Term', 900, 1120], ['72', 1100, 1120],
        ['Payment', 900, 1190], ['$999.99', 1100, 1190],
      ];
      for (const [text, x, y] of entries) {
        ctx.fillStyle = text.startsWith('$') ? '#2b83bd' : '#111';
        ctx.fillText(text, x, y);
      }
      return canvas.toDataURL('image/png').split(',')[1];
    });
    const result = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      await v34SmartImport(new File([bytes], 'fictional-dashboard.png', { type: 'image/png' }));
      return {
        base: v34Deal.facts.basePayment ?? null,
        payment: v34Deal.facts.payment ?? null,
        products: v34Deal.products.filter(product => product.source === 'Darwin screenshot')
          .map(product => [product.name, product.price]),
      };
    }, data);
    assert.equal(result.base, 620.71);
    assert.equal(result.payment, 701.93);
    assert.ok(result.products.some(([name, price]) => /gap/i.test(name) && price === 927.61));
    assert.ok(result.products.some(([name, price]) => /tire/i.test(name) && price === 1500));
    await context.close();
  } finally {
    await browser.close();
  }
});

test('compact dashboard reads active quote and selling prices around status icons', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 950; canvas.height = 768;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#111'; ctx.font = '10px Arial';
      const entries = [
        ['Customer', 45, 145], ['Buyer', 45, 165], ['Fictional Customer', 130, 165],
        ['Vehicle', 235, 145], ['2024 Toyota Camry', 325, 165],
        ['Finance', 235, 335], ['Term', 235, 360], ['72', 325, 360],
        ['Rate', 235, 380], ['5.75%', 325, 380],
        ['Amount Financed', 235, 420], ['$30,000.00', 325, 420],
        ['Payment (base)', 235, 485], ['$620.71', 325, 485],
        ['Payment', 235, 510], ['$701.93', 325, 510],
        ['Products', 420, 144], ['Name', 450, 166], ['Sell Price', 615, 166], ['Monthly', 744, 166],
        ['GAP', 450, 186], ['$927.61', 615, 186], ['$31.03', 744, 186],
        ['Tire & Wheel', 450, 206], ['$1,500.00', 615, 206], ['$50.18', 744, 206],
        ['Key & Remote', 450, 226], ['$800.00', 615, 226], ['$20.00', 744, 226],
        ['Product Total', 450, 250], ['$2,427.61', 615, 250],
        ['Payment Options', 500, 445], ['Options', 420, 580],
        ['Payment', 430, 630], ['$999.99', 560, 630],
      ];
      for (const [text, x, y] of entries) {
        ctx.fillStyle = text.startsWith('$') ? '#2b83bd' : '#111';
        ctx.fillText(text, x, y);
      }
      for (const y of [182, 202, 222]) {
        for (const [x, color, label] of [[675, '#c33', '-'], [700, '#1680c0', '?'], [725, '#39864b', '+']]) {
          ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.fillText(label, x - 2, y + 3);
        }
      }
      return canvas.toDataURL('image/png').split(',')[1];
    });
    const result = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      await v34SmartImport(new File([bytes], 'fictional-compact-dashboard.png', { type: 'image/png' }));
      return {
        base: v34Deal.facts.basePayment ?? null,
        payment: v34Deal.facts.payment ?? null,
        products: v34Deal.products.filter(product => product.source === 'Darwin screenshot')
          .map(product => [product.name, product.price]),
      };
    }, data);
    assert.equal(result.base, 620.71);
    assert.equal(result.payment, 701.93);
    assert.ok(result.products.some(([name, price]) => /gap/i.test(name) && price === 927.61));
    assert.ok(result.products.some(([name, price]) => /tire/i.test(name) && price === 1500));
    await context.close();
  } finally {
    await browser.close();
  }
});

test('unclear sell-price punctuation stays unpriced without losing zero prices', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const result = await page.evaluate(() => {
      const word = (text, x0, y) => ({
        text, x0, x1: x0 + text.length * 8, x: x0 + text.length * 4,
        y0: y - 5, y1: y + 5, y, confidence: 90,
      });
      const rows = [
        ['GAP', '$927.61', 30], ['Tire & Wheel', '$150000', 60], ['Maintenance', '$0', 90],
      ].map(([name, price, y]) => ({ y, words: [word(name, 10, y), word(price, 150, y)] }));
      const table = { tableStart: 0, nameHeadingLeft: 10, nameRight: 120, actionLeft: null,
        priceLeft: 140, priceRight: 230, firstY: 20, bottomY: 110,
        monthLeft: null, monthRight: 300, monthlyHeadingLeft: null, total: null };
      const integerRows = [
        ['GAP', '$92761', 30], ['Tire & Wheel', '$150000', 60], ['Maintenance', '$0', 90],
      ].map(([name, price, y]) => ({ y, words: [word(name, 10, y), word(price, 150, y)] }));
      return {
        mixed: v59ReadProducts(null, rows, table),
        integers: v59ReadProducts(null, integerRows, table),
      };
    });
    const tire = result.mixed.products.find(product => /tire/i.test(product.name));
    const free = result.mixed.products.find(product => /maintenance/i.test(product.name));
    assert.equal(tire.price, null);
    assert.equal(tire.vxUncertainSellPriceText, '$150000');
    assert.equal(tire.v59PriceUncertain, true);
    assert.equal(free.price, 0);
    assert.ok(result.mixed.warnings.some(warning => /punctuation unclear/i.test(warning)));
    const uncertain = result.integers.products.filter(item => /gap|tire/i.test(item.name));
    assert.equal(uncertain.length, 2);
    for (const product of uncertain) {
      assert.equal(product.price, null);
      assert.equal(product.v59PriceUncertain, true);
    }
    assert.equal(result.integers.products.find(product => /maintenance/i.test(product.name)).price, 0);
  } finally {
    await browser.close();
  }
});

test('a dollar amount entirely outside the Sell Price column is not an offer price', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const result = await page.evaluate(() => {
      const word = (text, x0, y) => ({
        text, x0, x1: x0 + text.length * 8, x: x0 + text.length * 4,
        y0: y - 5, y1: y + 5, y, confidence: 90,
      });
      const lines = [
        { y: 60, words: [word('Products', 10, 60), word('Sell', 180, 60), word('Price', 216, 60)] },
        { y: 120, words: [word('GAP', 10, 120), word('$149.00', 100, 120)] },
      ];
      const table = { headerY: 60, tableStart: 0, nameHeadingLeft: 10, nameRight: 195,
        actionLeft: null, priceLeft: 200, priceRight: 300, firstY: 100, bottomY: 150,
        monthLeft: null, monthRight: 350, monthlyHeadingLeft: null, total: null };
      return v59ReadProducts(null, lines, table).products.find(product => /gap/i.test(product.name))?.price;
    });
    assert.equal(result, null);
  } finally {
    await browser.close();
  }
});

test('conflicting finance-panel reads remain held for review', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const result = await page.evaluate(() => {
      const read = payment => ({
        vxFinanceActivePanel: { basePayment: 620.71, payment },
        vxFinanceEvidence: {
          basePayment: [{ value: 620.71, origin: 'captured' }],
          payment: [{ value: payment, origin: 'captured' }],
        },
      });
      const agreeing = read(701.93);
      vxCombineFinanceReads(agreeing, read(701.93));
      const conflicting = read(701.93);
      vxCombineFinanceReads(conflicting, read(999.99));
      const unidentified = read(701.93);
      vxCombineFinanceReads(unidentified, { vxFinanceEvidence: {} });
      return { agreeing, conflicting, unidentified };
    });
    assert.equal(result.agreeing.basePayment, 620.71);
    assert.equal(result.agreeing.payment, 701.93);
    for (const facts of [result.conflicting, result.unidentified]) {
      assert.equal(facts.basePayment, undefined);
      assert.equal(facts.payment, undefined);
      assert.equal(facts.vxPaymentOptionsNeedReview, true);
    }
  } finally {
    await browser.close();
  }
});

test('Daily values are not accepted as selling prices when a sell cell is unreadable', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await dailyScreenshot(page);
    const result = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      await v34SmartImport(new File([bytes], 'fictional-daily.png', { type: 'image/png' }));
      return { products: v34Deal.products.map(p => ({ name: p.name, price: p.price, review: p.v59PriceUncertain })),
        total: v34Deal.facts.productTotal };
    }, data);
    console.log('Daily-column fictional OCR:', JSON.stringify(result));
    const gap = result.products.find(product => /gap/i.test(product.name));
    assert.ok(gap);
    assert.equal(gap.price, null);
    assert.equal(gap.review, true);
    assert.equal(result.products.find(product => /mopar/i.test(product.name))?.price, 5160);
    assert.equal(result.products.find(product => /resist/i.test(product.name))?.price, 2690);
    assert.equal(result.total, 8954);
  } finally {
    await browser.close();
  }
});

test('price rereads use the original bitmap and release it after import', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await dailyScreenshot(page);
    const result = await page.evaluate(async data => {
      const create = window.createImageBitmap, draw = CanvasRenderingContext2D.prototype.drawImage;
      const images = [], nativeCrops = [];
      window.createImageBitmap = async function (...args) {
        const bitmap = await create.apply(this, args);
        images.push(bitmap);
        return bitmap;
      };
      CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
        if (source instanceof ImageBitmap && args.length === 8) nativeCrops.push([source.width, source.height]);
        return draw.call(this, source, ...args);
      };
      try {
        const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
        await v34SmartImport(new File([bytes], 'fictional.png', { type: 'image/png' }));
        return { nativeCrops, remaining: images.map(image => [image.width, image.height]) };
      } finally {
        window.createImageBitmap = create;
        CanvasRenderingContext2D.prototype.drawImage = draw;
      }
    }, data);
    console.log('Fictional native price reread:', JSON.stringify(result));
    assert.ok(result.nativeCrops.some(([width, height]) => width === 1920 && height === 1152));
    assert.ok(result.remaining.length >= 2 && result.remaining.every(([width, height]) => width === 0 && height === 0));
  } finally {
    await browser.close();
  }
});

test('OCR reports detected product coordinates in original screenshot pixels', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await dailyScreenshot(page, { width: 3440, height: 1440, x: 800, y: 100 });
    const result = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      await v34SmartImport(new File([bytes], 'fictional.png', { type: 'image/png' }));
      return { image: v59QC.last?.image, table: v59QC.last?.productTableNative };
    }, data);
    console.log('Fictional native coordinates:', JSON.stringify(result));
    assert.equal(result.image?.sourceWidth, 3440);
    assert.equal(result.image?.sourceHeight, 1440);
    assert.equal(result.image?.format, 'image/png');
    assert.ok(result.table?.nameLeft > 850 && result.table.nameLeft < 950);
    assert.ok(result.table?.headerY > 200 && result.table.headerY < 270);
    assert.ok(result.table?.priceRight > 1700 && result.table.priceRight < 1980);
  } finally {
    await browser.close();
  }
});

test('OCR identifies screenshot format from image bytes', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await dailyScreenshot(page);
    const image = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      await v34SmartImport(new File([bytes], 'fictional.jpg', { type: 'image/jpeg' }));
      return v59QC.last?.image;
    }, data);
    assert.equal(image.format, 'image/png');
    assert.equal(image.declaredFormat, 'image/jpeg');
    assert.equal(image.sourceWidth, 1920);
    assert.equal(image.sourceHeight, 1152);
  } finally {
    await browser.close();
  }
});

test('fictional Ram quote retains labeled payment and vehicle values', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await dailyScreenshot(page, { quote: true });
    const facts = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      await v34SmartImport(new File([bytes], 'fictional-ram.png', { type: 'image/png' }));
      return Object.fromEntries(['year', 'make', 'model', 'term', 'apr', 'cashDown',
        'basePayment', 'payment', 'productTotal'].map(key => [key, v34Deal.facts[key] ?? null]));
    }, data);
    console.log('Fictional Ram quote:', JSON.stringify(facts));
    assert.deepEqual(facts, { year: '2026', make: 'Ram', model: '1500', term: 72, apr: 8.99,
      cashDown: 12000, basePayment: 779.82, payment: 941.78, productTotal: 8954 });
  } finally {
    await browser.close();
  }
});

test('Payment Options alone do not supply the active quote', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await dailyScreenshot(page, { optionsOnly: true });
    const result = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      await v34SmartImport(new File([bytes], 'fictional-options.png', { type: 'image/png' }));
      return { payment: v34Deal.facts.payment ?? null, base: v34Deal.facts.basePayment ?? null,
        warnings: v34Deal.warnings };
    }, data);
    console.log('Fictional payment options:', JSON.stringify(result));
    assert.equal(result.payment, null);
    assert.equal(result.base, null);
    assert.ok(result.warnings.some(w => /Payment Options.*active/i.test(w)));
    const manager = (await Promise.all(page.frames().map(async frame =>
      await frame.locator('#vxHistoricalPaymentOptionsReview').count() ? frame : null))).find(Boolean);
    assert.ok(manager);
    await manager.locator('#vxHistoricalReviewDetails summary').click();
    await manager.locator('#vxHistoricalPaymentOptionsReview').waitFor({ state: 'visible' });
    assert.match(await manager.locator('#vxHistoricalPaymentOptionsReview').textContent(), /newly read payments were not imported/);
    assert.equal(await page.locator('#vxHistoricalPaymentOptionsReview').count(), 0);
  } finally {
    await browser.close();
  }
});

test('Payment Options continuation preserves an earlier same-deal quote', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const first = await screenshot(page);
    const second = await dailyScreenshot(page, { sameOptions: true });
    const result = await page.evaluate(async ({ first, second }) => {
      for (const [data, name] of [[first, 'first.png'], [second, 'options.png']]) {
        const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
        await v34SmartImport(new File([bytes], name, { type: 'image/png' }));
      }
      return { payment: v34Deal.facts.payment, base: v34Deal.facts.basePayment,
        sameDeal: v59QC.last?.sameDeal, warnings: v34Deal.warnings };
    }, { first, second });
    console.log('Fictional options continuation:', JSON.stringify(result));
    assert.equal(result.sameDeal, true);
    assert.equal(result.payment, 701.93);
    assert.equal(result.base, 620.71);
    assert.ok(result.warnings.some(w => /Payment Options.*active/i.test(w)));
  } finally {
    await browser.close();
  }
});

test('Payment Options with a visible quote request review rather than guess', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await dailyScreenshot(page, { quote: true, withOptions: true });
    const result = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      await v34SmartImport(new File([bytes], 'fictional-mixed-options.png', { type: 'image/png' }));
      return { payment: v34Deal.facts.payment ?? null, base: v34Deal.facts.basePayment ?? null,
        warnings: v34Deal.warnings };
    }, data);
    assert.equal(result.payment, null);
    assert.equal(result.base, null);
    assert.ok(result.warnings.some(w => /Payment Options.*active/i.test(w)));
  } finally {
    await browser.close();
  }
});

test('only a distinct Cash Down column separates a neighboring payment', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const result = await page.evaluate(() => {
      function reading(cashX, prefix = false) {
        const values = [
          ...(prefix ? [['Optional', 0, 40]] : []),
          ['Total', prefix ? 42 : 0, prefix ? 70 : 28],
          ['Payment', prefix ? 72 : 30, prefix ? 115 : 73],
          ['$941.78', prefix ? 117 : 75, prefix ? 160 : 118],
          ['Cash', cashX, cashX + 25], ['Down', cashX + 27, cashX + 57],
          ['$12,000.00', cashX + 60, cashX + 115],
        ];
        const words = values.map(([text, x0, x1]) => ({ text, x0, x1, y0: 0, y1: 10 }));
        return vxReadFinanceRows([{ words, text: words.map(word => word.text).join(' ') }]).payment || [];
      }
      return { separate: reading(250), adjacent: reading(120), optional: reading(250, true) };
    });
    assert.deepEqual(result.separate.map(item => item.value), [941.78]);
    assert.deepEqual(result.adjacent, []);
    assert.deepEqual(result.optional, []);
  } finally {
    await browser.close();
  }
});

test('seven fictional product rows use Sell Price rather than Daily', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await dailyScreenshot(page, { allRows: true });
    const result = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      await v34SmartImport(new File([bytes], 'fictional-products.png', { type: 'image/png' }));
      return { rows: v34Deal.products.filter(p => p.source === 'Darwin screenshot')
        .map(p => [p.name, p.price, p.v59DarwinStatus]), total: v34Deal.facts.productTotal };
    }, data);
    console.log('Seven fictional rows:', JSON.stringify(result));
    for (const [pattern, price] of [
      [/mopar vehicle/i, 5160], [/resistall/i, 2690], [/road hazard/i, 1424],
      [/^gap$/i, 1500], [/scheduled maintenance/i, 2370], [/dentzone/i, 1269], [/keyfetch/i, 751],
    ]) {
      const row = result.rows.find(p => pattern.test(p[0]));
      assert.equal(row?.[1], price, String(pattern));
      assert.equal(row?.[2], 'unverified', String(pattern));
    }
    assert.equal(result.total, 8954);
  } finally {
    await browser.close();
  }
});

test('unrecognized next column leaves selling prices unresolved', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await dailyScreenshot(page, { dailyHeading: 'Unclear' });
    const products = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      await v34SmartImport(new File([bytes], 'fictional.png', { type: 'image/png' }));
      return v34Deal.products.filter(p => p.source === 'Darwin screenshot')
        .map(p => [p.name, p.price, p.v59PriceUncertain]);
    }, data);
    console.log('Unrecognized column fictional OCR:', JSON.stringify(products));
    assert.ok(products.some(p => /^gap$/i.test(p[0])));
    assert.ok(products.some(p => /mopar vehicle protection/i.test(p[0])), 'keep the source row for review');
    assert.ok(products.every(p => p[1] === null && p[2] === true));
  } finally {
    await browser.close();
  }
});

for (const layout of ['missing Sell', 'Daily before Sell']) test(`${layout} heading cannot make Daily Price a selling price`, { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const result = await page.evaluate(async layout => {
      const canvas = document.createElement('canvas');
      canvas.width = 1920; canvas.height = 1152;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'black'; ctx.font = '32px Arial';
      const entries = layout === 'missing Sell' ? [
        ['Products', 120, 150], ['Daily Price', 1100, 150], ['Monthly', 1500, 150],
        ['GAP', 120, 230], ['$1,500.00', 700, 230], ['$0.89', 1100, 230], ['$31.03', 1500, 230],
        ['Tire & Wheel', 120, 300], ['$1,424.00', 700, 300], ['$0.85', 1100, 300], ['$50.18', 1500, 300],
      ] : [
        ['Products', 120, 150], ['Daily Price', 700, 150], ['Sell Price', 1100, 150], ['Monthly', 1500, 150],
        ['GAP', 120, 230], ['$0.89', 700, 230], ['$1,500.00', 1100, 230], ['$31.03', 1500, 230],
        ['Tire & Wheel', 120, 300], ['$0.85', 700, 300], ['$1,424.00', 1100, 300], ['$50.18', 1500, 300],
      ];
      for (const [text, x, y] of entries) ctx.fillText(text, x, y);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      await v34SmartImport(new File([blob], 'fictional-daily-price.png', { type: 'image/png' }));
      return v34Deal.products.filter(p => p.source === 'Darwin screenshot')
        .map(p => [p.name, p.price, p.v59PriceUncertain]);
    }, layout);
    console.log(`${layout} fictional OCR:`, JSON.stringify(result));
    assert.ok(result.some(row => /^gap$/i.test(row[0])));
    assert.ok(result.every(row => row[1] === null && row[2] === true));
  } finally {
    await browser.close();
  }
});

test('an unreadable Daily heading before Monthly cannot become a selling price', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const result = await page.evaluate(async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1920; canvas.height = 1152;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'black'; ctx.font = '32px Arial';
      for (const [text, x, y] of [
        ['Products', 120, 150], ['Sell Price', 900, 150], ['Daiiy', 1100, 150], ['Monthly', 1500, 150],
        ['GAP', 120, 230], ['$0.89', 1100, 230], ['$31.03', 1500, 230],
        ['Tire & Wheel', 120, 300], ['$1,424.00', 900, 300], ['$0.85', 1100, 300], ['$50.18', 1500, 300],
      ]) ctx.fillText(text, x, y);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      await v34SmartImport(new File([blob], 'fictional-hidden-daily.png', { type: 'image/png' }));
      return v34Deal.products.filter(p => p.source === 'Darwin screenshot')
        .map(p => [p.name, p.price, p.v59PriceUncertain]);
    });
    console.log('Unrecognized Daily before Monthly:', JSON.stringify(result));
    assert.ok(result.some(row => /^gap$/i.test(row[0])));
    assert.ok(result.every(row => row[1] === null && row[2] === true));
  } finally {
    await browser.close();
  }
});

test('same-deal fictional product continuation retains earlier rows and prices', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const first = await dailyScreenshot(page, { continuation: 1 });
    const second = await dailyScreenshot(page, { continuation: 2 });
    const result = await page.evaluate(async ({ first, second }) => {
      const read = async (data, name) => {
        const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
        await v34SmartImport(new File([bytes], name, { type: 'image/png' }));
      };
      await read(first, 'first.png');
      const firstVin = v34Deal.facts.vin;
      await read(second, 'second.png');
      return { firstVin, secondVin: v34Deal.facts.vin, sameDeal: v59QC.last?.sameDeal,
        status: document.getElementById('vxDealSessionStatus')?.textContent,
        products: v34Deal.products.filter(p => p.source === 'Darwin screenshot')
          .map(p => [p.name, p.price]) };
    }, { first, second });
    console.log('Fictional continuation:', JSON.stringify(result));
    assert.equal(result.firstVin, '1HGCM82633A004352');
    assert.equal(result.secondVin, result.firstVin);
    assert.equal(result.sameDeal, true);
    assert.deepEqual(result.products.find(p => /mopar/i.test(p[0]))?.[1], 5160);
    assert.deepEqual(result.products.find(p => /resistall/i.test(p[0]))?.[1], 2690);
    assert.equal(result.products.filter(p => /^gap$/i.test(p[0])).length, 1);
  } finally {
    await browser.close();
  }
});

test('ambiguous repeated product rows leave the current deal intact', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const first = await dailyScreenshot(page, { continuation: 1 });
    const second = await dailyScreenshot(page, { continuation: 3 });
    const result = await page.evaluate(async ({ first, second }) => {
      for (const [data, name] of [[first, 'first.png'], [second, 'second.png']]) {
        const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
        await v34SmartImport(new File([bytes], name, { type: 'image/png' }));
      }
      return v34Deal.products.filter(p => p.source === 'Darwin screenshot').map(p => [p.name, p.price]);
    }, { first, second });
    const manager = (await Promise.all(page.frames().map(async frame =>
      await frame.locator('#vxDealSessionStatus').count() ? frame : null))).find(Boolean);
    assert.ok(manager);
    assert.match(await manager.locator('#vxDealSessionStatus').textContent(), /Repeated product rows could not be matched safely/);
    assert.ok(result.some(p => /mopar/i.test(p[0]) && p[1] === 5160));
    assert.ok(result.some(p => /^gap$/i.test(p[0]) && p[1] === null));
    assert.ok(!result.some(p => /resistall/i.test(p[0])));
  } finally {
    await browser.close();
  }
});

test('Daily column guard across fictional screenshot sizes', { timeout: 180000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const layout of [
      { width: 1920, height: 1152 },
      { width: 1920, height: 1080, x: 120, y: 80, scale: .9 },
      { width: 3440, height: 1440, x: 800, y: 100 },
      { width: 3440, height: 1140, x: 500, y: 100, scale: .8, type: 'image/jpeg' },
      { width: 2560, height: 1440, x: 400, y: 120 },
      { width: 1600, height: 900, x: 80, y: 30, scale: .85 },
      { width: 1366, height: 768, x: 30, y: 20, scale: .75 },
    ]) {
      const context = await browser.newContext();
      await context.route('**/*', route =>
        new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:4173/candidate');
      const data = await dailyScreenshot(page, layout);
      const result = await page.evaluate(async ({ data, type }) => {
        const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
        const start = performance.now();
        await v34SmartImport(new File([bytes], 'fictional.' + (type === 'image/jpeg' ? 'jpg' : 'png'), { type }));
        return {
          ms: Math.round(performance.now() - start),
          table: v59QC.last?.table,
          products: v34Deal.products.filter(p => /mopar|resistall combo|^gap$/i.test(p.name))
            .map(p => [p.name, p.price, p.v59PriceUncertain]),
          total: v34Deal.facts.productTotal ?? null,
        };
      }, { data, type: layout.type || 'image/png' });
      console.log('Daily-column layout:', JSON.stringify({ ...layout, ...result }));
      if (result.products.find(p => /mopar/i.test(p[0]))?.[1] !== 5160) {
        console.log('OCR diagnostic:', JSON.stringify(await page.evaluate(async ({ data, type }) => {
          const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
          const canvas = await v20ImageForOCR(new File([bytes], 'fictional.png', { type }));
          const worker = await v20GetWorker();
          const lines = v58GroupLines(v58OcrWords(await worker.recognize(canvas)));
          return { table: v59FindTable(lines, canvas.width, canvas.height),
            lines: lines.map(line => line.text) };
        }, { data, type: layout.type || 'image/png' })));
      }
      assert.equal(result.table, true);
      assert.equal(result.products.find(p => /mopar/i.test(p[0]))?.[1], 5160);
      assert.equal(result.products.find(p => /resistall combo/i.test(p[0]))?.[1], 2690);
      assert.deepEqual(result.products.find(p => /^gap$/i.test(p[0]))?.slice(1), [null, true]);
      assert.equal(result.total, 8954);
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test('one fictional quote and seven product rows across screenshot sizes', { timeout: 180000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const failures = [];
    for (const layout of [
      { width: 1920, height: 1152, x: 0, y: 0, scale: 1 },
      { width: 1920, height: 1080, x: 120, y: 80, scale: .9 },
      { width: 3440, height: 1440, x: 800, y: 100, scale: 1 },
      { width: 3440, height: 1140, x: 500, y: 100, scale: .8, type: 'image/jpeg' },
      { width: 2560, height: 1440, x: 400, y: 120, scale: 1 },
      { width: 1600, height: 900, x: 80, y: 30, scale: .85 },
      { width: 1366, height: 768, x: 30, y: 20, scale: .75 },
    ]) {
      const context = await browser.newContext();
      await context.route('**/*', route =>
        new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:4173/candidate');
      const result = await page.evaluate(async layout => {
        const canvas = document.createElement('canvas');
        canvas.width = layout.width; canvas.height = layout.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'white'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.translate(layout.x, layout.y); ctx.scale(layout.scale, layout.scale);
        ctx.fillStyle = 'black'; ctx.font = '32px Arial';
        const entries = [
          ['Vehicle: 2026 Ram 1500', 120, 90], ['Term 72', 900, 90],
          ['Base Payment $779.82', 120, 150], ['APR 8.99%', 900, 150],
          ['Total Payment $941.78', 120, 210], ['Cash Down $12,000.00', 900, 210],
          ['Products', 120, 300], ['Sell Price', 900, 300], ['Daily', 1180, 300],
          ...[
            ['Mopar Vehicle Protection', '$5,160.00', '$3.07'],
            ['ResistAll Combo', '$2,690.00', '$1.70'],
            ['JM&A Road Hazard Tire & Wheel', '$1,424.00', '$0.85'],
            ['GAP', '$1,500.00', '$0.89'],
            ['Mopar Scheduled Maintenance', '$2,370.00', '$1.41'],
            ['DentZone Paintless Dent Repair', '$1,269.00', '$0.75'],
            ['DOWC Keyfetch Auto+', '$751.00', '$0.45'],
          ].flatMap(([name, price, daily], i) => [[name, 120, 370 + i * 65],
            [price, 900, 370 + i * 65], [daily, 1180, 370 + i * 65]]),
          ['Product Total', 120, 870], ['$8,954.00', 900, 870],
        ];
        for (const [text, x, y] of entries) ctx.fillText(text, x, y);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, layout.type || 'image/png', .85));
        const start = performance.now();
        const file = new File([blob], 'fictional-cross-device', { type: blob.type });
        await v34SmartImport(file);
        let diagnostic;
        if (v34Deal.facts.payment == null) {
          const working = await v20ImageForOCR(file);
          const worker = await v20GetWorker();
          await worker.setParameters({ tessedit_pageseg_mode: '11', tessedit_char_whitelist: '' });
          diagnostic = v58GroupLines(v58OcrWords(await worker.recognize(working))).map(line => line.text);
        }
        return { ms: Math.round(performance.now() - start),
          facts: Object.fromEntries(['year', 'make', 'model', 'term', 'apr', 'cashDown',
            'basePayment', 'payment', 'productTotal'].map(key => [key, v34Deal.facts[key] ?? null])),
          rows: v34Deal.products.filter(p => p.source === 'Darwin screenshot')
            .map(p => [p.name, p.price, p.v59PriceUncertain, p.v59DarwinStatus, p.v52NameConfidence]),
          image: v59QC.last?.image,
          evidence: v34Deal.facts.vxFinanceEvidence, conflicts: v34Deal.facts.vxFinanceConflicts, diagnostic,
          warnings: v34Deal.warnings };
      }, layout);
      console.log('Combined fictional cross-device quote:', JSON.stringify({ ...layout, ...result }));
      try {
        assert.deepEqual(result.facts, { year: '2026', make: 'Ram', model: '1500', term: 72, apr: 8.99,
          cashDown: 12000, basePayment: 779.82, payment: 941.78, productTotal: 8954 });
        for (const [pattern, price] of [
          [/mopar vehicle/i, 5160], [/resistall/i, 2690], [/road hazard/i, 1424],
          [/^gap$/i, 1500], [/scheduled maintenance/i, 2370], [/dentzone/i, 1269], [/keyfetch/i, 751],
        ]) {
          const row = result.rows.find(p => pattern.test(p[0]));
          assert.equal(row?.[1], price, String(pattern));
          assert.equal(row?.[3], 'unverified', String(pattern));
        }
      } catch (error) {
        failures.push(`${layout.width}x${layout.height}: ${error.message}`);
      }
      await context.close();
    }
    assert.deepEqual(failures, []);
  } finally {
    await browser.close();
  }
});

test('historical and corrected Manager show the Daily-column regression', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [route, label] of [['/app', 'before'], ['/candidate', 'after']]) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await context.route('**/*', request =>
        new URL(request.request().url()).origin === 'http://127.0.0.1:4173' ? request.continue() : request.abort());
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:4173' + route);
      const data = await dailyScreenshot(page);
      const gap = await page.evaluate(async data => {
        v41SetContact('manager', 'Fictional Manager');
        const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
        await v34SmartImport(new File([bytes], 'fictional.png', { type: 'image/png' }));
        const row = v34Deal.products.find(p => p.name === 'GAP');
        return { price: row?.price, review: row?.v59PriceUncertain };
      }, data);
      assert.deepEqual(gap, label === 'before' ? { price: .89, review: false } : { price: null, review: true });
      const manager = (await Promise.all(page.frames().map(async frame =>
        await frame.locator('#vxManagerScreenshotFile').count() ? frame : null))).find(Boolean);
      assert.ok(manager);
      if (process.env.VINORYX_SCREENSHOT_DIR) {
        await manager.locator('body').screenshot({ path: path.join(process.env.VINORYX_SCREENSHOT_DIR, 'daily-' + label + '.png') });
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test('Manager import status focuses corrections and preserves the captured quote', { timeout: 120000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    let data;
    for (const [route, label] of [['/app', 'before'], ['/candidate', 'after']]) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await context.route('**/*', request =>
        new URL(request.request().url()).origin === 'http://127.0.0.1:4173' ? request.continue() : request.abort());
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:4173' + route);
      if (!data) data = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 1920; canvas.height = 1152;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'white'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'black'; ctx.font = '32px Arial';
        const entries = [
          ['Buyer: Fictional Customer', 120, 45],
          ['Vehicle: 2026 Ram 1500', 120, 110], ['Term 72', 900, 110],
          ['Base Payment $779.82', 120, 170], ['APR 8.99%', 900, 170],
          ['Total Payment $941.78', 120, 230], ['Cash Down $12,000.00', 900, 230],
          ['Products', 120, 320], ['Sell Price', 900, 320], ['Daily', 1180, 320],
          ...[
            ['Mopar Vehicle Protection', '$5,160.00', '$3.07'],
            ['ResistAll Combo', '$2,690.00', '$1.70'],
            ['JM&A Road Hazard Tire & Wheel', '$1,424.00', '$0.85'],
            ['GAP', '$1,500.00', '$0.89'],
          ].flatMap(([name, price, daily], i) => [[name, 120, 390 + i * 65],
            [price, 900, 390 + i * 65], [daily, 1180, 390 + i * 65]]),
          ['Product Total', 120, 720], ['$8,954.00', 900, 720],
        ];
        for (const [text, x, y] of entries) ctx.fillText(text, x, y);
        return canvas.toDataURL('image/png').split(',')[1];
      });
      const manager = (await Promise.all(page.frames().map(async frame =>
        await frame.locator('#vxManagerScreenshotFile').count() ? frame : null))).find(Boolean);
      assert.ok(manager);
      let queue;
      if (label === 'after') {
        queue = page.frames().find(frame => frame.name().includes('queue')) ||
          (await Promise.all(page.frames().map(async frame =>
            (await frame.title().catch(() => '')) === 'Queue Alert' ? frame : null))).find(Boolean);
        assert.ok(queue, 'Queue Alert frame did not render during Manager corrections');
        await queue.evaluate(() => {
          const canvas = document.createElement('canvas');
          canvas.width = 320;
          canvas.height = 240;
          const context = canvas.getContext('2d');
          let stage = 0;
          const draw = () => {
            context.fillStyle = '#303030';
            context.fillRect(0, 0, canvas.width, canvas.height);
            if (stage) {
              context.fillStyle = stage === 1 ? '#ffffff' : '#f02020';
              context.fillRect(80, 80, 8, 8);
            }
          };
          draw();
          const stream = canvas.captureStream(15);
          const timer = setInterval(draw, 70);
          Object.defineProperty(navigator.mediaDevices, 'getDisplayMedia', {
            configurable: true,
            value: async () => stream,
          });
          window.__queueCorrectionFixture = {
            setStage(value) { stage = value; draw(); },
            cleanup() { clearInterval(timer); stream.getTracks().forEach(track => track.stop()); },
          };
        });
        await queue.locator('#arm').click();
        await queue.waitForFunction(() => document.querySelector('#statusText').textContent === 'Watching');
      }
      await manager.locator('#vxManagerScreenshotFile').setInputFiles({
        name: 'fictional-ram.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64'),
      });
      await page.waitForFunction(() => v34Deal.facts?.productTotal === 8954, null, { timeout: 60000 });
      await page.waitForFunction(() => !liveState.loading && !v44RefreshBusy, null, { timeout: 60000 });
      if (queue) {
        await queue.evaluate(() => window.__queueCorrectionFixture.setStage(1));
        await queue.waitForFunction(() => Number(document.querySelector('#eventCount').textContent) >= 1);
        assert.equal(await queue.locator('#statusText').textContent(), 'Watching');
      }
      const facts = await page.evaluate(() => ({
        facts: Object.fromEntries(['customer', 'year', 'make', 'model', 'term', 'apr', 'cashDown',
          'basePayment', 'payment', 'productTotal'].map(key => [key, v34Deal.facts[key] ?? null])),
        products: v34Deal.products.filter(p => p.source === 'Darwin screenshot')
          .map(p => [p.name, p.price, p.v59DarwinStatus]),
      }));
      const displayed = await manager.locator('input').evaluateAll(elements => elements
        .filter(el => ['5160', '2690', '1424', '1500', '779.82', '941.78', '8954'].includes(el.value))
        .map(el => ({ value: el.value, label: el.getAttribute('aria-label'),
          parent: el.parentElement?.textContent?.trim().slice(0, 100),
          visible: !!el.getClientRects().length })));
      console.log(`Manager ${label} fictional import:`, JSON.stringify({ facts, displayed }));
      if (label === 'before') {
        assert.equal(await manager.locator('#vxHistoricalCaptureStatus').count(), 0);
      }
      if (label === 'after') {
        const captureStatus = manager.locator('#vxHistoricalCaptureStatus');
        await captureStatus.waitFor({ state: 'visible' });
        assert.match(await captureStatus.innerText(), /OCR; VERIFY BEFORE PRESENTING/i);
        await captureStatus.getByRole('button', { name: 'Show capture details' }).click();
        const captureItems = await captureStatus.locator('[data-capture-key]').evaluateAll(items =>
          items.map(item => [item.dataset.captureKey, item.dataset.captureState, item.textContent]));
        assert.deepEqual(captureItems.map(([key, state]) => [key, state]), [
          ['customer', 'review'], ['vehicle', 'review'], ['finance', 'review'],
          ['products', 'review'], ['store', 'missing'],
        ]);
        assert.match(captureItems.find(([key]) => key === 'customer')[2], /Confirm buyer is not the salesperson/i);
        assert.match(captureItems.find(([key]) => key === 'vehicle')[2], /valid 17-character VIN/);
        assert.match(captureItems.find(([key]) => key === 'products')[2], /4 offers; check sell prices and confirm selections separately/);
        assert.match(captureItems.find(([key]) => key === 'store')[2], /Dealership not captured/);
        assert.match(await captureStatus.getAttribute('aria-label'), /not verified/i);
        await manager.locator('#vxHistoricalReviewDetails summary').click();
        await manager.locator('#vxHistoricalProductTotalReview').waitFor({ state: 'visible' });
        assert.match(await manager.locator('#vxHistoricalProductTotalReview').innerText(),
          /Darwin product total: \$8,954\.00.*do not establish purchase/);
        assert.equal(await page.locator('#vxHistoricalProductTotalReview').count(), 0);
      }
      if (process.env.VINORYX_SCREENSHOT_DIR) {
        await manager.locator('body').screenshot({ path: path.join(process.env.VINORYX_SCREENSHOT_DIR, `ram-${label}.png`) });
        await manager.getByRole('spinbutton', { name: 'Base payment ($)' }).scrollIntoViewIfNeeded();
        await manager.locator('body').screenshot({ path: path.join(process.env.VINORYX_SCREENSHOT_DIR, `ram-finance-${label}.png`) });
      }
      if (label === 'after') {
        assert.match(await manager.locator('body').innerText(), /Fictional Customer\s*·\s*2026 Ram 1500/);
        assert.equal(await manager.getByRole('textbox', { name: 'Buyer / customer name' }).inputValue(), 'Fictional Customer');
        for (const [name, value] of [['Loan term (months)', '72'], ['Cash down ($)', '12000'],
          ['APR (%)', '8.99'], ['Base payment ($)', '779.82']]) {
          assert.equal(await manager.getByRole('spinbutton', { name }).inputValue(), value, name);
        }
        assert.match(await manager.getByText('Darwin total payment', { exact: true }).locator('..').innerText(), /\$941\.78/);
        assert.deepEqual(Object.fromEntries(['year', 'make', 'model', 'term', 'apr', 'cashDown',
          'basePayment', 'payment', 'productTotal'].map(key => [key, facts.facts[key] ?? null])),
        { year: '2026', make: 'Ram', model: '1500', term: 72, apr: 8.99,
          cashDown: 12000, basePayment: 779.82, payment: 941.78, productTotal: 8954 });
        for (const [name, price] of [[/mopar vehicle/i, 5160], [/resistall/i, 2690],
          [/road hazard/i, 1424], [/^gap$/i, 1500]]) {
          const row = facts.products.find(product => name.test(product[0]));
          assert.equal(row?.[1], price);
          assert.equal(row?.[2], 'unverified');
        }
        for (const value of ['5160', '2690', '1424', '1500', '779.82']) {
          assert.ok(displayed.some(input => input.value === value && input.visible &&
            (value === '779.82' || input.parent.startsWith('Sell price'))), `Manager control displays ${value}`);
        }
        console.log('Manager candidate Premium selections (not Darwin inclusion):', JSON.stringify(
          await Promise.all(['Mopar Vehicle Protection', 'ResistAll Combo', 'JM&A Road Hazard Tire & Wheel', 'GAP']
            .map(async name => [name, await manager.getByRole('checkbox', { name: `Include ${name} in Premium` }).isChecked()]))));
      }
      if (label === 'after') {
        const captureStatus = manager.locator('#vxHistoricalCaptureStatus');
        const vehicleStatus = captureStatus.locator('[data-capture-key="vehicle"]');
        await vehicleStatus.click();
        const vin = manager.locator('#vxUnifiedVehicle [data-vx-vehicle-field="vin"]');
        await manager.waitForFunction(() =>
          document.activeElement?.matches('#vxUnifiedVehicle [data-vx-vehicle-field="vin"]'));
        await vin.fill('NOT-A-VIN');
        await vin.press('Tab');
        await page.waitForTimeout(200);
        assert.notEqual(await page.evaluate(() => v34Deal.facts.vin), 'NOT-A-VIN');
        assert.equal(await vehicleStatus.getAttribute('data-capture-state'), 'review');

        await captureStatus.locator('[data-capture-key="customer"]').click();
        const buyer = manager.locator('[data-v41-contact="customer"]');
        await manager.waitForFunction(() => document.activeElement?.matches('[data-v41-contact="customer"]'));
        await buyer.fill('Fictional Corrected Buyer');
        await buyer.press('Tab');
        await manager.waitForFunction(() =>
          document.querySelector('[data-v41-contact="customer"]')?.value === 'Fictional Corrected Buyer' &&
          document.querySelector('#vxHistoricalCaptureStatus [data-capture-key="customer"]')?.dataset.captureState === 'review');
        assert.match(await captureStatus.locator('[data-capture-key="customer"]').innerText(), /REVIEW REQUIRED/);

        await captureStatus.locator('[data-capture-key="vehicle"]').click();
        await vin.fill('1HGCM82633A004352');
        await vin.press('Tab');
        await page.waitForFunction(() => v34Deal.facts.vin === '1HGCM82633A004352', null, { timeout: 10000 });
        await page.waitForTimeout(250);
        const vehicleCorrection = await manager.locator('[data-capture-key="vehicle"]').evaluate(item => ({
          state: item.dataset.captureState,
          detail: item.innerText,
        }));
        assert.equal(vehicleCorrection.state, 'review', vehicleCorrection.detail);
        assert.equal(await manager.locator('#vxUnifiedVehicle [data-vx-vehicle-field="year"]').inputValue(), '2026');
        assert.equal(await manager.locator('#vxUnifiedVehicle [data-vx-vehicle-field="make"]').inputValue(), 'Ram');

        await captureStatus.locator('[data-capture-key="store"]').click();
        const storeSearch = manager.locator('#vxQuickStoreSearch');
        await manager.waitForFunction(() => document.activeElement?.id === 'vxQuickStoreSearch');
        await storeSearch.fill('Fictional Store 9001');
        await storeSearch.press('Tab');
        assert.equal(await captureStatus.locator('[data-capture-key="store"]').getAttribute('data-capture-state'), 'missing');

        const originalQuote = await page.evaluate(() =>
          [v34Deal.facts.basePayment, v34Deal.facts.payment, v34Deal.facts.apr, v34Deal.facts.term, v34Deal.facts.cashDown]);
        const firstProduct = await page.evaluate(() => {
          const row = v34Deal.products.find(product => product.source === 'Darwin screenshot');
          return { id: row.id, name: row.name, price: row.price };
        });
        await captureStatus.locator('[data-capture-key="products"]').click();
        const priceInput = manager.locator(`[data-v38-id="${firstProduct.id}"][data-v38-edit="price"]`);
        await manager.waitForFunction(id =>
          document.activeElement?.matches(`[data-v38-id="${CSS.escape(id)}"][data-v38-edit="price"]`),
        firstProduct.id);
        await priceInput.fill('5161.25');
        await priceInput.press('Tab');
        await page.waitForFunction(id => {
          const row = v34Deal.products.find(product => product.id === id);
          return row?.price === 5161.25 && row?.v52ManualPrice === true && row?.v52ImportedPrice === 5160;
        }, firstProduct.id);
        if (queue) {
          await queue.evaluate(() => window.__queueCorrectionFixture.setStage(2));
          await queue.waitForFunction(() => Number(document.querySelector('#eventCount').textContent) >= 2);
          assert.equal(await queue.locator('#statusText').textContent(), 'Watching');
        }
        assert.deepEqual(await page.evaluate(() =>
          [v34Deal.facts.basePayment, v34Deal.facts.payment, v34Deal.facts.apr, v34Deal.facts.term, v34Deal.facts.cashDown]),
        originalQuote);
        assert.equal(await page.evaluate(() => v34Deal.facts.productTotal), 8954);
        if (process.env.VINORYX_SCREENSHOT_DIR) {
          await manager.locator('body').screenshot({ path: path.join(process.env.VINORYX_SCREENSHOT_DIR, 'ram-corrected.png') });
        }

        await manager.getByRole('button', { name: 'Launch presentation', exact: true }).click();
        await page.waitForFunction(() => {
          const viewer = document.getElementById('liveViewer');
          return viewer && !viewer.hidden && document.body.classList.contains('live-active') &&
            viewer.textContent.includes('Fictional Corrected Buyer');
        }, null, { timeout: 30000 });
        assert.equal(await queue.locator('#statusText').textContent(), 'Watching');

        await page.evaluate(() => { v34Deal.facts.productTotal = 0; v52RenderManagerAudit(); });
        assert.match(await manager.locator('#vxHistoricalProductTotalReview').innerText(), /\$0\.00/);
        await page.evaluate(() => { delete v34Deal.facts.productTotal; v52RenderManagerAudit(); });
        assert.equal(await manager.locator('#vxHistoricalProductTotalReview').isHidden(), true);
        await manager.locator('#vxNewDeal').click();
        await manager.waitForFunction(() => document.querySelector('#vxHistoricalCaptureStatus')?.hidden === true);
      }
      if (queue) {
        await queue.locator('#stop').click();
        await queue.evaluate(() => window.__queueCorrectionFixture.cleanup());
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test('local historical OCR imports a fictional quote without mixing adjacent fields', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    const response = await page.goto(`http://127.0.0.1:4173${process.env.VINORYX_PREVIEW_PATH || '/candidate'}`);
    assert.match(response.headers()['content-security-policy'], /connect-src 'self'/);
    let manager;
    for (let attempt = 0; attempt < 50 && !manager; attempt++) {
      for (const frame of page.frames()) {
        if (await frame.locator('#vxManagerScreenshotFile').count()) manager = frame;
      }
      if (!manager) await page.waitForTimeout(100);
    }
    assert.ok(manager, 'Manager frame did not render');
    const png = await screenshot(page);
    const started = Date.now();
    await manager.locator('#vxManagerScreenshotFile').setInputFiles({
      name: 'fictional.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64'),
    });

    await page.waitForFunction(() => v34Deal.facts?.basePayment === 620.71, null, { timeout: 60000 });
    const result = await page.evaluate(() => ({
      facts: Object.fromEntries(['customer', 'coBuyer', 'vin', 'year', 'make', 'model', 'term', 'apr', 'basePayment', 'payment', 'productTotal']
        .map(key => [key, v34Deal.facts[key] ?? null])),
      products: v34Deal.products.filter(product => ['gap', 'tire'].includes(product.category))
        .map(product => ({ category: product.category, price: product.price, monthly: product.monthly,
          status: product.v59DarwinStatus })),
    }));
    assert.deepEqual(result.facts, {
      customer: 'Fictional Customer', coBuyer: 'Fictional Partner', vin: '1HGCM82633A004352',
      year: '2023', make: 'Toyota', model: 'Camry', term: 72, apr: 5.75,
      basePayment: 620.71, payment: 701.93, productTotal: 2427.61,
    });

    assert.deepEqual(result.products, [
      { category: 'gap', price: 927.61, monthly: 31.03, status: 'unverified' },
      { category: 'tire', price: 1500, monthly: 50.18, status: 'unverified' },
    ]);
    assert.equal(Math.round((result.facts.payment - result.facts.basePayment) * 100), 8122);
    assert.equal(result.products.reduce((sum, product) => sum + Math.round(product.monthly * 100), 0), 8121);
    const warning = manager.locator('#vxHistoricalQuoteReview');
    await manager.locator('#vxHistoricalReviewDetails summary').click();
    await warning.waitFor({ state: 'visible' });
    const box = await warning.boundingBox();
    assert.ok(box && box.y >= 0 && box.y + box.height <= 900, 'warning must be visible in the Manager viewport');
    assert.match(await warning.textContent(), /\$81\.22.*\$81\.21.*\$0\.01/);
    assert.match(await warning.textContent(), /No amounts changed/);
    assert.equal(await page.locator('#vxHistoricalQuoteReview').count(), 0, 'warning must remain Manager-only');
    await page.evaluate(() => { state.form.make = 'Ram'; state.form.year = '2026'; v52RenderManagerAudit(); });
    await manager.locator('#vxHistoricalRamReview').waitFor({ state: 'visible' });
    assert.equal(await warning.isVisible(), true, 'warranty review must not hide quote review');
    await page.evaluate(() => { state.form.make = 'Toyota'; state.form.year = '2023'; v52RenderManagerAudit(); });
    assert.equal(await manager.locator('#vxHistoricalRamReview').isHidden(), true);
    await page.evaluate(() => {
      v34Deal.products.find(p => p.category === 'tire').monthly = 50.19;
      v52RenderManagerAudit();
    });
    assert.match(await warning.textContent(), /\$81\.21.*\$0\.01/, 'manual edits must not replace captured evidence');
    await page.evaluate(() => {
      v34Deal.products.find(p => p.category === 'tire').vxHistoricalCapturedMonthly = 50.19;
      v52RenderManagerAudit();
    });
    assert.equal(await warning.isHidden(), true, 'equal captured amounts must not warn');
    await page.evaluate(() => {
      v34Deal.products.find(p => p.category === 'tire').vxHistoricalCapturedMonthly = null;
      v52RenderManagerAudit();
    });
    assert.equal(await warning.isHidden(), true, 'missing monthly amount must not be treated as zero');
    await page.evaluate(() => {
      v34Deal.products.find(p => p.category === 'tire').vxHistoricalCapturedMonthly = 50.18;
      v34Deal.facts.vxFinanceEvidence.payment.push({ origin: 'captured', value: 702 });
      v52RenderManagerAudit();
    });
    assert.equal(await warning.isHidden(), true, 'conflicting captured payments require review, not a guessed comparison');
    console.log(`Synthetic full import including worker initialization: ${Date.now() - started} ms; quoted discrepancy: 1 cent.`);
  } finally {
    await browser.close();
  }
});

test('historical before and candidate quote review use the same fictional capture', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [route, label] of [['/app', 'before'], ['/candidate', 'after']]) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await context.route('**/*', request =>
        new URL(request.request().url()).origin === 'http://127.0.0.1:4173' ? request.continue() : request.abort());
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:4173' + route);
      const png = await screenshot(page);
      await page.evaluate(async data => {
        v41SetContact('manager', 'Fictional Manager');
        const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
        await v34SmartImport(new File([bytes], 'fictional.png', { type: 'image/png' }));
      }, png);
      const manager = page.frames().find(frame => frame.name().includes('manager')) ||
        (await Promise.all(page.frames().map(async frame =>
          await frame.locator('#vxManagerScreenshotFile').count() ? frame : null))).find(Boolean);
      assert.ok(manager, 'Manager frame did not render');
      const warning = manager.locator('#vxHistoricalQuoteReview');
      if (label === 'before') assert.equal(await warning.count(), 0);
      else {
        await manager.locator('#vxHistoricalReviewDetails summary').click();
        await warning.waitFor({ state: 'visible' });
        assert.match(await warning.textContent(), /\$81\.22.*\$81\.21.*\$0\.01/);
      }
      if (process.env.VINORYX_SCREENSHOT_DIR) {
        await page.screenshot({ path: path.join(process.env.VINORYX_SCREENSHOT_DIR, 'quote-' + label + '.png') });
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test('twelve synthetic off-center 3440x1440 imports reuse the worker and retain corrections', { timeout: 240000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const png = await screenshot(page, { width: 3440, height: 1440, x: 430, y: 180 });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');
    const measurements = await page.evaluate(async pngData => {
      const bytes = Uint8Array.from(atob(pngData), char => char.charCodeAt(0));
      const elapsed = [];
      const heapSamples = [];
      let worker;
      for (let i = 0; i < 12; i++) {
        const start = performance.now();
        await v34SmartImport(new File([bytes], 'fictional-' + i + '.png', { type: 'image/png' }));
        const current = await v20GetWorker();
        if (worker && worker !== current) throw new Error('OCR worker was replaced during repeated imports');
        worker = current;
        if (i === 0) v41SetContact('customer', 'Fictional Corrected Customer');
        if (i > 0 && v34Deal.facts.customer !== 'Fictional Corrected Customer') {
          throw new Error('Manager correction did not survive repeated same-deal imports');
        }
        if (v34Deal.facts.basePayment !== 620.71 || v34Deal.facts.payment !== 701.93) {
          throw new Error('Quoted payments changed during repeated imports');
        }
        elapsed.push(Math.round(performance.now() - start));
        if ([0, 5, 11].includes(i)) heapSamples.push(performance.memory?.usedJSHeapSize ?? null);
      }
      return {
        elapsed, heapSamples,
        products: v34Deal.products.filter(product => ['gap', 'tire'].includes(product.category))
          .map(product => [product.category, product.price]),
      };
    }, png);
    const metrics = await cdp.send('Performance.getMetrics');
    assert.deepEqual(measurements.products, [['gap', 927.61], ['tire', 1500]]);
    const heap = metrics.metrics.find(metric => metric.name === 'JSHeapUsedSize')?.value;
    console.log(`Twelve synthetic imports (ms): ${measurements.elapsed.join(', ')}; renderer JS heap samples: ${measurements.heapSamples.join(', ')} bytes; final CDP renderer JS heap: ${heap} bytes (neither includes total/WASM memory).`);
  } finally {
    await browser.close();
  }
});

test('one-click clipboard import and delayed clipboard deal-switch protection', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    let manager;
    for (let attempt = 0; attempt < 50 && !manager; attempt++) {
      for (const frame of page.frames()) {
        if (await frame.locator('#vxPasteScreenshot').count()) manager = frame;
      }
      if (!manager) await page.waitForTimeout(100);
    }
    assert.ok(manager);
    const png = await screenshot(page);
    await manager.evaluate(pngData => {
      const bytes = Uint8Array.from(atob(pngData), char => char.charCodeAt(0));
      const blob = new Blob([bytes], { type: 'image/png' });
      window.__clipboardItem = { types: ['image/png'], getType: async () => blob };
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true, value: { read: async () => [window.__clipboardItem] },
      });
    }, png);
    await manager.locator('#vxPasteScreenshot').click();
    await page.waitForFunction(() => v34Deal.facts?.basePayment === 620.71, null, { timeout: 60000 });
    assert.equal(await page.evaluate(() => v34Deal.facts.customer), 'Fictional Customer');
    await manager.locator('#vxHistoricalReviewDetails summary').click();
    await manager.locator('#vxHistoricalQuoteReview').waitFor({ state: 'visible' });
    await manager.locator('#vxHistoricalProductTotalReview').waitFor({ state: 'visible' });
    await manager.waitForFunction(() => !document.querySelector('#vxUndoImport').disabled);
    await page.waitForFunction(() => !liveState.loading && !v44RefreshBusy, null, { timeout: 60000 });
    await manager.locator('#vxUndoImport').evaluate(button => button.click());
    assert.notEqual(await page.evaluate(() => v34Deal.facts?.basePayment), 620.71);
    await manager.locator('#vxHistoricalQuoteReview').waitFor({ state: 'hidden' });
    await manager.locator('#vxHistoricalProductTotalReview').waitFor({ state: 'hidden' });
    await manager.evaluate(pngData => {
      const bytes = Uint8Array.from(atob(pngData), char => char.charCodeAt(0));
      const transfer = new DataTransfer();
      transfer.items.add(new File([bytes], 'fictional-paste.png', { type: 'image/png' }));
      document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: transfer, bubbles: true, cancelable: true }));
    }, png);
    await page.waitForFunction(() => v34Deal.facts?.basePayment === 620.71, null, { timeout: 60000 });
    assert.equal(await page.evaluate(() => v34Deal.facts.customer), 'Fictional Customer');

    await manager.evaluate(() => {
      navigator.clipboard.read = () => new Promise(resolve => { window.__resolveClipboard = resolve; });
    });
    await manager.locator('#vxPasteScreenshot').evaluate(button => button.click());
    const previousEpoch = await page.evaluate(() => VXDealSession.epoch);
    await manager.locator('#vxNewDeal').evaluate(button => button.click());
    assert.equal(await page.evaluate(() => VXDealSession.epoch), previousEpoch + 1);
    await manager.locator('#vxHistoricalQuoteReview').waitFor({ state: 'hidden' });
    await manager.locator('#vxHistoricalProductTotalReview').waitFor({ state: 'hidden' });
    await manager.evaluate(() => window.__resolveClipboard([window.__clipboardItem]));
    await manager.waitForFunction(() => !document.querySelector('#vxPasteScreenshot').hasAttribute('aria-busy'));
    assert.notEqual(await page.evaluate(() => v34Deal.facts?.customer), 'Fictional Customer');

    await manager.evaluate(() => { navigator.clipboard.read = async () => { throw new DOMException('test permission denied', 'NotAllowedError'); }; });
    await manager.locator('#vxPasteScreenshot').evaluate(button => button.click());
    await manager.waitForFunction(() => document.querySelector('#vxCustomerWindowStatus').textContent.includes('Clipboard access was blocked'));
    assert.match(await manager.locator('#vxCustomerWindowStatus').textContent(), /Ctrl\+V/);
  } finally {
    await browser.close();
  }
});

test('off-center scaled 3440x1140 JPEG retains fictional quote values', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const jpeg = await screenshot(page, { width: 3440, height: 1140, x: 800, y: 180, scale: 0.8, type: 'image/jpeg' });
    const result = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      const start = performance.now();
      await v34SmartImport(new File([bytes], 'fictional.jpg', { type: 'image/jpeg' }));
      return {
        ms: Math.round(performance.now() - start),
        customer: v34Deal.facts.customer, vin: v34Deal.facts.vin,
        base: v34Deal.facts.basePayment, total: v34Deal.facts.payment,
        products: v34Deal.products.filter(product => ['gap', 'tire'].includes(product.category))
          .map(product => [product.category, product.price, product.monthly]),
      };
    }, jpeg);
    assert.equal(result.customer, 'Fictional Customer');
    assert.equal(result.vin, '1HGCM82633A004352');
    assert.equal(result.base, 620.71);
    assert.equal(result.total, 701.93);
    assert.deepEqual(result.products, [['gap', 927.61, 31.03], ['tire', 1500, 50.18]]);
    console.log(`Synthetic scaled JPEG import including worker initialization: ${result.ms} ms.`);
  } finally {
    await browser.close();
  }
});

test('a cropped product-only image does not invent a customer or vehicle', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const png = await screenshot(page, { width: 900, height: 400, x: -1050, y: -100 });
    const result = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      await v34SmartImport(new File([bytes], 'fictional-products.png', { type: 'image/png' }));
      return {
        customer: v34Deal.facts.customer || '', vin: v34Deal.facts.vin || '',
        products: v34Deal.products.filter(product => ['gap', 'tire'].includes(product.category))
          .map(product => [product.category, product.price]),
      };
    }, png);
    assert.equal(result.customer, '');
    assert.equal(result.vin, '');
    assert.deepEqual(result.products, [['gap', 927.61], ['tire', 1500]]);
  } finally {
    await browser.close();
  }
});

test('mild synthetic blur retains the fictional buyer and quoted payments', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const png = await screenshot(page, { blur: 0.8 });
    const result = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      await v34SmartImport(new File([bytes], 'fictional-blur.png', { type: 'image/png' }));
      return { customer: v34Deal.facts.customer, base: v34Deal.facts.basePayment, total: v34Deal.facts.payment };
    }, png);
    assert.deepEqual(result, { customer: 'Fictional Customer', base: 620.71, total: 701.93 });
  } finally {
    await browser.close();
  }
});

for (const stalledMethod of ['recognize', 'setParameters']) test(`a stalled OCR ${stalledMethod} is replaced without losing the deal`, { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await screenshot(page);
    const result = await page.evaluate(async ({ data, stalledMethod }) => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      const read = name => v34SmartImport(new File([bytes], name, { type: 'image/png' }));
      await read('first.png');
      const originalWorker = await v20GetWorker();
      await originalWorker.terminate();
      let terminated = false, finishStalled;
      const hang = () => new Promise(resolve => { finishStalled = resolve; });
      const stalled = { setParameters: stalledMethod === 'setParameters' ? hang : async () => {},
        recognize: stalledMethod === 'recognize' ? hang : async () => { throw new Error('Unexpected recognition'); },
        terminate: async () => { terminated = true; } };
      v20OcrWorker = stalled;
      v20OcrPromise = Promise.resolve(stalled);
      const originalTimeout = window.setTimeout;
      window.setTimeout = (callback, delay, ...args) =>
        originalTimeout(callback, delay === 90000 && !new Error().stack.includes('vxDecodeScreenshot') ? 30 : delay, ...args);
      try {
        const outcome = await Promise.race([
          read('stalled.png').then(() => 'recovered'),
          new Promise(resolve => originalTimeout(() => resolve('hung'), 1500)),
        ]);
        if (outcome === 'hung') return { outcome };
        const afterFailure = { base: v34Deal.facts.basePayment, total: v34Deal.facts.payment,
          customer: v34Deal.facts.customer,
          status: v38Manager?.document?.getElementById('vxDealSessionStatus')?.textContent };
        window.setTimeout = originalTimeout;
        await read('next.png');
        finishStalled({ data: { text: 'STALE RESULT', blocks: [] } });
        await new Promise(resolve => originalTimeout(resolve, 50));
        return { outcome, terminated, afterFailure, afterNext: { base: v34Deal.facts.basePayment,
          total: v34Deal.facts.payment, customer: v34Deal.facts.customer, sameDeal: v59QC.last?.sameDeal } };
      } finally {
        window.setTimeout = originalTimeout;
      }
    }, { data, stalledMethod });
    assert.equal(result.outcome, 'recovered');
    assert.equal(result.terminated, true);
    assert.deepEqual(result.afterFailure, { base: 620.71, total: 701.93,
      customer: 'Fictional Customer', status: 'Screenshot not applied: Screenshot text recognition timed out. The current deal was kept; try the screenshot again.' });
    assert.deepEqual(result.afterNext, { base: 620.71, total: 701.93,
      customer: 'Fictional Customer', sameDeal: true });
  } finally {
    await browser.close();
  }
});

for (const stage of ['createWorker', 'initial parameters']) test(`a stalled OCR ${stage} initialization recovers without stale workers`, { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await screenshot(page);
    const result = await page.evaluate(async ({ data, stage }) => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      const read = name => v34SmartImport(new File([bytes], name, { type: 'image/png' }));
      await read('first.png');
      const originalWorker = await v20GetWorker();
      await originalWorker.terminate();
      v20OcrWorker = null;
      v20OcrPromise = null;
      const originalCreate = Tesseract.createWorker, originalTimeout = window.setTimeout;
      let finishStalled, terminated = 0;
      const hang = () => new Promise(resolve => { finishStalled = resolve; });
      const fake = { setParameters: stage === 'initial parameters' ? hang : async () => {},
        terminate: async () => { terminated++; } };
      Tesseract.createWorker = stage === 'createWorker' ? hang : async () => fake;
      window.setTimeout = (callback, delay, ...args) =>
        originalTimeout(callback, delay === 90000 && !new Error().stack.includes('vxDecodeScreenshot') ? 30 : delay, ...args);
      try {
        const outcome = await Promise.race([
          read('stalled-init.png').then(() => 'recovered'),
          new Promise(resolve => originalTimeout(() => resolve('hung'), 1500)),
        ]);
        if (outcome === 'hung') return { outcome };
        const afterFailure = { base: v34Deal.facts.basePayment, total: v34Deal.facts.payment,
          customer: v34Deal.facts.customer,
          status: v38Manager?.document?.getElementById('vxDealSessionStatus')?.textContent };
        window.setTimeout = originalTimeout;
        Tesseract.createWorker = originalCreate;
        await read('next.png');
        const replacement = await v20GetWorker();
        finishStalled(stage === 'createWorker' ? fake : undefined);
        await new Promise(resolve => originalTimeout(resolve, 50));
        return { outcome, afterFailure, terminated, replacementRetained: await v20GetWorker() === replacement,
          afterNext: { base: v34Deal.facts.basePayment, total: v34Deal.facts.payment,
            customer: v34Deal.facts.customer, sameDeal: v59QC.last?.sameDeal } };
      } finally {
        Tesseract.createWorker = originalCreate;
        window.setTimeout = originalTimeout;
      }
    }, { data, stage });
    assert.equal(result.outcome, 'recovered');
    assert.equal(result.terminated, 1);
    assert.equal(result.replacementRetained, true);
    assert.deepEqual(result.afterFailure, { base: 620.71, total: 701.93,
      customer: 'Fictional Customer', status: 'Screenshot not applied: Screenshot text reader initialization timed out. The current deal was kept; try the screenshot again.' });
    assert.deepEqual(result.afterNext, { base: 620.71, total: 701.93,
      customer: 'Fictional Customer', sameDeal: true });
  } finally {
    await browser.close();
  }
});

for (const decode of [1, 2, 3]) test(`stalled screenshot decode ${decode} preserves the deal and releases a late bitmap`, { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const first = await screenshot(page);
    const second = await dailyScreenshot(page, { continuation: 1 });
    const result = await page.evaluate(async ({ first, second, decode }) => {
      const file = (data, name) => new File([Uint8Array.from(atob(data), char => char.charCodeAt(0))], name, { type: 'image/png' });
      await v34SmartImport(file(first, 'first.png'));
      const create = window.createImageBitmap, timeout = window.setTimeout;
      let calls = 0, finishStalled;
      window.createImageBitmap = function (...args) {
        if (++calls === decode) return new Promise(resolve => { finishStalled = resolve; });
        return create.apply(this, args);
      };
      window.setTimeout = (callback, delay, ...args) =>
        timeout(callback, delay === 90000 && calls === decode - 1 && new Error().stack.includes('vxDecodeScreenshot') ? 30 : delay, ...args);
      try {
        const outcome = await Promise.race([
          v34SmartImport(file(second, 'stalled-image.png')).then(() => 'recovered'),
          new Promise(resolve => timeout(() => resolve('hung'), 15000)),
        ]);
        if (outcome === 'hung') return { outcome, calls };
        const afterFailure = { base: v34Deal.facts.basePayment, total: v34Deal.facts.payment,
          customer: v34Deal.facts.customer,
          status: v38Manager?.document?.getElementById('vxDealSessionStatus')?.textContent };
        window.createImageBitmap = create;
        window.setTimeout = timeout;
        await v34SmartImport(file(first, 'next.png'));
        const lateBitmap = await create(file(second, 'late.png'));
        finishStalled(lateBitmap);
        await new Promise(resolve => timeout(resolve, 50));
        return { outcome, afterFailure, lateSize: [lateBitmap.width, lateBitmap.height],
          afterNext: { base: v34Deal.facts.basePayment, total: v34Deal.facts.payment,
            customer: v34Deal.facts.customer, sameDeal: v59QC.last?.sameDeal } };
      } finally {
        window.createImageBitmap = create;
        window.setTimeout = timeout;
      }
    }, { first, second, decode });
    assert.equal(result.outcome, 'recovered');
    assert.deepEqual(result.afterFailure, { base: 620.71, total: 701.93,
      customer: 'Fictional Customer', status: 'Screenshot not applied: Screenshot image decoding timed out. The current deal was kept; try the screenshot again.' });
    assert.deepEqual(result.lateSize, [0, 0]);
    assert.deepEqual(result.afterNext, { base: 620.71, total: 701.93,
      customer: 'Fictional Customer', sameDeal: true });
  } finally {
    await browser.close();
  }
});

test('a failed OCR read retains the deal and the next import succeeds', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const data = await screenshot(page);
    const result = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      const read = name => v34SmartImport(new File([bytes], name, { type: 'image/png' }));
      await read('first.png');
      const worker = await v20GetWorker(), original = worker.recognize;
      try {
        worker.recognize = async () => { throw new Error('fictional OCR read failure'); };
        await read('failed.png');
        const afterFailure = { base: v34Deal.facts.basePayment, total: v34Deal.facts.payment,
          customer: v34Deal.facts.customer,
          status: v38Manager?.document?.getElementById('vxDealSessionStatus')?.textContent };
        worker.recognize = original;
        await read('next.png');
        return { afterFailure, afterNext: { base: v34Deal.facts.basePayment, total: v34Deal.facts.payment,
          customer: v34Deal.facts.customer, sameDeal: v59QC.last?.sameDeal } };
      } finally {
        worker.recognize = original;
      }
    }, data);
    assert.deepEqual(result.afterFailure, { base: 620.71, total: 701.93,
      customer: 'Fictional Customer', status: 'Screenshot not applied: fictional OCR read failure' });
    assert.deepEqual(result.afterNext, { base: 620.71, total: 701.93,
      customer: 'Fictional Customer', sameDeal: true });
  } finally {
    await browser.close();
  }
});

test('a deal switch during OCR prevents the old screenshot from changing the new deal', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const png = await screenshot(page);
    await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      const worker = await v20GetWorker();
      const original = worker.recognize;
      let first = true;
      worker.recognize = async (...args) => {
        if (first) {
          first = false;
          window.__ocrPaused = true;
          await new Promise(resolve => { window.__resumeOcr = resolve; });
        }
        return original.apply(worker, args);
      };
      window.__pendingImport = v34SmartImport(new File([bytes], 'fictional-delayed.png', { type: 'image/png' }));
    }, png);
    await page.waitForFunction(() => window.__ocrPaused === true);
    await page.evaluate(() => {
      VXDealSession.newDeal();
      v41SetContact('customer', 'Fictional New Deal');
      window.__resumeOcr();
    });
    await page.evaluate(() => window.__pendingImport);
    assert.equal(await page.evaluate(() => state.form.customer), 'Fictional New Deal');
    assert.notEqual(await page.evaluate(() => v34Deal.facts.basePayment), 620.71);
  } finally {
    await browser.close();
  }
});

test('uncertain co-buyer OCR is left empty for manager review', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4173' ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/candidate');
    const png = await screenshot(page);
    const result = await page.evaluate(async data => {
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      const worker = await v20GetWorker();
      const original = worker.recognize;
      let altered = 0;
      worker.recognize = async (...args) => {
        const result = await original.apply(worker, args);
        for (const word of result.data.words || []) {
          if (/^partner$/i.test(word.text)) {
            word.confidence = 10;
            altered++;
          }
        }
        return result;
      };
      await v34SmartImport(new File([bytes], 'fictional-uncertain.png', { type: 'image/png' }));
      return { altered, coBuyer: v34Deal.facts.coBuyer || '' };
    }, png);
    assert.ok(result.altered > 0, 'test did not inject low-confidence OCR');
    assert.equal(result.coBuyer, '');
  } finally {
    await browser.close();
  }
});
