import test from 'node:test';
import assert from 'node:assert/strict';
import {connectedDownload} from '../lib/desktop-download.mjs';

const release = 'R5.10.30-rc.7';
const encode = value => JSON.stringify(value).replaceAll('<','\\u003c');
const document = seed => '<html><script id="seed-data" type="application/json">'+encode(seed)+'</script></html>';
const source = '<html><head><meta name="vinoryx-build" content="'+release+' / 2026-11-21"></head><body>'
  +'<script id="vinoryxVfiHubSource" type="application/json">'+encode(document({schemaVersion:1,stores:[{id:'125',name:'Group 1 Chevrolet Spring'}],regions:[],references:[{captured:'EXAMPLE-PRIVATE-DEAL'}],research:[],initialLenders:[{contact:'EXAMPLE-PRIVATE-PERSON'}],notImported:[]}))+'</script>'
  +'<script id="vxContactPages">globalThis.VX_CONTACT_PAGES=[{email:"EXAMPLE-TEAM@group1auto.com"}];</script><p>ENGINE-ON-THIS-RELEASE</p></body></html>';
const headers = {'Cache-Control':'private, no-store'};
const request = method=>new Request('https://owner.example.test/admin/desktop',{method});
const loader = {release, available:()=>true, download:async ({owner})=>{assert.equal(owner,true);return new Response(source);}};
test('current connected HTML and ZIP carry exactly the same clean, account-composed release', async()=>{
  const html = await connectedDownload(request('GET'),loader,headers,false);
  assert.match(html.headers.get('Content-Disposition'),/VINORYX_R5\.10\.30-rc\.7_connected\.html/);
  const content = await html.text();
  assert.ok(content.includes('ENGINE-ON-THIS-RELEASE'));
  assert.ok(content.includes('Group 1 Chevrolet Spring'));
  assert.match(content,/<base href="https:\/\/owner.example.test\//);
  assert.doesNotMatch(content,/EXAMPLE-PRIVATE|EXAMPLE-TEAM|vxContactPages/);
  const zip = await connectedDownload(request('GET'),loader,headers,true);
  assert.match(zip.headers.get('Content-Type'),/application\/zip/);
  const bytes = Buffer.from(await zip.arrayBuffer());
  assert.equal(bytes.readUInt32LE(0),0x04034b50);
  const start = 30+bytes.readUInt16LE(26);
  assert.equal(bytes.subarray(30,start).toString(),'VINORYX_'+release+'_connected.html');
  assert.equal(bytes.subarray(start,start+bytes.readUInt32LE(18)).toString(),content);
  assert.equal(bytes.readUInt32LE(bytes.length-22),0x06054b50);
});
test('HEAD skips payload construction and stale releases or unexpected private sources fail closed', async()=>{
  let calls=0;const options={...loader,download:async()=>{calls++;return new Response(source);}};
  const head=await connectedDownload(request('HEAD'),options,headers,true);
  assert.equal(await head.text(),'');assert.equal(calls,0);assert.equal(head.headers.get('X-Vinoryx-Release'),release);
  for(const body of [source.replace(release,'R5.10.9'),source+'__VINORYX_ACCOUNT_NAMESPACE__',source+'private@group1auto.com',source.replace('seed-data','unrecognized-source')]){
    await assert.rejects(connectedDownload(request('GET'),{...loader,download:async()=>new Response(body)},headers,false));
  }
});
