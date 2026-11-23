import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {Document, Event} from './helpers/admin-dom.cjs';

const integration = readFileSync(new URL('../lib/group1-logo.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../lib/customer-theme.js', import.meta.url), 'utf8');

function deepFreeze(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

function fixture({lateMenu = false} = {}) {
  const document = new Document();
  document.createElementNS = (_namespace, tag) => document.createElement(tag);
  const calls = {board: [], menu: [], selections: [], options: [], brochures: 0, planToggles: 0, prices: 0};
  const deal = deepFreeze({
    facts: {customer: 'Sample Buyer', term: 72, apr: 7.9, amountFinanced: 29000},
    products: [{id: 'service', name: 'Vehicle Service Contract', price: 2000, term: 72, miles: 100000,
      premium: true, preferred: true, value: true, taxable: true, spp: false},
    {id: 'maintenance', name: '1Care', price: 149, term: 36, miles: null, unlimited: true,
      premium: true, preferred: false, value: false, taxable: false, spp: false}]
  });
  const structure = deepFreeze({term: 72, apr: 7.9, cashDown: 1000});
  const form = deepFreeze({dealtype: 'FINANCE', customer: 'Sample Buyer'});
  const plan = deepFreeze({sppTerm: 24, sppApr: 0});
  let menu, context;
  let nodes = {};
  const prices = {premium: '$576.02', preferred: '$556.12', value: '$530.10'};
  function nativeBoard(...args) {
    calls.board.push({self: this, args});
    if (!menu) return 'board result';
    const area = menu.querySelector('#v34IncludedList');
    area.replaceChildren();
    nodes = {};
    for (const tier of ['premium', 'preferred', 'value']) {
      const section = document.createElement('section');
      section.className = 'v38-tier'; section.dataset.v38Target = tier;
      section.innerHTML = `<div class="v38-tier-header"><button class="v38-tier-headbutton" data-v38-select="${tier}" aria-label="Show ${tier} total">${tier}</button></div><div class="vx-menu-products"><article class="v38-item" data-v38-product="service" data-v38-from="${tier}" draggable="true"><span class="v38-item-name"><strong class="v49-item-title">Vehicle Service Contract</strong><span class="v49-item-benefit">Covered mechanical and electrical repairs under the selected contract.</span><span class="v49-item-term">72 months · 100,000 miles</span><details class="vx-contract-basis"><summary>Plan details</summary><span>From purchase date. Total odometer limit. $100 deductible.</span></details><a class="native-brochure" href="/brochure.pdf" target="_blank" rel="noopener">Product brochure</a><span class="native-coverage-type">Comprehensive coverage</span></span><button class="vx-menu-options" data-vx-product-options="service" data-vx-tier="${tier}" aria-haspopup="dialog">Options</button></article></div><button class="v43-tier-payment" data-v38-select="${tier}" aria-label="Select ${tier} package" aria-describedby="term-${tier}"><span class="v43-payment-label">Monthly total vehicle payment</span><strong class="v43-payment-value">${prices[tier]}</strong><span id="term-${tier}" class="vx-menu-payment-term">Finance term · 72 months</span><span class="v43-payment-extra">Separate SPP illustration: $24.90/mo</span><span class="vx-menu-spp-term">SPP term · 24 months</span><span class="v43-payment-qualifier">Estimate · tax review</span></button>`;
      const item = section.querySelector('.v38-item');
      nodes[tier] = {
        section, item, label: item.querySelector('.v38-item-name'),
        title: item.querySelector('.v49-item-title'), term: item.querySelector('.v49-item-term'),
        benefit: item.querySelector('.v49-item-benefit'), plan: item.querySelector('.vx-contract-basis'),
        brochure: item.querySelector('.native-brochure'), coverage: item.querySelector('.native-coverage-type'),
        options: item.querySelector('.vx-menu-options'), payment: section.querySelector('.v43-tier-payment'),
        heading: section.querySelector('.v38-tier-headbutton'),
      };
      nodes[tier].payment.addEventListener('click', () => calls.selections.push(tier));
      nodes[tier].heading.addEventListener('click', () => calls.selections.push(tier));
      nodes[tier].options.addEventListener('click', () => calls.options.push(tier));
      nodes[tier].brochure.addEventListener('click', () => {calls.brochures++;});
      nodes[tier].plan.addEventListener('toggle', () => {calls.planToggles++;});
      area.appendChild(section);
    }
    return 'board result';
  }
  function createMenu() {
    menu = document.createElement('section'); menu.id = 'v34Menu'; menu.className = 'v34-menu';
    menu.innerHTML = '<header><img class="vx-group1-logo" src="/approved-group1.png"><h1 id="v34MenuTitle">Sample Buyer</h1><span id="v34MenuVehicle">2020 Acura TLX</span></header><div id="v34IncludedList"></div><p id="vxIncludedWarrantyMenu">Included · no charge · 1 month / 1,000 miles</p>';
    document.body.appendChild(menu); nativeBoard();
    return menu;
  }
  if (!lateMenu) createMenu();
  context = createContext({document, console, state: {form}, v34Deal: deal, v38Structure: structure, v38Plan: plan,
    v38RenderBoard: nativeBoard,
    v38RenderMenu(...args) {calls.menu.push({self: this, args}); context.v38RenderBoard('from menu'); return 'menu result';},
    v42Price() {calls.prices++; throw new Error('The visual theme must not calculate prices');},
  });
  runInContext(integration, context);
  return {document, context, calls, api: context.VXCustomerTheme, deal, form, structure, plan,
    menu: () => menu, nodes: () => nodes, createMenu,
    installAgain: () => runInContext(integration, context)};
}

test('closed product disclosures show native coverage benefits and terms while preserving detail handlers', () => {
  const f = fixture();
  for (const n of Object.values(f.nodes())) {
    const disclosure = n.label.querySelector('.vx-menu-product-info');
    const summary = disclosure.firstElementChild;
    const body = disclosure.querySelector('.vx-menu-product-body');
    assert.equal(disclosure.tagName, 'DETAILS'); assert.equal(summary.tagName, 'SUMMARY');
    assert.equal(disclosure.open, false, 'coverage information must be available before opening details');
    assert.equal(summary.querySelector('.v49-item-title'), n.title);
    assert.ok(summary.querySelector('.v49-item-benefit') === n.benefit, 'the same native benefit node is visible in the summary');
    assert.equal(summary.querySelector('.v49-item-term'), n.term);
    assert.ok(body.querySelector('.v49-item-benefit') === null, 'the native benefit is not concealed in expanded details');
    assert.ok(summary.children.indexOf(n.title) < summary.children.indexOf(n.benefit));
    assert.ok(summary.children.indexOf(n.benefit) < summary.children.indexOf(n.term));
    assert.equal(n.label.querySelectorAll('.v49-item-benefit').length, 1);
    assert.equal(n.label.querySelector('.vx-contract-basis'), n.plan);
    assert.equal(body.querySelector('.native-brochure'), n.brochure);
    assert.equal(n.label.querySelector('.native-coverage-type'), n.coverage);
    assert.equal(n.item.querySelector('.v38-item-name'), n.label);
    assert.equal(n.item.querySelector('.vx-menu-options'), n.options);
    assert.equal(n.item.getAttribute('draggable'), 'true');
    assert.equal(n.item.dataset.v38Product, 'service');
    assert.equal(n.options.getAttribute('aria-haspopup'), 'dialog');
    assert.equal(n.brochure.getAttribute('href'), '/brochure.pdf');
    n.brochure.click(); n.options.click();
    n.plan.open = true; n.plan.dispatchEvent(new Event('toggle'));
  }
  assert.equal(f.calls.brochures, 3); assert.equal(f.calls.planToggles, 3);
  assert.deepEqual(f.calls.options, ['premium', 'preferred', 'value']);
});

test('payment values, terms, SPP, selection controls and deal data remain native', () => {
  const f = fixture();
  const data = JSON.stringify([f.deal, f.form, f.structure, f.plan]);
  const payments = Object.values(f.nodes()).map(n => ({node: n.payment, text: n.payment.textContent,
    name: n.payment.getAttribute('aria-label'), descriptions: n.payment.getAttribute('aria-describedby')}));
  f.api.apply();
  for (const [index, n] of Object.values(f.nodes()).entries()) {
    const expected = payments[index];
    assert.equal(n.section.querySelector('.v43-tier-payment'), expected.node);
    assert.equal(n.payment.textContent, expected.text);
    assert.equal(n.payment.getAttribute('aria-label'), expected.name);
    assert.equal(n.payment.getAttribute('aria-describedby'), expected.descriptions);
    assert.equal(n.payment.querySelector('.v43-payment-extra').textContent, 'Separate SPP illustration: $24.90/mo');
    assert.equal(n.payment.querySelector('.vx-menu-spp-term').textContent, 'SPP term · 24 months');
    n.heading.click(); n.payment.click();
  }
  assert.deepEqual(f.calls.selections, ['premium', 'premium', 'preferred', 'preferred', 'value', 'value']);
  assert.equal(JSON.stringify([f.deal, f.form, f.structure, f.plan]), data);
  assert.equal(f.calls.prices, 0);
  assert.equal(f.document.getElementById('vxIncludedWarrantyMenu').textContent, 'Included · no charge · 1 month / 1,000 miles');
});

test('native package payments remain after the protection list and outside expanding or scrolling product content', () => {
  const f = fixture();
  const assertPaymentPlacement = () => {
    for (const n of Object.values(f.nodes())) {
      const products = n.section.querySelector('.vx-menu-products');
      const disclosure = n.label.querySelector('.vx-menu-product-info');
      assert.equal(n.payment.parentElement, n.section, 'the payment remains directly in its own package');
      assert.ok(n.section.children.indexOf(n.payment) > n.section.children.indexOf(products),
        'reading and keyboard order reaches protections before their payment');
      assert.equal(products.querySelector('.v43-tier-payment'), null, 'scrolling products must not contain the payment');
      assert.equal(disclosure.querySelector('.v43-tier-payment'), null, 'collapsing a product cannot hide the payment');
      assert.equal(n.section.querySelectorAll('.v43-tier-payment').length, 1);
      assert.equal(n.payment.dataset.v38Select, n.section.dataset.v38Target);
    }
  };
  assertPaymentPlacement();
  const originals = Object.values(f.nodes()).map(n => n.payment);
  for (const n of Object.values(f.nodes())) n.label.querySelector('.vx-menu-product-info').open = true;
  f.api.apply(); assertPaymentPlacement();
  assert.deepEqual(Object.values(f.nodes()).map(n => n.payment), originals);
  f.context.v38RenderMenu(); assertPaymentPlacement();
});

test('repeated application keeps one disclosure and preserves its open native details', () => {
  const f = fixture(), n = f.nodes().premium;
  const disclosure = n.label.querySelector('.vx-menu-product-info');
  disclosure.open = true; n.plan.open = true;
  const wrappedBoard = f.context.v38RenderBoard, wrappedMenu = f.context.v38RenderMenu;
  for (let i = 0; i < 5; i++) {f.api.apply(); f.api.decorateProducts(); f.installAgain();}
  assert.equal(n.label.querySelector('.vx-menu-product-info'), disclosure);
  assert.equal(n.label.querySelectorAll('.vx-menu-product-info').length, 1);
  assert.equal(n.label.querySelectorAll('.v49-item-title').length, 1);
  assert.equal(n.label.querySelectorAll('.vx-contract-basis').length, 1);
  assert.equal(disclosure.open, true); assert.equal(n.plan.open, true);
  assert.equal(f.document.querySelectorAll('#vxCustomerThemeStyle').length, 1);
  assert.equal(f.menu().querySelectorAll('#vx-menu-group1-clear').length, 1);
  assert.equal(f.context.v38RenderBoard, wrappedBoard); assert.equal(f.context.v38RenderMenu, wrappedMenu);
});

test('native board and menu redraws decorate fresh labels once while retaining native returns, arguments and receiver', () => {
  const f = fixture(), previous = f.nodes().premium.title;
  const receiver = {test: 'receiver'};
  assert.equal(f.context.v38RenderBoard.call(receiver, 'board edit', 42), 'board result');
  assert.equal(f.calls.board.at(-1).self, receiver); assert.deepEqual(f.calls.board.at(-1).args, ['board edit', 42]);
  assert.notEqual(f.nodes().premium.title, previous);
  assert.equal(f.context.v38RenderMenu.call(receiver, 'menu edit'), 'menu result');
  assert.equal(f.calls.menu.at(-1).self, receiver); assert.deepEqual(f.calls.menu.at(-1).args, ['menu edit']);
  for (const n of Object.values(f.nodes())) {
    assert.equal(n.label.querySelectorAll('.vx-menu-product-info').length, 1);
    assert.equal(n.label.querySelector('.vx-menu-product-summary').querySelector('.v49-item-title'), n.title);
    assert.ok(n.label.querySelector('.vx-menu-product-summary').querySelector('.v49-item-benefit') === n.benefit,
      'redrawn products keep the native benefit visible before expanding details');
    assert.equal(n.label.querySelector('.vx-contract-basis'), n.plan);
  }
});

test('lazy menu mounting, products without terms and unrecognized labels remain usable', () => {
  const f = fixture({lateMenu: true});
  assert.equal(f.menu(), undefined);
  const menu = f.createMenu(), list = menu.querySelector('.vx-menu-products');
  const noTerm = f.document.createElement('article');
  noTerm.className = 'v38-item'; noTerm.dataset.v38Product = 'no-term';
  noTerm.innerHTML = '<span class="v38-item-name"><strong class="v49-item-title">Terms to be confirmed</strong><span class="v49-item-benefit">Review the selected agreement.</span></span>';
  const unknown = f.document.createElement('article');
  unknown.className = 'v38-item'; unknown.dataset.v38Product = 'legacy';
  unknown.innerHTML = '<span class="v38-item-name">Original legacy product</span>';
  list.append(noTerm, unknown); f.api.apply();
  assert.equal(menu.dataset.vxMenuDesign, 'familiar');
  assert.equal(noTerm.querySelector('.vx-menu-product-summary').querySelector('.v49-item-title').textContent, 'Terms to be confirmed');
  assert.equal(noTerm.querySelector('.vx-menu-product-summary').querySelector('.v49-item-benefit').textContent, 'Review the selected agreement.');
  assert.equal(noTerm.querySelector('.v49-item-term'), null);
  assert.equal(noTerm.querySelector('.v49-item-benefit').textContent, 'Review the selected agreement.');
  assert.equal(unknown.querySelector('.vx-menu-product-info'), null);
  assert.equal(unknown.textContent, 'Original legacy product');
});

test('known stock copy keeps its complete explanation while the original summary node shows compact wording', () => {
  const f = fixture({lateMenu: true}); f.createMenu();
  const n = f.nodes().premium;
  const full = 'Covered mechanical, electrical & high-tech repairs: eligible infotainment, navigation and driver-assistance systems.';
  const originalTerm = 'Term: 72 months · 100,000 miles · $100 deductible';
  n.benefit.textContent = full; n.term.textContent = originalTerm;
  const paymentBefore = n.payment.textContent;
  const dataBefore = JSON.stringify([f.deal, f.structure, f.plan]);
  f.api.apply();
  const summary = n.label.querySelector('.vx-menu-product-summary');
  const body = n.label.querySelector('.vx-menu-product-body');
  assert.ok(summary.querySelector('.v49-item-benefit') === n.benefit);
  assert.equal(n.benefit.textContent, 'Covered mechanical, electrical and high-tech repairs.');
  assert.equal(n.benefit.getAttribute('title'), full);
  assert.equal(body.querySelector('.vx-menu-full-benefit').textContent, full);
  assert.ok(summary.querySelector('.v49-item-term') === n.term);
  assert.equal(n.term.textContent, '72 months · 100,000 miles · $100 deductible');
  assert.equal(n.term.getAttribute('title'), originalTerm);
  assert.equal(n.payment.textContent, paymentBefore);
  assert.equal(JSON.stringify([f.deal, f.structure, f.plan]), dataBefore);
  for (let i = 0; i < 3; i++) f.api.apply();
  assert.equal(body.querySelectorAll('.vx-menu-full-benefit').length, 1);
  assert.equal(body.querySelector('.vx-menu-full-benefit').textContent, full);
  assert.equal(n.benefit.getAttribute('title'), full);
  assert.equal(n.term.getAttribute('title'), originalTerm);
});

test('custom benefit wording and non-prefix term text are retained verbatim', () => {
  const f = fixture({lateMenu: true}); f.createMenu();
  const descriptions = [
    'Covered mechanical, electrical & high-tech repairs: eligible infotainment, navigation and driver-assistance systems. Dealer-specific exclusions apply.',
    'Interior stains & tears, exterior finish; windshield repair only. Replacement is not included.',
    '3 included LOF and tire-rotation visits; see this store agreement.',
  ];
  const terms = ['Plan term: 72 months · 100,000 miles', 'term: 60 months · Unlimited miles', '  Term: 36 months · 3 visits'];
  for (const [index, n] of Object.values(f.nodes()).entries()) {
    n.benefit.textContent = descriptions[index];
    n.benefit.setAttribute('title', 'Manager-provided explanation');
    n.term.textContent = terms[index];
  }
  f.api.apply();
  for (const [index, n] of Object.values(f.nodes()).entries()) {
    const summary = n.label.querySelector('.vx-menu-product-summary');
    assert.ok(summary.querySelector('.v49-item-benefit') === n.benefit);
    assert.equal(n.benefit.textContent, descriptions[index]);
    assert.equal(n.benefit.getAttribute('title'), 'Manager-provided explanation');
    assert.equal(n.label.querySelector('.vx-menu-full-benefit'), null);
    assert.equal(n.term.textContent, terms[index]);
    assert.equal(n.term.getAttribute('title'), null);
  }
});
