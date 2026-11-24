import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/manager-command.js';

const {referenceSlides} = globalThis.VXManagerCommand;
const step = (label, view, content = '') => ({label, xml: '<svg data-v32-view="' + view + '">' + content + '</svg>'});

test('quick references target the final existing reveals without rebuilding the deck', () => {
  const deck = [
    step('Welcome', 'opening'),
    step('Factory warranties · Basic', 'factory'),
    step('Factory warranties · Powertrain', 'factory'),
    step('Factory warranties · High-tech', 'factory'),
    step('Premium Wrap', 'package', 'Coverage at a glance'),
    step('Premium Wrap', 'package', 'Coverage at a glance'),
    step('Premium Wrap · 1Care', 'package', 'Coverage at a glance'),
  ];
  const before = structuredClone(deck);
  assert.deepEqual(referenceSlides(deck), {coverage: 6, disclosure: 3});
  assert.deepEqual(deck, before);
});

test('explicit completed references win and expired AS-IS cards never replace disclosure', () => {
  assert.deepEqual(referenceSlides([
    step('Coverage at a Glance · Introduction', 'overview'),
    step('Coverage at a Glance · Completed', 'overview'),
    step('Factory Warranty Disclosure · Full', 'factory'),
    step('AS-IS / Factory Warranty Expired', 'factory'),
    step('Optional product', 'coverage'),
  ]), {coverage: 1, disclosure: 2});
  assert.deepEqual(referenceSlides([step('AS-IS / Factory Warranty Expired', 'factory')]), {coverage: -1, disclosure: -1});
});
