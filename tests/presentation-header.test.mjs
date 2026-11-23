import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {Document} from './helpers/admin-dom.cjs';

const coverSource = readFileSync(new URL('../lib/group1-logo.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../lib/opening-cover.js', import.meta.url), 'utf8');
const headerSource = readFileSync(new URL('../lib/presentation-header.js', import.meta.url), 'utf8');
const LOGO = 'data:image/png;base64,iVBORw0KGgo=';
const VIN = '1HGCM82633A004352';

// These compact samples retain the actual native renderers' two coordinate
// systems, legacy top rows, earliest title, graph lanes and reveal wrappers.
const nativeMarkup = '<rect data-body="background" width="13.333333" height="7.5" fill="#fff"/>' +
  '<rect data-legacy="strip" x="0" y="0" width="13.333333" height=".055" fill="#e21c3a"/>' +
  '<image data-legacy="logo" x=".50" y=".20" width="1.48" height=".359" href="' + LOGO + '"/>' +
  '<foreignObject data-legacy="descriptor" x="1.99" y=".31" width="3.4" height=".30"><div>AUTOMOTIVE / VIRTUAL F&amp;I</div></foreignObject>' +
  '<foreignObject data-legacy="section" x=".53" y=".88" width="6.8" height=".22"><div>02 / YOUR COVERAGE</div></foreignObject>' +
  '<g data-vx-customer-binding="BIND_header"><foreignObject data-legacy="identity" x="8.5" y=".88" width="4.3" height=".22"><div>Old customer · 2022 Jeep Grand Cherokee L Limited</div></foreignObject></g>' +
  '<rect data-legacy="divider" x=".53" y="1.17" width="12.2" height=".009" fill="#dfe7ee"/>' +
  '<foreignObject data-body="earliest-title" x=".56" y="1.20" width="11.5" height=".70"><div>Protection for the road ahead</div></foreignObject>' +
  '<g data-body="reveal" class="v54-roll" style="animation:v54roll .32s both"><rect x=".57" y="2.20" width="8.35" height=".435"/><text x=".72" y="2.49">Service contract</text></g>' +
  '<line data-body="footer" x1=".55" y1="6.92" x2="7" y2="6.92" stroke="#e21c3a"/>';
const coverageMarkup = '<style>.v32-new{animation:v32draw .7s both}.v54-roll{animation:v54roll .32s both}</style>' +
  '<defs><clipPath id="coverage-lane"><rect x="970" y="135" width="560" height="312"/></clipPath></defs>' +
  '<rect data-body="background" width="1600" height="900" fill="#fff"/>' +
  '<rect data-legacy="strip" width="1600" height="7" fill="#e21c3a"/>' +
  '<image data-legacy="logo" x="60" y="21" width="140" height="34" href="' + LOGO + '"/>' +
  '<text data-legacy="descriptor" x="216" y="49" font-size="14">YOUR OWNERSHIP EXPERIENCE</text>' +
  '<text data-legacy="title" x="64" y="105" font-size="43">Coverage at a glance</text>' +
  '<text data-legacy="vehicle" x="1530" y="53" font-size="19">2022 Jeep Grand Cherokee L Limited</text>' +
  '<text data-vx-customer-name="overview" data-legacy="identity" x="1530" y="82" font-size="16">Old customer</text>' +
  '<rect data-body="factory-card" x="64" y="140" width="268" height="103" fill="#f1f6ff"/>' +
  '<text data-body="factory-limit" x="81" y="198" font-size="21">3 years</text>' +
  '<text data-body="timeline-heading" x="970" y="149" font-size="16">YOUR COVERAGE TIMELINE</text>' +
  '<g data-body="graph" data-vx-time-row="0" data-vx-factory-status="active"><text x="970" y="205">Basic / bumper-to-bumper</text><line class="v32-new" x1="970" y1="217" x2="1530" y2="217" stroke="#90a3b7" stroke-width="8"/></g>' +
  '<g data-body="reveal" class="v54-roll"><rect x="64" y="546" width="404" height="88"/><text x="266" y="568">ResistAll</text></g>' +
  '<text data-body="timeline-note" x="970" y="434" font-size="12">Coverage differs by agreement; either limit may end coverage.</text>' +
  '<line data-body="footer" x1="64" y1="869" x2="888" y2="869" stroke="#e1e7ed"/>';
