import http from 'node:http';
import {createHash} from 'node:crypto';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {reviewHandler} from './owner-review.mjs';
import {localDatabase} from './local-db.mjs';
import {prepareDevelopment} from './compose.mjs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../public',import.meta.url));
const localEmail='owner@vinoryx.example';
const owner=createHash('sha256').update(localEmail).digest('hex');
const {controller,queue,tour}=await prepareDevelopment();
const pages={};
const handle=reviewHandler({controller,queue,tour,pages,owner});
const DB=await localDatabase(new URL('../drizzle/',import.meta.url));
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.gif':'image/gif','.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.wasm':'application/wasm','.gz':'application/gzip'};
const args=process.argv.slice(2);
const arg=(name,other)=>args.includes(name)?args[args.indexOf(name)+1]:other;
async function serve(req,res){
 const url=new URL(req.url,'http://'+req.headers.host),pathname=decodeURIComponent(url.pathname);
 const file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
 if(file.startsWith(root+path.sep)&&['GET','HEAD'].includes(req.method)&&await stat(file).then(s=>s.isFile()).catch(()=>false)){
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
  res.end(req.method==='HEAD'?undefined:await readFile(file));return;
 }
 const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(v!=null)headers.set(k,Array.isArray(v)?v.join(','):v);
 // Local browser checks have a fictional identity. This adapter is not deployed.
 headers.set('oai-authenticated-user-id','isolated-browser-test');headers.set('oai-authenticated-user-email',localEmail);
 let body;if(!['GET','HEAD'].includes(req.method)){const chunks=[];let bytes=0;for await(const c of req){bytes+=c.length;if(bytes>8e6){res.writeHead(413);res.end();return;}chunks.push(c);}body=Buffer.concat(chunks);}
 const out=await handle(new Request(url,{method:req.method,body,headers}),{DB});
 res.writeHead(out.status,Object.fromEntries(out.headers));res.end(req.method==='HEAD'?undefined:Buffer.from(await out.arrayBuffer()));
}
http.createServer((req,res)=>serve(req,res).catch(()=>{res.writeHead(500);res.end('Private development preview unavailable.');})).listen(Number(arg('--port',process.env.PORT||4173)),arg('--host','127.0.0.1'));
