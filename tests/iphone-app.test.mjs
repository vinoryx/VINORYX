import { nativeScreenshotFixture } from './helpers/darwin-screenshot-fixture.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { withIphoneAppHead, iphoneInstallView } from '../lib/iphone-app.mjs';
import { membersView, adminShell } from '../lib/console.mjs';
import { composeHostedProgram } from '../lib/hosted-program.mjs';
import { portal } from '../lib/membership.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const origin = 'https://vinoryx.example.test';
const owner = {id: 'iphone-owner-synthetic', email: 'owner@example.test'};
const member = {id: 'iphone-member-synthetic', email: 'member@example.test'};
const other = {id: 'iphone-other-synthetic', email: 'other@example.test'};
const outsider = {id: 'iphone-outsider-synthetic', email: 'outsider@example.test'};

class D1 {
  constructor() {
    this.raw = new DatabaseSync(':memory:');
    for (const name of readdirSync(new URL('../drizzle/', import.meta.url)).filter(name => /^\d+.*\.sql$/.test(name)).sort()) {
      this.raw.exec(read('drizzle/' + name));
    }
  }
  withSession() { return this; }
  prepare(sql) {
    const db = this.raw;
    return {args: [], bind(...args) { this.args = args; return this; },
      runSync() { return {success: true, meta: {changes: Number(db.prepare(sql).run(...this.args).changes)}}; },
      async run() { return this.runSync(); },
      async first() { return db.prepare(sql).get(...this.args) || null; },
      async all() { return {results: db.prepare(sql).all(...this.args)}; },
    };
  }
  async batch(statements) {
    this.raw.exec('BEGIN IMMEDIATE');
    try { const results = statements.map(statement => statement.runSync()); this.raw.exec('COMMIT'); return results; }
    catch (error) { this.raw.exec('ROLLBACK'); throw error; }
  }
  close() { this.raw.close(); }
}

function fixture(t) {
  const db = new D1(); t.after(() => db.close());
  const env = {DB: db, OWNER_EMAIL: owner.email, BETA_TESTERS: JSON.stringify([
    {name: 'Synthetic Member', email: member.email}, {name: 'Other Tester', email: other.email},
  ])};
  let programReads = 0;
  const program = async () => { programReads++; return new Response('PRIVATE_PROGRAM_BODY'); };
  program.available = () => false; // The guide must work even when no program secret is loaded.
  const call = (path = '/install', {user = owner, method = 'GET'} = {}) => {
    const headers = new Headers();
    if (user) {
      headers.set('oai-authenticated-user-id', user.id);
      headers.set('oai-authenticated-user-email', user.email);
    }
    if (method === 'POST') {
      headers.set('Origin', origin);
      headers.set('Content-Type', 'application/x-www-form-urlencoded');
    }
    return portal(new Request(origin + path, {method, headers}), env, program, 'PRIVATE_SHOWCASE_BODY');
  };
  return {db, call, programReads: () => programReads};
}

function headOf(markup) {
  const match = markup.match(/<head\b[^>]*>([\s\S]*?)<\/head\s*>/i);
  assert.ok(match, 'the page contains a real outer document head');
  return match[1];
}

