const VERSION="recogidas-v1.2";
const ARCHIVOS=["./","./index.html","./oficina.html","./operador.html","./panel.html","./app.js","./nube.js","./firebase-config.js","./oficina.webmanifest","./operador.webmanifest","./panel.webmanifest","./icons/oficina-192.png","./icons/oficina-512.png","./icons/operador-192.png","./icons/operador-512.png","./icons/panel-192.png","./icons/panel-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(ARCHIVOS)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION&&k!=="firebase-sdk").map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url);
  if(u.hostname==="www.gstatic.com"&&u.pathname.indexOf("/firebasejs/")===0){
    e.respondWith(caches.open("firebase-sdk").then(c=>c.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r&&r.ok)c.put(e.request,r.clone());return r}))));
    return;
  }
  if(u.origin!==location.origin)return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>{
    const red=fetch(e.request).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(VERSION).then(c=>c.put(e.request,cp))}return r}).catch(()=>hit||caches.match("./index.html"));
    return hit||red;
  }));
});