function productMarkup(kind) {
  const catalog = kind === 'catalog';
  return '<rect data-body="background" width="13.333333" height="7.5" fill="#fff"/>' +
    '<rect data-legacy="strip" width="13.333333" height=".055" fill="#e21c3a"/>' +
    '<image data-legacy="logo" x=".50" y=".20" width="1.48" height=".359" href="' + LOGO + '"/>' +
    '<text data-legacy="descriptor" x="2.04" y=".46">AUTOMOTIVE / VIRTUAL F&amp;I</text>' +
    '<rect data-legacy="divider" x=".53" y=".79" width="12.27" height=".012" fill="#dfe7ee"/>' +
    '<text data-legacy="section" x=".54" y="' + (catalog ? '1.08' : '1.11') + '">04 / CUSTOM COVERAGE OPTION</text>' +
    '<text data-vx-customer-name="fallback" data-legacy="identity" x="12.78" y=".49">Prepared for: Old customer</text>' +
    '<text data-body="product-title" x=".54" y="' + (catalog ? '1.61' : '1.68') + '" font-size=".43">' + (catalog ? 'Your coverage options.' : 'Your Premium Wrap') + '</text>' +
    '<g data-body="product-rows"><rect x=".57" y="2.2" width="8.35" height=".435"/><text x=".72" y="2.49">1Care · 36 months · Unlimited miles</text></g>' +
    '<text data-body="disclaimer" x=".55" y="6.72">Agreement terms apply.</text>';
}
function snapshot(node) {
  return {tag:node.tagName,attrs:{...node.attrs},data:{...node.dataset},text:node._text,children:node.children.map(snapshot)};
}
function fixture({index = 1, introOnly = false, form = {}} = {}) {
  const document = new Document();
  document.createElementNS = (_namespace, tag) => document.createElement(tag);
  const create = document.createElement.bind(document);
  document.createElement = tag => {
    const node = create(tag);
    if (tag === 'canvas') node.getContext = () => ({font:'',measureText(value) {return {width:String(value).length * (parseFloat(this.font.split(' ')[1]) || 16) * .56};}});
    return node;
  };
  document.body.innerHTML = '<img class="vx-group1-logo" src="' + LOGO + '"><div id="liveSlideFrame"></div><section id="v34Menu"><h1>Existing customer menu</h1><button>Accept package</button></section>';
  const frame = document.getElementById('liveSlideFrame'), menu = document.getElementById('v34Menu');
  const steps = [
    {label:'Welcome',xml:'BIND_welcome_customer',introOnly},
    {label:'Your protection',xml:'native'},
    {label:'Factory coverage',xml:'coverage'},
    {label:'Certified coverage',xml:'cpo'},
    {label:'Included limited powertrain',xml:'jma'},
    {label:'Coverage options',kind:'catalog'},
    {label:'Additional product',kind:'custom'}
  ];
  const initial = {customer:'Alex Morgan',coBuyer:'',year:'2022',make:'Jeep',model:'Grand Cherokee L',trim:'Limited',manager:'Christopher Craig',vin:VIN,stock:'A',darwinDealNumber:'100',...form};
  const calls = {native:[],catalog:[],custom:[],sets:0,menu:0,manager:0};
  const originals = [];
  const build = kind => {
    const svg = document.createElementNS('', 'svg');
    svg.setAttribute('class','live-svg');
    const overview = ['coverage','cpo','jma'].includes(kind);
    svg.setAttribute('viewBox',overview ? '0 0 1600 900' : '0 0 13.333333 7.5');
    svg.innerHTML = overview ? coverageMarkup : ['catalog','custom'].includes(kind) ? productMarkup(kind) : nativeMarkup;
    if (kind === 'jma') {
      const group = document.createElementNS('', 'g'); group.dataset.body = 'jma'; group.dataset.vxJmaIncluded = 'true';
      group.innerHTML = '<rect x="960" y="135" width="590" height="312" fill="#fff"/><text x="970" y="153">INCLUDED DEALER COVERAGE</text><text x="970" y="180">JM&amp;A limited powertrain · $0</text>';
      svg.appendChild(group);
    }
    if (kind === 'cpo') {
      const group = document.createElementNS('', 'g'); group.dataset.body = 'cpo';
      group.innerHTML = '<text x="64" y="303" font-size="29">Your included certified coverage</text><text x="64" y="449">Confirmed certificate limits</text>';
      svg.appendChild(group);
    }
    originals.push({svg,kind,bodies:svg.querySelectorAll('[data-body]').map(node => ({node,before:snapshot(node)})),style:svg.querySelector('style'),defs:svg.querySelector('defs')});
    return svg;
  };
  let epoch = 1, context;
  context = createContext({document,console,
    state:{form:{...initial}},v34Deal:{facts:{...initial}},
    liveState:{f:{...initial},c:{manager:initial.manager},index,steps,vxDealEpoch:1},
    VXDealSession:{get epoch() {return epoch;}},
    VXCustomerPersonalization:{identity() {return {names:[context.state.form.customer,context.state.form.coBuyer].filter(Boolean).join(' & ')};}},
    canonicalMakeDisplay:value => String(value || '').trim(),canonicalModel:value => String(value || '').trim(),canonicalTrim:value => String(value || '').trim(),
    liveRenderSlide(xml,...args) {calls.native.push({xml,args,receiver:this});return build(xml);},
    v21RenderCatalogSlide(step,...args) {calls.catalog.push({step,args,receiver:this});return build('catalog');},
    v21RenderCustomProductSlide(step,...args) {calls.custom.push({step,args,receiver:this});return build('custom');},
    v38RenderMenu() {calls.menu++;return menu;},
    v38RenderManager() {calls.manager++;return 'manager';},
    v41SetContact(key,value) {context.state.form[key]=value;context.v34Deal.facts[key]=value;return 'contact';},
    v46LiveSetInput({key,value}) {context.state.form[key]=value;context.v34Deal.facts[key]=value;return true;},
    liveSetStep(next) {
      calls.sets++; context.liveState.index=next; const step=context.liveState.steps[next];
      const svg=step.kind==='catalog' ? context.v21RenderCatalogSlide(step) : step.kind==='custom' ? context.v21RenderCustomProductSlide(step) : context.liveRenderSlide(step.xml);
      frame.replaceChildren(svg);return 'step';
    }
  });
  runInContext(coverSource,context); runInContext(headerSource,context);
  return {document,frame,menu,context,calls,originals,build,api:context.VXPresentationHeader,
    launch() {return context.liveSetStep(context.liveState.index);},nextEpoch() {epoch++;},
    field(key) {return frame.querySelector('[data-vx-cover-field="'+key+'"]');}
  };
}
function assertBodiesUnchanged(original) {
  for (const {node,before} of original.bodies) {
    assert.ok(node.isConnected, original.kind + ': ' + node.dataset.body + ' remains mounted');
    assert.deepEqual(snapshot(node),before,original.kind + ': ' + node.dataset.body + ' is unchanged');
  }
}

