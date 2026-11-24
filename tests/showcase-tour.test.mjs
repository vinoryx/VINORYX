import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';
import dom from './helpers/admin-dom.cjs';

const file = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = file('protected/showcase.html');

function mount(fetch, requestAnimationFrame = callback => callback()) {
  const document = new dom.Document();
  document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));
  for (const control of document.querySelectorAll('input')) {
    control.value = control.getAttribute('value') || '';
    control.checked = control.hasAttribute('checked');
  }
  for (const select of document.querySelectorAll('select')) {
    const option = select.querySelector('[selected]') || select.querySelector('option');
    select.value = option.getAttribute('value');
  }
  const context = { document, window:{fetch, requestAnimationFrame}, fetch, FormData, URLSearchParams };
  for (const script of ['public/showcase.js','public/showcase-tour.js']) {
    vm.runInNewContext(file(script),context);
  }
  return document;
}

test('the three tour steps use the same fictional vehicle, finance term, coverage and package', () => {
  const doc = mount();
  const id = name => doc.getElementById(name);
  const click = selector => doc.querySelector(selector).click();
  click('[data-open-tab="manager"]');
  assert.equal(id('panel-manager').hidden,false);
  assert.equal(id('panel-present').hidden,true);

  const monthly = id('base-payment').textContent;
  id('loan-term').value = '48';
  id('loan-term').dispatchEvent(new dom.Event('change'));
  assert.notEqual(id('base-payment').textContent,monthly);
  id('demo-years').value = '8';
  id('demo-years').dispatchEvent(new dom.Event('input'));
  id('tab-present').click();
  click('[data-tour-next]');
  assert.match(doc.querySelector('[data-stage-detail]').textContent,/96 months.*100,000/);

  id('tab-menu').click();
  click('[data-package="value"]');
  const price = doc.querySelector('[data-price="value"]').textContent;
  click('[data-present-package]');
  assert.equal(id('panel-present').hidden,false);
  assert.equal(doc.querySelector('[data-stage-title]').textContent,'Value package');
  assert.equal(doc.querySelector('[data-stage-copy]').textContent,'Vehicle service contract');
  assert.ok(doc.querySelector('[data-stage-detail]').textContent.includes(price + ' / month · 48 months'));
  id('tab-present').dispatchEvent(new dom.Event('keydown',{key:'End'}));
  assert.equal(doc.activeElement,id('tab-menu'));
});

test('tour links restore keyboard focus after native fragment navigation', () => {
  const nextFrames = [];
  const doc = mount(undefined, callback => nextFrames.push(callback));
  const link = doc.querySelector('[data-open-tab="manager"]');
  link.dispatchEvent(new dom.Event('click', {ctrlKey:true}));
  assert.equal(nextFrames.length, 0);
  assert.equal(doc.getElementById('panel-manager').hidden, true);

  link.click();
  doc.body.focus();
  assert.equal(nextFrames.length, 1);
  nextFrames.shift()();
  assert.equal(doc.activeElement, doc.getElementById('tab-manager'));
  doc.activeElement.dispatchEvent(new dom.Event('keydown', {key:'ArrowRight'}));
  assert.equal(doc.activeElement, doc.getElementById('tab-present'));
});

test('access inquiry falls back to a native same-origin form and keeps organization optional', () => {
  const doc = mount();
  const form = doc.getElementById('access-form');
  assert.equal(form.getAttribute('action'),'/access-request');
  assert.equal(form.getAttribute('method'),'post');
  for(const name of ['name','email','interest','consent']) assert.ok(form.querySelector('[name="'+name+'"]').hasAttribute('required'));
  for(const name of ['organization','message']) assert.equal(form.querySelector('[name="'+name+'"]').hasAttribute('required'),false);
  assert.equal(form.querySelector('[name="consent"]').value,'yes');
});
