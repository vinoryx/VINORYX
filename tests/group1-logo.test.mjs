import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {Document} from './helpers/admin-dom.cjs';

const source = readFileSync(new URL('../lib/group1-logo.js', import.meta.url), 'utf8');
const ink = [236/255,91/255,85/255];

function fixture() {
  const document = new Document();
  document.createElementNS = (_namespace, tag) => document.createElement(tag);
  const context = createContext({document});
  runInContext(source,context);
  return {document,api:context.VXGroup1Logo};
}

function alphaFor(filter, name, rgba) {
  const row = filter.querySelector('[result="'+name+'"]').getAttribute('values').trim().split(/\s+/).map(Number).slice(15);
  return Math.max(0,Math.min(1,row.reduce((value,c,index)=>value+c*(index===4?1:rgba[index]),0)));
}

test('white backing disappears while black and approved red keep their full coverage',()=>{
  const f=fixture(), filter=f.api.createFilter(f.document,'clear');
  for (const [rgb,black,red] of [[[1,1,1],0,0],[[0,0,0],1,0],[ink,0,1]]) {
    assert.ok(Math.abs(alphaFor(filter,'blackCoverage',[...rgb,1])-black)<1e-12);
    assert.ok(Math.abs(alphaFor(filter,'redCoverage',[...rgb,1])-red)<1e-12);
  }
  assert.equal(filter.querySelector('[result="blackInk"]').getAttribute('flood-color'),'#000000');
  assert.equal(filter.querySelector('[result="redInk"]').getAttribute('flood-color'),'#ec5b55');
  assert.equal(filter.children.at(-1).getAttribute('in2'),'SourceAlpha');
});

test('antialiased edge coverage is recovered without retaining white-matte RGB',()=>{
  const f=fixture(), filter=f.api.createFilter(f.document,'clear');
  for (const coverage of [.05,.2,.5,.8,.95]) {
    const blackEdge=[1-coverage,1-coverage,1-coverage,1];
    const redEdge=[...ink.map(channel=>1-coverage+coverage*channel),1];
    assert.ok(Math.abs(alphaFor(filter,'blackCoverage',blackEdge)-coverage)<1e-12);
    assert.ok(alphaFor(filter,'redCoverage',blackEdge)<1e-12);
    assert.ok(Math.abs(alphaFor(filter,'redCoverage',redEdge)-coverage)<1e-12);
    assert.ok(alphaFor(filter,'blackCoverage',redEdge)<1e-12);
  }
  // Constant original-ink floods are composited through the masks, rather than
  // retaining the light source edge color after reducing its alpha.
  assert.equal(filter.querySelector('[result="redGlyphs"]').getAttribute('in'),'redInk');
  assert.equal(filter.querySelector('[result="redGlyphs"]').getAttribute('in2'),'redCoverage');
});

test('a self-contained cloned host owns one clear filter, with white glyphs only on dark standby',()=>{
  const f=fixture(), host=f.document.createElement('section');f.document.body.appendChild(host);
  f.api.install(f.document,host,'standby',true);f.api.install(f.document,host,'standby',true);
  assert.equal(host.querySelectorAll('#standby').length,1);
  const effects=host.querySelector('[data-vx-group1-effects]');
  assert.equal(effects.getAttribute('aria-hidden'),'true');
  assert.equal(effects.getAttribute('width'),'0');
  assert.equal(host.querySelector('[result="blackInk"]').getAttribute('flood-color'),'#ffffff');
  assert.equal(host.querySelector('[result="redInk"]').getAttribute('flood-color'),'#ec5b55');
  assert.equal(host.querySelector('#standby').getAttribute('color-interpolation-filters'),'sRGB');
});
