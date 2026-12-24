const CACHE='tabi-shell-v20';const SHELL=['./','./index.html','./style.css','./appearance.js','./app.js','./merge.js','./cloud.js','./cloud-config.js','./guide-data.js','./features.js','./views.js','./manifest.webmanifest','./icon.svg'];
const NETWORK_TIMEOUT=4000;
const HOME=['./','./index.html'].map(p=>new URL(p,self.registration.scope).href),FILES=SHELL.map(p=>new URL(p,self.registration.scope).href);
const timed=response=>new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(new Error('timeout')),NETWORK_TIMEOUT);response.then(r=>{clearTimeout(t);resolve(r)},e=>{clearTimeout(t);reject(e)})});
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('tabi-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 const page=e.request.mode==='navigate',key=page?'./index.html':e.request,keep=page?HOME.includes(e.request.url.split(/[?#]/)[0]):FILES.includes(e.request.url);
 const net=fetch(e.request);
 // La copia salvata (pagina compresa) si rinnova a ogni apertura online, anche se la risposta è lenta: se la cache viene eliminata, l'uso offline si ripara da solo.
 if(keep)e.waitUntil(net.then(r=>{if(!r.ok||(page&&r.redirected))return;const copy=r.clone();return caches.open(CACHE).then(c=>c.put(key,copy))}).catch(()=>{}));
 // Rete lenta: dopo il timeout la copia salvata; se manca, si aspetta comunque la rete.
 e.respondWith(timed(net).catch(()=>caches.match(key).then(r=>r||net)));
});
