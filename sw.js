const CACHE='tabi-shell-v14';const SHELL=['./','./index.html','./style.css','./appearance.js','./app.js','./merge.js','./cloud.js','./cloud-config.js','./guide-data.js','./features.js','./views.js','./iccard.js','./manifest.webmanifest','./icon.svg'];
const NETWORK_TIMEOUT=4000;
const timed=request=>new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(new Error('timeout')),NETWORK_TIMEOUT);fetch(request).then(r=>{clearTimeout(t);resolve(r)},e=>{clearTimeout(t);reject(e)})});
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('tabi-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){e.respondWith(timed(e.request).catch(()=>caches.match('./index.html')));return}
 e.respondWith(timed(e.request).then(r=>{if(r.ok&&SHELL.some(p=>new URL(p,self.registration.scope).href===e.request.url)){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request)));
});
