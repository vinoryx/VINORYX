import {portal} from '../lib/membership.mjs';
import {personalizedProgram,accountNamespace} from '../lib/program.mjs';

// Pin the owner from this private Site's access policy; Sites verifies the email.
export const ownerDigest='0000000000000000000000000000000000000000000000000000000000000000';
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex,nofollow','Vary':'oai-authenticated-user-id, oai-authenticated-user-email'};
async function sha(value){
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
  return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}
export function reviewHandler({controller,queue,tour,pages={},owner=ownerDigest}){
  const release=controller.match(/<meta\s+name=["']vinoryx-build["']\s+content=["']([^"'\s]+)/i)?.[1];
  if(!release||!controller.includes('__VINORYX_ACCOUNT_NAMESPACE__')||!queue.includes('__QUEUE_ACCOUNT_NAMESPACE__'))throw Error('Incomplete review composition');
  const baselineController=controller.replace(/\/\* Satin finish for the Manager header in each appearance mode\. \*\/[\s\S]+?(?=html body[^\n]*#vxDealDeskIdentity h1)/, '');
  async function load({request}){
    const url=new URL(request.url);
    const view=url.pathname==='/app'&&url.searchParams.get('header')==='before'?baselineController:controller;
    return personalizedProgram(view,request.headers.get('oai-authenticated-user-id'));
  }
  load.available=()=>true;
  load.release=release;
  load.download=load;
  load.queue=async({request})=>new Response(queue.replaceAll('__QUEUE_ACCOUNT_NAMESPACE__',await accountNamespace(request.headers.get('oai-authenticated-user-id'))),{headers:{...headers,'Content-Type':'text/html;charset=utf-8'}});
  return async(request,env)=>{
    const id=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
    if(!id||!email)return new Response('Sign in to open the private VINORYX preview.',{status:401,headers});
    if(await sha(email)!==owner)return new Response('This preview is restricted to its owner.',{status:403,headers});
    if(!env.DB)return new Response('The review database is unavailable.',{status:503,headers});
    const url=new URL(request.url),page=url.pathname.replace(/\/index\.html$/,'').replace(/\/$/,'').slice(1);
    if(Object.hasOwn(pages,page)){
      if(!['GET','HEAD'].includes(request.method))return new Response('Method unavailable',{status:405,headers:{...headers,Allow:'GET, HEAD'}});
      const html=pages[page].replace(/<head(?:\s[^>]*)?>/i,tag=>tag+'<base href="/'+page+'/">');
      return new Response(request.method==='HEAD'?null:html,{headers:{...headers,'Content-Type':'text/html;charset=utf-8'}});
    }
    const aliases=new Map([['/','/app'],['/index.html','/app'],['/app/index.html','/app'],['/app/queue/index.html','/app/queue']]);
    if(aliases.has(url.pathname)){url.pathname=aliases.get(url.pathname);request=new Request(url,request);}
    const response=await portal(request,{...env,OWNER_EMAIL:email,BETA_TESTERS:'[]',PRIVATE_CONTACT_SEED:undefined},load,tour)??new Response('Page unavailable',{status:404,headers});
    const queueReview=url.searchParams.get('review')?.split(',').includes('queue');
    if(!queueReview || request.method!=='GET' || !response.ok || !['/showcase','/admin','/app/queue'].includes(url.pathname) || !response.headers.get('Content-Type')?.includes('text/html'))return response;
    let markup=await response.text();
    markup=markup.replace('</head>','<link rel="stylesheet" href="/workflow-queue.css"></head>');
    if(url.pathname!=='/app/queue'){
      markup=markup.replace(/href="(\/(?:app(?:\/queue)?|admin))(#[^"]*)?"/g,(_,path,hash)=>'href="'+path+'?review=queue'+(hash||'')+'"');
      markup=markup.replace('src="/admin-hub.js','src="/workflow-admin-hub.js');
    }
    return new Response(markup,{status:response.status,headers:response.headers});
  };
}