test('opening, ordinary, coverage, CPO, JM&A, catalog and custom slides share the approved header identity and geometry', () => {
  const f = fixture();
  for (let index=0;index<f.context.liveState.steps.length;index++) {
    assert.equal(f.context.liveSetStep(index),'step');
    const svg=f.frame.querySelector('svg'), header=svg.querySelector('[data-vx-presentation-header]');
    assert.equal(svg.querySelectorAll('[data-vx-presentation-header]').length,1,index);
    assert.equal(f.frame.classList.contains('vx-shared-header'),true,index);
    assert.equal(f.field('customer').textContent,'Alex Morgan');
    assert.equal(f.field('customer').getAttribute('x'),'1287');
    assert.equal(f.field('customer').getAttribute('y'),'61');
    assert.equal(f.field('customer').getAttribute('font-weight'),'700');
    assert.equal(f.field('header-vehicle').textContent,'2022 Jeep Grand Cherokee L');
    assert.equal(f.field('header-vehicle').getAttribute('y'),'100');
    assert.equal(header.querySelector('image').getAttribute('href'),LOGO);
    assert.equal(header.querySelector('image').getAttribute('width'),'164');
    assert.equal(header.getAttribute('transform'),[1,5,6].includes(index) ? 'scale(0.008333333333333333)' : null);
    assert.equal(svg.querySelectorAll('[data-legacy]').length,0,index);
  }
  assert.equal(f.calls.native.length,4);assert.equal(f.calls.catalog.length,1);assert.equal(f.calls.custom.length,1);
});

