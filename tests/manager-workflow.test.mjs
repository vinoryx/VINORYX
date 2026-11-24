import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readCashDashboard} from '../lib/cash-dashboard.mjs';
import {queueAppearance, screenshotAppearance} from '../public/manager-workflow.js';

test('the Manager shortcut opens the first visible correction and leaves the native customer menu alone', () => {
  const result = screenshotAppearance({source:'Darwin screenshot', issues:[{message:'Confirm APR'}]});
  assert.equal(result.action,'checks');
  assert.match(result.detail,/Confirm APR/);
  assert.equal(screenshotAppearance({source:'Darwin screenshot',storeReview:'Store number and name disagree'}).action,'store');
  const staff = readFileSync(new URL('../public/manager-workflow.js',import.meta.url),'utf8');
  assert.match(staff,/if \(correction\) correction\.click\(\)/);
  assert.doesNotMatch(staff,/v34Menu|v43-payment|vxOwnerPaymentReviewCss/);
});

test('Queue status requires an armed live source and fresh frames before it says watching', () => {
  const state={armed:true,capture:true,sourceLive:true,health:'watching',frameAge:50};
  assert.equal(queueAppearance('Watching',state).tone,'watching');
  assert.equal(queueAppearance('Watching',{...state,frameAge:10500}).text,'Queue frames delayed');
  assert.equal(queueAppearance('Watching',{...state,sourceLive:false}).text,'Queue capture interrupted');
  assert.equal(queueAppearance('Watching',{...state,armed:false}).tone,'idle');
});

test('explicit Cash dashboard retains printed zero and amount independently from offered rows', () => {
  const lines = [
    {text:'Cash Transaction Dashboard',y:1},
    {text:'Deal Number: C-TEST-208',y:2},
    {text:'Cash amount: $28,450.00 | Cash due: $28,450.00',y:3},
    {text:'Cash due: $999.00',y:20},
  ];
  const facts={productTotal:0}, fields={};
  readCashDashboard(lines,{headerY:10},facts,fields);
  assert.deepEqual(facts,{productTotal:0,declaredDealType:'CASH',darwinDealNumber:'C-TEST-208',cashAmount:28450,cashDue:28450});
  assert.equal(fields.darwinDealNumber,'C-TEST-208');
  const finance={apr:5};
  readCashDashboard(lines,{headerY:10},finance,{});
  assert.deepEqual(finance,{apr:5,vxFinanceConflicts:['declaredDealType']});
});
