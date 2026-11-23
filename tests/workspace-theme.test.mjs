import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {Document,Event} from './helpers/admin-dom.cjs';
const source=readFileSync(new URL('../lib/workspace-theme.js',import.meta.url),'utf8');
function fixture(saved,{more=true}={}){
  const document=new Document(),manager=new Document(),customer=new Document(),events=[],storage=new Map(saved?[['vinoryx.workspace.theme.v1',saved]]:[]);
  manager.body.className='vx-private vx-deal-desk vx-manager-organized';manager.body.innerHTML='<header><div id="vxManagerTopline"><h1>Manager</h1><label id="vxMeetingSetting">Meeting window<select id="vxCameraMode"><option value="single">1 person</option><option value="pair">2 people</option></select></label></div></header><input id="draft"><iframe id="queue"></iframe><audio id="music"></audio>';
  if(more){const menu=manager.createElement('details');menu.id='vxManagerMore';menu.innerHTML='<summary>More</summary><div class="vx-more-items"></div>';manager.querySelector('header').append(menu);}
  const win=doc=>({document:doc,closed:false,CustomEvent:class extends Event{constructor(type,options){super(type,options);}},dispatchEvent:event=>events.push({doc,event})});
  document.defaultView=win(document);manager.defaultView=win(manager);
  const deal={id:'synthetic'},watcher={armed:true,owner:{},crop:{x:20,y:30,w:50,h:60}},slide={index:12},audio=manager.getElementById('music');
  manager.getElementById('draft').value='Unsaved manager edit';
  const context=createContext({document,v38Manager:manager.defaultView,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},v38RenderManager:()=>1,v38OpenManager:()=>1,deal,watcher,slide});runInContext(source,context);
  return{context,document,manager,customer,events,storage,deal,watcher,slide,audio,api:context.VXWorkspaceTheme};
}
test('Light/Dark in the top controller bar persists the deliberate choice without replacing manager, watcher, audio, draft or customer slide',()=>{
  const f=fixture();assert.equal(f.api.get(),'dark');
  const input=f.manager.getElementById('draft'),queue=f.manager.getElementById('queue'),owner=f.watcher.owner,group=f.manager.getElementById('vxWorkspaceThemeSwitch');
  assert.equal(group.querySelectorAll('button').length,2);
  assert.equal(group.parentElement,f.manager.getElementById('vxManagerTopline'));
  assert.equal(group.closest('details'),null);
  group.querySelector('[data-vx-theme-choice=light]').click();
  assert.equal(f.api.get(),'light');assert.equal(f.manager.body.dataset.vxTheme,'light');assert.equal(f.document.body.dataset.vxTheme,'light');
  assert.equal(f.customer.body.dataset.vxTheme,undefined,'customer presentation receives no manager theme');
  assert.equal(f.manager.getElementById('draft'),input);assert.equal(input.value,'Unsaved manager edit');assert.equal(f.manager.getElementById('queue'),queue);assert.equal(f.manager.getElementById('music'),f.audio);
  assert.equal(f.watcher.owner,owner);assert.equal(f.watcher.armed,true);assert.equal(f.slide.index,12);
  assert.equal(f.storage.get('vinoryx.workspace.theme.v1'),'light');assert.equal(f.events.length,2);
  assert.ok(f.events.every(({event})=>event.type==='vinoryx-theme-change'&&event.detail.theme==='light'));
  f.context.v38RenderManager();f.context.v38OpenManager();assert.equal(f.manager.getElementById('vxWorkspaceThemeSwitch'),group);assert.equal(f.manager.querySelectorAll('#vxWorkspaceThemeStyles').length,1);
});
test('saved Light mode is restored and redundant or unsupported theme requests cannot create events or resets',()=>{
  const f=fixture('light');assert.equal(f.api.get(),'light');assert.equal(f.manager.body.dataset.vxTheme,'light');f.api.set('light');assert.equal(f.events.length,0);f.api.set('invalid');assert.equal(f.api.get(),'light');f.api.set('dark');assert.equal(f.events.length,2);assert.equal(f.api.get(),'dark');
});
test('More retains meeting settings beside the visible appearance control without replacing controls or losing the selected meeting mode',()=>{
  const f=fixture(),preferences=f.manager.getElementById('vxManagerPreferences'),meeting=f.manager.getElementById('vxMeetingSetting'),mode=f.manager.getElementById('vxCameraMode'),group=f.manager.getElementById('vxWorkspaceThemeSwitch');
  const menu=f.manager.getElementById('vxManagerMore');
  assert.equal(preferences.parentElement,menu.querySelector('.vx-more-items'));
  assert.equal(menu.open,false);
  assert.equal(meeting.parentElement,preferences);
  assert.equal(group.parentElement,f.manager.getElementById('vxManagerTopline'));
  assert.equal(group.querySelector('[data-vx-theme-choice=dark]').tabIndex,0);
  mode.value='pair';let changes=0;mode.addEventListener('change',()=>changes++);
  f.api.set('light');f.context.v38RenderManager();f.context.v38OpenManager();
  assert.equal(f.manager.getElementById('vxCameraMode'),mode);
  assert.equal(mode.value,'pair');mode.dispatchEvent(new Event('change'));assert.equal(changes,1);
  assert.equal(f.manager.querySelectorAll('#vxManagerPreferences').length,1);
  assert.equal(f.manager.getElementById('vxWorkspaceThemeSwitch'),group);
  assert.equal(f.manager.getElementById('draft').value,'Unsaved manager edit');
  assert.equal(menu.open,false,'Routine renders keep the menu closed');
});

test('preferences move into a late More menu while preserving the focused meeting selector and its handlers',()=>{
  const f=fixture('light',{more:false}),preferences=f.manager.getElementById('vxManagerPreferences');
  const mode=f.manager.getElementById('vxCameraMode'),group=f.manager.getElementById('vxWorkspaceThemeSwitch');
  assert.equal(preferences.parentElement.id,'vxManagerTopline');
  mode.value='pair';mode.focus();let changes=0;mode.addEventListener('change',()=>changes++);
  const menu=f.manager.createElement('details');menu.id='vxManagerMore';menu.innerHTML='<summary>More</summary><div class="vx-more-items"></div>';f.manager.querySelector('header').append(menu);
  f.api.mount();
  assert.equal(preferences.parentElement,menu.querySelector('.vx-more-items'));
  assert.equal(menu.open,true);assert.equal(f.manager.activeElement,mode);assert.equal(mode.value,'pair');
  mode.dispatchEvent(new Event('change'));assert.equal(changes,1);
  assert.equal(f.manager.getElementById('vxWorkspaceThemeSwitch'),group);
  for(let i=0;i<3;i++)f.context.v38RenderManager();
  assert.equal(f.manager.querySelectorAll('#vxManagerPreferences').length,1);
  assert.equal(f.manager.querySelectorAll('#vxWorkspaceThemeSwitch').length,1);
  assert.equal(f.api.get(),'light');
});
