'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { verifyPrivatePort } = require('../scripts/recovery-preview.cjs');

test('requires a verified private port 4173', async () => {
  const check = value => async () => ({ stdout: JSON.stringify(value) });
  await verifyPrivatePort('test-codespace', check([{ sourcePort: 4173, visibility: 'private' }]));
  for (const ports of [[], [{ sourcePort: 4173, visibility: 'public' }], [{ sourcePort: 4174, visibility: 'private' }]]) {
    await assert.rejects(verifyPrivatePort('test-codespace', check(ports)));
  }
});

test('fails closed when Codespaces visibility cannot be checked', async () => {
  await assert.rejects(verifyPrivatePort('', async () => ({ stdout: '[]' })));
  await assert.rejects(verifyPrivatePort('test-codespace', async () => ({ stdout: 'invalid' })));
  await assert.rejects(verifyPrivatePort('test-codespace', async () => { throw new Error('unavailable'); }));
});

test('requires the selected alternate port itself to be private', async () => {
  const check = value => async () => ({ stdout: JSON.stringify(value) });
  await verifyPrivatePort('test-codespace', check([{ sourcePort: 4175, visibility: 'private' }]), 4175);
  await assert.rejects(verifyPrivatePort('test-codespace', check([
    { sourcePort: 4173, visibility: 'private' }, { sourcePort: 4175, visibility: 'public' },
  ]), 4175));
});
