import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'protected/queue');
const result = await build({entryPoints:[path.join(source,'app.mjs')],bundle:true,format:'iife',platform:'browser',write:false,minify:false,legalComments:'inline'});
const script = result.outputFiles[0].text;
const css = await fs.readFile(path.join(source,'style.css'),'utf8');
let html = await fs.readFile(path.join(source,'index.html'),'utf8');
const queueBuild = createHash('sha256').update(html).update(css).update(script).digest('hex').slice(0, 16);
const storage = `(function(){const ns='__QUEUE_ACCOUNT_NAMESPACE__';globalThis.VXQueueAccount=ns;globalThis.VXQueueBuild='${queueBuild}';globalThis.VXQueuePushoverEndpoint='/app/queue/pushover';const proto=Storage.prototype;for(const name of ['getItem','setItem','removeItem']){const original=proto[name];proto[name]=function(key,...args){const k=String(key);return original.call(this,k.startsWith('queue-alert-')?'vinoryx-queue:'+ns+':'+k:k,...args);};}})();`;
html = html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
  .replace('<script type="module" src="app.mjs"></script>','<script>'+storage+'\n'+script+'</script>')
  .replace('</main>','<p class="privacy"><a href="https://vinoryx.super-ibex-0147.chatgpt.site/queue-third-party-notices.txt" target="_blank" rel="noopener">Software notices</a></p></main>');
const encoded = Buffer.from(html).toString('base64');
const addon = `/* Embedded Queue Alert build ${queueBuild}. Source: protected/queue. */\n(function(){'use strict';if(globalThis.VXQueueEmbedded)return;const encoded='${encoded}';const raw='__VINORYX_ACCOUNT_NAMESPACE__';const namespace=raw.startsWith('__VINORYX_')?'local-owner':raw;globalThis.VXQueueEmbedded=Object.freeze({html(){return new TextDecoder().decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))).replaceAll('__QUEUE_ACCOUNT_NAMESPACE__',namespace);}});})();\n`;
await fs.writeFile(path.join(root,'lib/queue-embedded.js'),addon);
console.log(JSON.stringify({queue_html_bytes:Buffer.byteLength(html),addon_bytes:Buffer.byteLength(addon)}));