function assertMobileHead(markup) {
  const head = headOf(markup);
  assert.equal((head.match(/rel=["']manifest["']/gi) || []).length, 1, 'one manifest declaration');
  assert.match(head, /href=["']\/manifest\.webmanifest(?:\?[^"']*)?["']/);
  assert.equal((head.match(/rel=["']apple-touch-icon["']/gi) || []).length, 1, 'one Apple icon');
  assert.match(head, /href=["']\/icons\/vinoryx-180\.png["']/);
  assert.match(head, /name=["']apple-mobile-web-app-capable["'][^>]*content=["']yes["']/i);
  assert.match(head, /name=["']apple-mobile-web-app-title["'][^>]*content=["']VINORYX["']/i);
  assert.equal((head.match(/name=["']viewport["']/gi) || []).length, 1, 'one viewport declaration');
  assert.match(head, /viewport-fit=cover/);
  assert.equal((head.match(/src=["']\/iphone-app\.js(?:\?[^"']*)?["']/g) || []).length, 1, 'one install helper');
  assert.equal((head.match(/href=["']\/iphone-app\.css(?:\?[^"']*)?["']/g) || []).length, 1, 'one mobile stylesheet');
  return head;
}

test('the Home Screen app has stable identity and opens the protected program without account data in its URL', () => {
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(manifest.id, '/app');
  assert.equal(manifest.start_url, '/app');
  assert.equal(manifest.scope, '/', 'admin, members and install pages remain within the app scope');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.name, 'VINORYX');
  assert.ok(Array.isArray(manifest.icons));
  for (const size of [192, 512]) {
    const icon = manifest.icons.find(icon => icon.src === `/icons/vinoryx-${size}.png`);
    assert.ok(icon, `manifest includes a ${size}px icon`);
    assert.equal(icon.sizes, `${size}x${size}`);
    assert.equal(icon.type, 'image/png');
    const bytes = readFileSync(new URL('../public' + icon.src, import.meta.url));
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.equal(bytes.readUInt32BE(16), size);
    assert.equal(bytes.readUInt32BE(20), size);
  }
  assert.doesNotMatch(JSON.stringify(manifest), /(?:token|email|user_id|account_id|invitation|https?:\/\/)/i);
  const appleIcon = readFileSync(new URL('../public/icons/vinoryx-180.png', import.meta.url));
  assert.equal(appleIcon.readUInt32BE(16), 180);
  assert.equal(appleIcon.readUInt32BE(20), 180);
});

test('head injection is idempotent and preserves existing document content and script literals', () => {
  const original = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Existing title</title></head><body><main id="retained">Existing application</main><script>const popup="<head>Popup head</head><body>Popup body</body>";const marker="$& $1";</script></body></html>';
  const once = withIphoneAppHead(original), twice = withIphoneAppHead(once);
  assertMobileHead(once);
  assertMobileHead(twice);
  assert.equal(twice, once, 'a second call must not accumulate metadata or scripts');
  assert.equal(once.slice(once.indexOf('<body>')), original.slice(original.indexOf('<body>')));
  assert.ok(headOf(once).includes('<title>Existing title</title>'));
  assert.equal((once.match(/<html\b/gi) || []).length, 1);
});

test('head injection ignores head tags and viewport examples inside existing scripts and comments', () => {
  const literal = '<script>const popup="</head><body>Popup</body>";const example=\'<meta name="viewport" content="example">\';</script>';
  const comment = '<!-- example: </head><meta name="viewport" content="comment"> -->';
  const original = '<html><head>' + literal + comment + '<meta name="viewport" content="width=device-width"></head><body>Keep me</body></html>';
  const markup = withIphoneAppHead(original);
  assert.ok(markup.includes(literal));
  assert.ok(markup.includes(comment));
  const installed = markup.indexOf('<meta name="vinoryx-mobile-release"');
  assert.ok(installed > markup.indexOf(comment) + comment.length, 'metadata is outside the embedded examples');
  assert.ok(installed < markup.lastIndexOf('</head>'), 'metadata is inside the actual outer head');
  assert.ok(markup.endsWith('</head><body>Keep me</body></html>'));
});

test('member console and owner console emit the same install metadata in their outer head', () => {
  for (const markup of [
    membersView({user: null, status: 'none', owner: false}),
    membersView({user: member, status: 'approved', owner: false}),
    adminShell('<main id="synthetic-owner-content">Owner controls</main>'),
  ]) assertMobileHead(markup);
});

const darwinTotalsFixture = String.raw`const fixtureFinanceFields=[['payment',/current\s+payment|payment/i]];function fixtureFooter(table){return table.total.words.filter(w=>w.x>table.nameRight);}`;
function protectedProgramFixture() {
  const source = '<!doctype html><html><head><meta name="vinoryx-build" content="R5.10.9 / 2026-11-18"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main>Existing protected program</main>' +
    '<script id="native-fixture">const namespace="__VINORYX_ACCOUNT_NAMESPACE__";function openManager(){v38Manager=window.open(\'\',\'Group1VFIManagerV38\',\'width=1080,height=850,resizable=yes,scrollbars=yes\');}' +
    darwinTotalsFixture + nativeScreenshotFixture + 'function hasDeal(){const realProduct=(v34Deal.products||[]).some(p=>!(p.vxOneCarePlaceholder===true&& !p.price));return realProduct;}' +
    'async function reader(worker,canvas,ocr,words,lines){let table=v59FindTable(lines,canvas.width,canvas.height),read=v58ExtractDeal(ocr,words,lines,table);return read;}</script>' +
    '<script id="vxDealerIdentityIntegration">function bundledDirectory() {return {stores:[],regions:{}};}function commit(token){const captured = captures.get(token);return captured;}</script>' +
    '<script id="vxSaleDesignationIntegration">(function(){function mount(){\n}\nconst render=v38RenderManager;})();</script></body></html>';
  const names = ['queueManager', 'queueEmbedded', 'accountStorage', 'storeDirectory', 'managerTabs', 'protectionDefaults', 'productKnowledge', 'maintenancePresentation', 'protectionTaxRules', 'protectionTax', 'vehicleWorkflow', 'vinCapture', 'customerPersonalization', 'group1Logo', 'dealershipBranding', 'dealershipWorkflow', 'usedCoverage', 'vehiclePhoto', 'vehiclePhotoLibrary', 'vehiclePhotoResolver', 'vehiclePhotoBlend', 'openingCover', 'presentationHeader', 'customerTheme', 'customerWindow', 'controllerMain', 'managerLayout'];
  return {source, options: Object.fromEntries(names.map(name => [name, `/* synthetic ${name} */`]))};
}

test('raw protected app composition includes metadata without changing owner scope or account isolation', () => {
  const {source, options} = protectedProgramFixture();
  for (const ownerRole of [false, true]) {
    const markup = composeHostedProgram(source, {...options, owner: ownerRole});
    assertMobileHead(markup);
    assert.ok(markup.includes('__VINORYX_ACCOUNT_NAMESPACE__'), 'normal per-account substitution remains required');
    assert.ok(markup.includes('<main>Existing protected program</main>'));
    assert.ok(markup.includes('id="vxQueueAlertIntegration"'));
    assert.ok(markup.includes('globalThis.VXWorkspaceRole="'+(ownerRole ? 'owner' : 'member')+'"'));
    assert.equal(markup.includes('id="vxOwnerWorkspaceReady"'), ownerRole);
    assert.ok(markup.endsWith('</body>\n</html>\n'));
  }
});

test('install instructions keep the normal guest, member and owner authorization boundary', async t => {
  const {call, programReads} = fixture(t);
  for (const user of [null, outsider]) {
    const response = await call('/install', {user});
    assert.equal(response.status, user ? 403 : 401);
    const markup = await response.text();
    assert.doesNotMatch(markup, /PRIVATE_PROGRAM_BODY|PRIVATE_SHOWCASE_BODY/);
    assert.match(response.headers.get('cache-control'), /private.*no-store/);
    assert.equal(response.headers.get('cdn-cache-control'), 'no-store');
  }
  for (const user of [owner, member]) {
    const response = await call('/install', {user});
    assert.equal(response.status, 200);
    const markup = await response.text();
    assertMobileHead(markup);
    assert.match(markup, /Windows or Mac/);
    assert.match(markup, /iPhone or iPad/);
    assert.match(markup, /Android/);
    assert.match(markup, /Add to Home Screen/);
    assert.match(markup, /Install page as app/);
    assert.match(markup, /id="vxPromptInstall" hidden/);
    assert.match(markup, /href=["']\/app["']/);
    assert.match(response.headers.get('cache-control'), /private.*no-store/);
    assert.equal(response.headers.get('cdn-cache-control'), 'no-store');
    assert.match(response.headers.get('vary'), /oai-authenticated-user-id/);
    assert.doesNotMatch(markup, /PRIVATE_PROGRAM_BODY|PRIVATE_SHOWCASE_BODY/);
  }
  assert.equal(programReads(), 0, 'reading install instructions never decrypts or loads the application');
  assert.equal((await call('/admin', {user: member})).status, 403);
});

test('the install route does not restore paused memberships or admit a second identity for a listed email', async t => {
  const {db, call, programReads} = fixture(t);
  assert.equal((await call('/install', {user: member})).status, 200);
  assert.equal((await call('/install', {user: {...member, id: 'iphone-different-id'}})).status, 403);
  db.raw.prepare("UPDATE memberships SET status = 'revoked' WHERE user_id = ?").run(member.id);
  for (const method of ['GET', 'HEAD']) {
    assert.equal((await call('/install', {user: member, method})).status, 403);
    assert.equal((await call('/app', {user: member, method})).status, 403);
  }
  assert.equal(programReads(), 0);
});

test('install supports only read methods and HEAD cannot enroll an unbound member', async t => {
  const {db, call} = fixture(t);
  assert.equal((await call('/install', {user: member, method: 'HEAD'})).status, 403);
  assert.equal(db.raw.prepare('SELECT COUNT(*) AS n FROM memberships').get().n, 0);
  assert.equal((await call('/install', {user: member})).status, 200);
  const head = await call('/install', {user: member, method: 'HEAD'});
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  for (const method of ['POST', 'PUT', 'DELETE']) {
    const response = await call('/install', {method});
    assert.equal(response.status, 405);
    assert.equal(response.headers.get('allow'), 'GET, HEAD');
  }
});

test('install helpers do not add offline or personalized response caching', () => {
  const client = read('public/iphone-app.js');
  assert.doesNotMatch(client, /serviceWorker\s*\.\s*register\s*\(|caches\s*\.\s*(?:open|match|put|add|addAll)\s*\(|indexedDB\s*\.\s*open\s*\(/);
  assert.doesNotMatch(read('public/manifest.webmanifest'), /(?:user_id|account_id|email|token)/i);
  for (const ownerRole of [false, true]) {
    const markup = iphoneInstallView({owner: ownerRole});
    assertMobileHead(markup);
    assert.doesNotMatch(markup, /(?:owner|member)@example\.test|iphone-owner-synthetic|iphone-member-synthetic/);
    assert.doesNotMatch(markup, /<form\b[^>]*action=["']\/admin\/people/i);
  }
});


test('the public showcase points to the protected guide and sign-in returns to the requested page', async t => {
  const actualShowcase = read('protected/showcase.html');
  assert.match(actualShowcase, /<a href="\/install">Open the app installation guide<\/a>/);
  const {call, programReads} = fixture(t);
  const installGuest = await call('/install', {user:null});
  assert.equal(installGuest.status, 401);
  const installText = await installGuest.text();
  assert.match(installText, /<h2>Sign in to add VINORYX<\/h2>/);
  assert.match(installText, /After sign-in, the guide opens/);
  assert.match(installText, /href="\/signin-with-chatgpt\?return_to=%2Finstall"/);
  const homeGuest = await call('/', {user:null});
  const homeText = await homeGuest.text();
  assert.match(homeText, /<h2>Member sign in<\/h2>/);
  assert.match(homeText, /href="\/signin-with-chatgpt\?return_to=%2Fapp"/);
  assert.equal(programReads(), 0);
});
