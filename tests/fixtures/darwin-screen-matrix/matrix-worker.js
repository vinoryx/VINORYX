const seen=new Set();
self.addEventListener('install', e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e=>{
 const u=new URL(e.request.url);
 if(/tesseract|traineddata|worker\.min|\/vin-fast-v1\//i.test(u.pathname)){
  seen.add(u.origin+u.pathname);
 }
});
self.addEventListener('message', e=>{
 if(e.data==='matrix-network')e.ports[0].postMessage([...seen]);
});