test('native header removal preserves the earliest title at 1.20 inches, footer, background and reveal nodes', () => {
  const f=fixture();f.launch(); const original=f.originals.at(-1);
  assert.equal(f.frame.querySelector('svg'),original.svg,'renderer returns the same native SVG');
  assertBodiesUnchanged(original);
  assert.equal(f.frame.querySelector('[data-body="earliest-title"]').getAttribute('y'),'1.20');
  assert.equal(f.frame.querySelector('[data-vx-customer-binding="BIND_header"]'),null);
  assert.doesNotMatch(f.frame.textContent,/Old customer|02 \/ YOUR COVERAGE/);
});

test('coverage, CPO and included limited warranty retain exact graph/card coordinates and animation wrappers', () => {
  const f=fixture();
  for (const index of [2,3,4]) {
    f.context.liveSetStep(index);const original=f.originals.at(-1);
    assertBodiesUnchanged(original);
    assert.equal(f.field('section').textContent,'Coverage at a glance');
    assert.equal(f.field('section').getAttribute('y'),'121');
    assert.equal(f.field('section').getAttribute('font-size'),'24.00');
    assert.equal(f.frame.textContent.match(/Coverage at a glance/g).length,1);
    assert.equal(f.frame.querySelector('[data-body="factory-card"]').getAttribute('y'),'140');
    assert.equal(f.frame.querySelector('[data-body="timeline-note"]').getAttribute('y'),'434');
    assert.equal(f.frame.querySelector('style'),original.style);
    assert.equal(f.frame.querySelector('defs'),original.defs);
    assert.equal(f.frame.querySelector('[data-body="reveal"]').classList.contains('v54-roll'),true);
    if(index===4) assert.equal(f.frame.querySelector('[data-body="jma"] rect').getAttribute('y'),'135');
  }
});

test('catalog and custom old section labels and Prepared for identities are removed without changing product content', () => {
  const f=fixture();
  for(const index of [5,6]) {
    f.context.liveSetStep(index);assertBodiesUnchanged(f.originals.at(-1));
    assert.doesNotMatch(f.frame.textContent,/Prepared for|Old customer|04 \/ CUSTOM COVERAGE OPTION/);
    assert.equal(f.frame.querySelector('[data-vx-customer-name="fallback"]'),null);
    assert.equal(f.frame.querySelector('[data-body="product-title"]').textContent,index===5 ? 'Your coverage options.' : 'Your Premium Wrap');
    assert.ok(f.frame.querySelector('[data-body="product-rows"]').textContent.includes('1Care'));
  }
});

test('renderer wrappers preserve receiver, arguments and the native returned SVG', () => {
  const f=fixture(), receiver={source:'caller'};
  for(const [name,arg,log] of [
    ['liveRenderSlide','native','native'],
    ['v21RenderCatalogSlide',{kind:'catalog'},'catalog'],
    ['v21RenderCustomProductSlide',{kind:'custom'},'custom']
  ]) {
    const result=f.context[name].call(receiver,arg,'optional',7);
    assert.equal(result,f.originals.at(-1).svg);
    assert.equal(f.calls[log].at(-1).receiver,receiver);
    assert.deepEqual(f.calls[log].at(-1).args,['optional',7]);
  }
});

