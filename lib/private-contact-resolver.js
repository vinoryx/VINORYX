(function(){
  'use strict';
  if(globalThis.VXContactResolver)return;
  const norm=v=>String(v||'').trim().toLowerCase().replace(/\s+/g,' ');
  const manual=(person,key)=>Object.prototype.hasOwnProperty.call(person.manual||{},key)?person.manual[key]:undefined;
  const destinations=(person,kind)=>{
    const field={phone:'phone',email:'email',room:'room'}[kind],value=field&&manual(person,field);
    return value!==undefined?(value?[value]:[]):[...new Set((person.destinations||[]).filter(d=>d.kind===kind&&d.verified===true).map(d=>d.value))];
  };
  const validPhone=value=>/^\+[1-9]\d{7,14}$/.test(String(value));
  function validRoom(value){try{const u=new URL(value);return u.protocol==='https:'&&/(^|\.)zoom\.us$/.test(u.hostname)&&/^\/(j\/\d{9,11}|my\/[a-zA-Z0-9._-]+)\/?$/.test(u.pathname)&&!u.username&&!u.password;}catch{return false;}}
  function find(people,query){
    const q=norm(query),active=(people||[]).filter(p=>!p.archived);
    const exact=active.filter(p=>p.id===query||norm(p.name)===q||(p.aliases||[]).some(a=>a.verified===true&&norm(a.value)===q));
    if(exact.length)return exact;
    return active.filter(p=>norm(p.name).includes(q)||(p.aliases||[]).some(a=>a.verified===true&&norm(a.value).includes(q)));
  }
  function resolve(people,query,preferences={},capabilities={}){
    if(!norm(query))return {status:'missing',message:'Choose a person.'};
    const matches=find(people,query);
    if(matches.length!==1)return {status:matches.length?'ambiguous':'missing',choices:matches.map(p=>({id:p.id,name:p.name})),message:matches.length?'Choose the intended person.':'No person matches that name.'};
    const person=matches[0],preference=preferences[person.id]||{},method=preference.preferredMethod||'phone';
    if(method==='zoom-contact')return {status:'unsupported',person,message:'Opening a specific Zoom contact is not configured. Copy the verified email and find it in Zoom.',copy:destinations(person,'email')[0]||''};
    if(method==='room'){
      const rooms=destinations(person,'room').filter(validRoom);
      if(rooms.length!==1)return {status:rooms.length?'ambiguous-destination':'unsupported',person,message:'Save one verified Zoom room URL before joining.'};
      return {status:'ready',person,method,url:rooms[0],label:'Join Zoom Room',outcome:'Opening Zoom room. Joining is not a phone call; the browser and Zoom may ask for confirmation.'};
    }
    const phones=destinations(person,'phone').filter(validPhone);
    if(phones.length!==1)return {status:phones.length?'ambiguous-destination':'unsupported',person,message:phones.length?'Choose and save the preferred phone number in this contact.':'No verified phone number is saved. Copy the email to contact this person.',copy:destinations(person,'email')[0]||''};
    if(method==='zoom-phone'&&capabilities.zoomPhone!=='verified')return {status:'unsupported',person,message:'Zoom Phone entitlement has not been verified. Use Call Phone or copy the number. Contact Center access alone is not Zoom Phone.',copy:phones[0]};
    return {status:'ready',person,method,url:(method==='zoom-phone'?'zoomphonecall://':'tel:')+phones[0],label:method==='zoom-phone'?'Call with Zoom Phone':'Call Phone',outcome:'Call requested. The selected phone app and browser may ask for confirmation; connection is not verified.'};
  }
  function createHandler({launch,clock=()=>Date.now(),cooldown=1800}={}){
    let previous='',at=0;
    return function handle(result,{explicit=false}={}){
      if(!explicit)return {status:'idle',message:'No call requested.'};
      if(result?.status!=='ready')return result;
      const now=clock(),key=result.person.id+'|'+result.url;
      if(key===previous&&now-at<cooldown)return {status:'duplicate',message:'The same launch was already requested.'};
      previous=key;at=now;
      try{launch(result.url,result);return {...result,status:'requested',message:result.outcome};}
      catch{return {status:'unsupported',person:result.person,copy:result.url.replace(/^(tel:|zoomphonecall:\/\/)/,''),message:'The app could not be opened. Copy the destination and open your supported phone app.'};}
    };
  }
  globalThis.VXContactResolver=Object.freeze({find,resolve,destinations,validPhone,validRoom,createHandler});
})();
