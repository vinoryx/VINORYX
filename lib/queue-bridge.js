// Embedded only in the owner's private Manager window. No screen pixels,
// alert topic or customer information is sent to the parent.
(function(){
  'use strict';
  if (window.parent === window) return;
  const parentOrigin = location.origin;
  function report() {
    const label = document.getElementById('statusText')?.textContent || '';
    const state = /possible/i.test(label) ? 'alert' : /^watching/i.test(label) ? 'watching' :
      /rehears/i.test(label) ? 'rehearsal' : /paused/i.test(label) ? 'paused' :
      /disconnected|unavailable/i.test(label) ? 'disconnected' : 'setup';
    window.parent.postMessage({type:'vinoryx-queue-status',state},parentOrigin === 'null' ? '*' : parentOrigin);
  }
  window.addEventListener('message',event=>{
    if(event.source !== window.parent || (parentOrigin !== 'null' && event.origin !== parentOrigin))return;
    if(event.data?.type === 'vinoryx-queue-stop'){
      const stop = document.getElementById('stop');
      if(stop && !stop.disabled)stop.click();
      report();
      window.parent.postMessage({type:'vinoryx-queue-stopped'},parentOrigin === 'null' ? '*' : parentOrigin);
    }
  });
  const status = document.getElementById('statusText');
  if(status)new MutationObserver(report).observe(status,{childList:true,subtree:true,characterData:true});
  report();
})();