test('applying the shared header repeatedly and reloading its integration preserves one header and existing body nodes', () => {
  const f=fixture({index:2});f.launch();const svg=f.frame.querySelector('svg'), header=svg.querySelector('[data-vx-presentation-header]'), before=snapshot(svg);
  for(let i=0;i<4;i++) assert.equal(f.api.apply(svg),svg);
  runInContext(headerSource,f.context);f.api.refresh();
  assert.equal(svg.querySelectorAll('[data-vx-presentation-header]').length,1);
  assert.equal(svg.querySelector('[data-vx-presentation-header]'),header);
  assert.deepEqual(snapshot(svg),before);
  assert.equal(f.calls.sets,1);assert.equal(f.calls.native.length,1);
});

test('long customer/co-buyer names and deliberate clearing update retained header nodes without advancing or rerendering', () => {
  const f=fixture({index:2});f.launch();const svg=f.frame.querySelector('svg'),name=f.field('customer'),header=svg.querySelector('[data-vx-presentation-header]');
  assert.equal(f.context.v41SetContact('customer','Alexandra Montgomery'),'contact');
  assert.equal(f.context.v41SetContact('coBuyer','Christopher Huntington-Smythe'),'contact');
  assert.equal(name.textContent,'Alexandra Montgomery & Christopher Huntington-Smythe');
  assert.ok(Number(name.getAttribute('font-size'))<34,'long names fit within their header column');
  f.context.v46LiveSetInput({key:'customer',value:''});f.context.v46LiveSetInput({key:'coBuyer',value:''});
  assert.equal(name.textContent,'');
  assert.equal(f.field('customer'),name);assert.equal(f.frame.querySelector('svg'),svg);
  assert.equal(svg.querySelector('[data-vx-presentation-header]'),header);
  assert.equal(f.context.liveState.index,2);assert.equal(f.calls.sets,1);assert.equal(f.calls.native.length,1);
});

test('stale or conflicting deal identity clears shared customer/vehicle fields on every non-opening renderer', () => {
  for(const index of [1,2,5,6]) for(const change of ['epoch','vin']) {
    const f=fixture({index});f.launch();
    if(change==='epoch') f.nextEpoch();else f.context.v34Deal.facts.vin='1M8GDM9AXKP042788';
    f.context.state.form.customer='Next Buyer';f.context.v34Deal.facts.customer='Next Buyer';
    assert.equal(f.context.v38RenderManager(),'manager');
    assert.equal(f.field('customer').textContent,'',index+':'+change);
    assert.equal(f.field('header-vehicle').textContent,'',index+':'+change);
    assert.doesNotMatch(f.frame.querySelector('[data-vx-presentation-header]').textContent,/Alex Morgan|Next Buyer|Jeep/);
    assert.equal(f.calls.sets,1);
  }
});

test('refreshing through menu rendering leaves the customer menu and current slide body intact', () => {
  const f=fixture({index:4});f.launch();const menuBefore=snapshot(f.menu), svg=f.frame.querySelector('svg');
  f.context.state.form.customer='Corrected Customer';
  assert.equal(f.context.v38RenderMenu(),f.menu);
  assert.equal(f.field('customer').textContent,'Corrected Customer');
  assert.deepEqual(snapshot(f.menu),menuBefore);
  assert.equal(f.menu.querySelector('[data-vx-presentation-header]'),null);
  assert.equal(f.frame.querySelector('svg'),svg);assertBodiesUnchanged(f.originals.at(-1));
  assert.equal(f.calls.menu,1);assert.equal(f.calls.sets,1);
});

