import test from 'node:test';
import assert from 'node:assert/strict';
import {readCashDashboard} from '../lib/cash-dashboard.mjs';
function read(text, facts = {}) {
  const fields = {};
  readCashDashboard(text.map((text,y)=>({text,y})),{headerY:text.length},facts,fields);
  return {facts,fields};
}
test('explicit Cash header keeps its identifier, original due and printed zero independent of the offer table',()=>{
  const {facts,fields}=read(['CASH TRANSACTION DEAL NUMBER: C-TEST-208 STORE ID: ST-12','Cash Amount $28,450.00','Cash Due $28,450.00'],{productTotal:0});
  assert.equal(facts.productTotal,0);
  assert.equal(facts.declaredDealType,'CASH');
  assert.equal(facts.cashAmount,28450);
  assert.equal(facts.cashDue,28450);
  assert.equal(fields.darwinDealNumber,'C-TEST-208');
});
test('ordinary Cash Down, conflicting loan evidence, duplicate amounts and truncated prices cannot supply a cash quote',()=>{
  assert.deepEqual(read(['Cash Down $123.00','Cash Due $500.00']).facts,{});
  assert.deepEqual(read(['CASH TRANSACTION','Cash Due $500.00'],{apr:0}).facts.vxFinanceConflicts,['declaredDealType']);
  assert.equal(read(['CASH PURCHASE','Cash Due $10.00','Cash Due $20.00']).facts.cashDue,undefined);
  assert.equal(read(['CASH DEAL','Cash Due $400.0']).facts.cashDue,undefined);
});
