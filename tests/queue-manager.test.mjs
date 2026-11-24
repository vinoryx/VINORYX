import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
const {Document}=require('./helpers/admin-dom.cjs');
const script=readFileSync(new URL('../lib/queue-manager.js',import.meta.url),'utf8');

function fixture(workspaceAvailable=true){
  const doc=new Document(),navigations=[];
  let opens=0,popups=0;
  doc.body.classList.add('vx-private');
  doc.body.innerHTML='<details id="vxManagerMore"><div class="vx-more-items"></div></details>';
  doc.defaultView.open=()=>{popups++;};
  const context={v38Manager:{document:doc,closed:false},location:{assign:value=>navigations.push(value)}};
  if(workspaceAvailable)context.VXManagerWorkspace={openQueueWindow(){opens++;}};
  runInNewContext(script,context);
  return {doc,context,navigations,get opens(){return opens;},get popups(){return popups;}};
}

test('More menu Queue actions describe Home and reuse its existing monitor callback after remount',()=>{
  const flow=fixture(),button=flow.doc.getElementById('vxOpenQueueAlert'),link=flow.doc.getElementById('vxQueueAlertTab');
  assert.equal(button.textContent,'Queue Alert');
  assert.equal(link.textContent,'Open in Home');
  assert.equal(link.href,'/app#queue');
  assert.equal(link.getAttribute('target'),null);
  assert.doesNotMatch(button.title+button.getAttribute('aria-label')+link.title,/pop.out|separate|new tab/i);
  flow.context.VXQueueAlertIntegration.mount();
  assert.equal(flow.doc.querySelectorAll('#vxQueueAlertTools').length,1);
  flow.doc.getElementById('vxManagerMore').open=true;
  button.click();assert.equal(flow.opens,1);assert.equal(flow.doc.getElementById('vxManagerMore').open,false);
  link.click();assert.equal(flow.opens,2);
  assert.equal(flow.popups,0);assert.deepEqual(flow.navigations,[]);
});

test('missing workspace integration falls back to this controller Home instead of opening another window',()=>{
  const flow=fixture(false);
  flow.doc.getElementById('vxOpenQueueAlert').click();
  flow.doc.getElementById('vxQueueAlertTab').click();
  assert.deepEqual(flow.navigations,['/app#queue','/app#queue']);
  assert.equal(flow.popups,0);assert.equal(flow.opens,0);
});