test('unknown canvas formats retain their native headers instead of receiving a wrongly scaled shared header', () => {
  const f=fixture();
  for(const viewBox of ['0 0 800 600','5 0 1600 900','0 0 0 900','invalid']) {
    const svg=f.build('native');svg.setAttribute('viewBox',viewBox);const before=snapshot(svg);
    assert.equal(f.api.apply(svg),svg);assert.deepEqual(snapshot(svg),before,viewBox);
  }
  assert.equal(f.api.apply(null),null);
});

test('coverage keeps the native paired cards, full benefits and all six timed and mileage reveal groups', () => {
  const f = fixture(), svg = f.build('coverage'), ns = 'http://www.w3.org/2000/svg';
  const rows = f.document.createElementNS(ns,'g'), graph = svg.querySelector('[data-body="graph"]');
  const names = ['ResistAll Combo','GAP','Tire and Wheel','Key','Dent and Ding','1Care'];
  rows.innerHTML = names.map((name,i) => {
    const x = i % 2 ? 484 : 64, y = 546 + Math.floor(i/2) * 92;
    return '<g class="v54-roll"><rect x="'+x+'" y="'+y+'" width="404" height="88" fill="#f1f6ff"/>'+
      '<path data-vx-product-accent="p'+i+'"/><g style="font-family:Segoe UI,Arial,sans-serif">'+
      '<g aria-label="'+name+'"><title>'+name+'</title><text>'+name+'</text></g>'+
      '<g data-vx-term-text="p'+i+'"><text>36 months</text></g><g data-vx-product-description="p'+i+'" aria-label="The full approved benefit wording.">'+
      '<title>The full approved benefit wording.</title><text>The full approved</text><text>benefit wording.</text></g></g></g>';
  }).join('');
  svg.append(rows);
  for (const axis of ['time','mile']) {
    for (let stage=0; stage<3; stage++) {
      const lane = f.document.createElementNS(ns,'g');
      lane.setAttribute('data-vx-'+axis+'-row',String(stage));
      lane.setAttribute('class',stage===2?'v32-new':'v32-row');
      lane.innerHTML='<path data-vx-'+axis+'-vsc="extension" d="M0 0 L30 0"/>';
      graph.append(lane);
    }
  }
  const originalRows = snapshot(rows), originalGraph = snapshot(graph);
  f.api.apply(svg);
  assert.deepEqual(snapshot(rows),originalRows);
  assert.deepEqual(snapshot(graph),originalGraph);
  assert.deepEqual(rows.querySelectorAll('rect').map(rect=>rect.getAttribute('x')),['64','484','64','484','64','484']);
  assert.equal(rows.querySelectorAll('.v54-roll').length,6);
  assert.equal(graph.querySelectorAll('[data-vx-time-row].v32-new,[data-vx-mile-row].v32-new').length,2);
  assert.equal(rows.querySelector('[data-vx-product-description="p0"]').querySelectorAll('text').length,2);
});

test('catalog and individual product artwork carry rounded surfaces and inset accents in native slide units', () => {
  const f = fixture(), svg = f.build('catalog'), ns = 'http://www.w3.org/2000/svg';
  for (const attrs of [
    {x:'.57',y:'2.2',width:'8.35',height:'.435',fill:'#f0f3f7'},
    {x:'.57',y:'2.2',width:'.055',height:'.435',fill:'#c91e39'}
  ]) {
    const rect = f.document.createElementNS(ns,'rect');
    for (const [key,value] of Object.entries(attrs)) rect.setAttribute(key,value);
    svg.appendChild(rect);
  }
  const [panel,accent] = Array.from(svg.children).slice(-2);
  f.api.apply(svg,true);
  assert.ok(panel.hasAttribute('data-vx-product-card'));
  assert.equal(panel.getAttribute('rx'),panel.getAttribute('ry'));
  assert.ok(Number(panel.getAttribute('rx')) > .1 && Number(panel.getAttribute('rx')) < .2);
  assert.ok(Number(accent.getAttribute('y')) > Number(panel.getAttribute('y')));
  assert.ok(Number(accent.getAttribute('height')) < Number(panel.getAttribute('height')));
  assert.ok(Number(accent.getAttribute('rx')) > 0);
});
