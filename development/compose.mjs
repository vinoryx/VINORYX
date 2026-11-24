import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash,randomBytes} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {composeHostedProgram,hostedRelease} from '../lib/hosted-program.mjs';
import {accountNamespace,personalizedProgram} from '../lib/program.mjs';
import {connectedDownload} from '../lib/desktop-download.mjs';

const root=new URL('../',import.meta.url);
const read=path=>readFile(new URL(path,root),'utf8');
async function readMemberSource() {
  const native=await read('native/program.html');
  return native.replace(/<script\b[^>]*\bid=["'](?:vxQueueAlertIntegration|vxQueueEmbeddedIntegration|vxOwnerWorkspaceReady)["'][^>]*>[\s\S]*?<\/script\s*>/gi,'');
}
export async function prepareDevelopment() {
  const route=await read('app/[[...page]]/route.ts');
  const options={owner:true};
  for(const [,key,file] of route.matchAll(/import (\w+) from "\.\.\/\.\.\/(lib\/[\w.-]+)\?raw";/g))options[key]=await read(file);
  options.managerCommand='globalThis.VXManagerCommandCSS='+JSON.stringify(options.managerCommandStyles)+';\n'+options.managerCommand;
  const input=await readMemberSource();
  const composed=composeHostedProgram(input,options);
  const account='isolated-precision-export';
  const response=await connectedDownload(new Request('http://127.0.0.1/app'),{
    available:()=>true,release:hostedRelease,download:()=>personalizedProgram(composed,account,true)
  },{},false);
  const controller=(await response.text()).replace(/<base href="[^"]*">/,'')
    .replace(/<aside id="vxConnectedDownload"[\s\S]*?<\/aside>/,'')
    .replaceAll(await accountNamespace(account),'__VINORYX_ACCOUNT_NAMESPACE__')
    .replace(/<head\b[^>]*>/i,tag=>tag+'<meta name="vinoryx-owner-review" content="precision-rc.10">');
  const queue=Buffer.from(options.queueEmbedded.match(/const encoded='([^']+)'/)[1],'base64').toString('utf8');
  return {controller,queue,tour:await read('protected/showcase.html')};
}
if(process.argv.includes('--check')) {
  const {controller,queue}=await prepareDevelopment();
  const scripts=[...controller.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
  const {Script}=await import('node:vm');
  for(const [,attributes,script] of scripts)if(!/type=["'](?:application\/json|module)/i.test(attributes))new Script(script);
  if(!controller.includes('Site v73')||!queue.includes('id="arm"'))throw Error('Application composition failed');
  console.log('v73 composition and native JavaScript syntax passed.');
}
if(process.argv.includes('--setup')) {
  // Fresh development encryption key. It has no relationship to the live release.
  const key=randomBytes(32),iv=randomBytes(12);
  const cryptoKey=await crypto.subtle.importKey('raw',key,'AES-GCM',false,['encrypt']);
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},cryptoKey,gzipSync(await readMemberSource(),{level:9}));
  await writeFile(new URL('protected/program-r5109.sealed',root),Buffer.concat([iv,Buffer.from(encrypted)]).toString('base64'));
  await writeFile(new URL('.dev.vars',root),'OWNER_EMAIL=seedy@sites.test\nPROGRAM_R5109_KEY='+key.toString('base64')+'\n',{mode:0o600});
  console.log('Created ignored local development assets and a fresh local key.');
}
