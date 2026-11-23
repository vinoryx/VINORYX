import test from 'node:test';
import assert from 'node:assert/strict';
import { queueAppearance, screenshotAppearance, paymentSource } from '../public/manager-workflow.js';

test('watching requires a current live source and fresh frames', () => {
  const healthy = {armed:true, capture:true, sourceLive:true, health:'watching', frameAge:120};
  assert.equal(queueAppearance('Watching', healthy).tone, 'watching');
  for (const override of [{armed:false}, {sourceLive:false}, {frameAge:10001}, {health:'background-limited'}]) {
    assert.notEqual(queueAppearance('Watching', {...healthy, ...override}).tone, 'watching');
  }
  assert.notEqual(queueAppearance('Watching').tone, 'watching');
});

test('the current import decision takes priority over an earlier successful screenshot', () => {
  const previous = {source:'Darwin screenshot', issueCount:3, issues:[{message:'Confirm the sale designation'}]};
  assert.equal(screenshotAppearance(previous).text, '3 deal checks');
  assert.equal(screenshotAppearance({...previous, decision:true}).action, 'decision');
  assert.equal(screenshotAppearance({...previous, busy:true}).action, 'status');
  assert.equal(screenshotAppearance({...previous, status:'Screenshot not applied: invalid input'}).tone, 'attention');
});

test('the source label uses payment provenance rather than a matching dollar amount', () => {
  assert.equal(paymentSource('Selected package · Darwin screenshot').kind, 'captured');
  assert.equal(paymentSource('Click to compare · estimate').kind, 'estimate');
  assert.equal(paymentSource('$701.93'), null);
});
