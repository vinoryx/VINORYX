'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const projectRoot = path.resolve(__dirname, '..');
const config = require(path.join(projectRoot, 'vercel.json'));
const app = 'https://vinoryx.super-ibex-0147.chatgpt.site';

function route(input, method) {
  const url = new URL(input, 'https://www.vinoryx.app');
  const headers = {};
  for (const rule of config.routes) {
    if (!new RegExp(rule.src).test(url.pathname)) continue;
    if (rule.methods && !rule.methods.includes(method)) continue;
    Object.assign(headers, rule.headers);
    if (!rule.continue) return { status: rule.status, headers };
  }
  throw new Error('No terminal rule for ' + url.pathname);
}

test('public entry paths resolve to fixed canonical destinations', () => {
  const cases = [
    ['/', app + '/app#'], ['/app', app + '/app#'], ['/app/', app + '/app#'],
    ['/index.html', app + '/app#'], ['/candidate/', app + '/app#'],
    ['/signin', app + '/app#'], ['/login/', app + '/app#'],
    ['/admin', app + '/admin#'], ['/owner', app + '/admin#'],
    ['/admin/status/', app + '/admin/status#'], ['/concept', 'https://vinoryx.com/#'],
    ['/showcase/', 'https://vinoryx.com/#'], ['/app/index.html', app + '/app#'],
    ['/candidate/index.html', app + '/app#'], ['/presentation', app + '/app#'],
    ['/manager', app + '/app#'], ['/register', 'https://vinoryx.com/register#'],
    ['/request-access/', 'https://vinoryx.com/register#']
  ];
  for (const method of ['GET', 'HEAD']) {
    for (const [entry, target] of cases) {
      const response = route(entry + '?example=fictional#test', method);
      assert.equal(response.status, 302, entry);
      assert.equal(response.headers.Location, target, entry);
      assert.equal(response.headers['Referrer-Policy'], 'no-referrer');
      assert.equal(response.headers['Cache-Control'], 'private, no-store');
    }
  }
});

test('unhandled pages, downloads, files and API paths have no content route', () => {
  for (const entry of ['/api', '/api/deals', '/manager.js', '/export.zip', '/unknown']) {
    const result = route(entry, 'GET');
    assert.equal(result.status, 404);
    assert.equal(result.headers.Location, undefined);
  }
});

test('writes and request bodies are never forwarded', () => {
  for (const entry of ['/', '/app', '/admin', '/api/deals']) {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
      const result = route(entry, method);
      assert.equal(result.status, 405);
      assert.equal(result.headers.Allow, 'GET, HEAD');
      assert.equal(result.headers.Location, undefined);
    }
  }
});

test('only non-application static content is eligible for deployment', () => {
  const published = fs.readdirSync(path.join(projectRoot, config.outputDirectory));
  assert.deepEqual(published, ['robots.txt']);
  assert.equal(config.framework, null);
  assert.equal(config.buildCommand, '');
  assert.equal(config.installCommand, '');
});
