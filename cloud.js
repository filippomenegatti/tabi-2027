window.createTabiCloud = function cloudFactory(hooks){
"use strict";
const CK="tabi-cloud-config-v1", MK="tabi-cloud-meta-v1", SK="tabi-cloud-session-v1";
const read=(store,k,f)=>{try{return JSON.parse(store.getItem(k))??f}catch{return f}};
const put=(store,k,v)=>{try{store.setItem(k,JSON.stringify(v));return true}catch{return false}};
let cfg=read(localStorage,CK,window.TABI_CLOUD_CONFIG||{}), meta=read(localStorage,MK,{}), session=read(sessionStorage,SK,null);
let status="Non collegato", busy=false, conflict=false, pendingTimer=null;
const ready=()=>/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(cfg.url||"")&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(cfg.key||"");
if(!ready()||session?.url!==cfg.url)session=null;
if(meta.url!==cfg.url)meta={url:cfg.url,revision:null,dirty:false};
const report=s=>{status=s;hooks.status(s)};
function setMeta(v){meta={...meta,...v,url:cfg.url};if(!put(localStorage,MK,meta))report("Memoria locale non disponibile: esporta un backup");}
function setSession(v){session=v;try{if(v)sessionStorage.setItem(SK,JSON.stringify(v));else sessionStorage.removeItem(SK)}catch{}}
function configure(url,key){url=url.trim().replace(/\/+$/,"");key=key.trim();if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw Error("Inserisci il Project URL HTTPS e una chiave sb_publishable_ (mai una chiave segreta).");if(url!==cfg.url||key!==cfg.key){cfg={url,key};put(localStorage,CK,cfg);setSession(null);setMeta({revision:null,dirty:!!hooks.getTrip()});conflict=false}report("Configurato. Accedi con il tuo account.");}
async function request(path,{method="GET",body,token}={}){
 const headers={apikey:cfg.key,"Content-Type":"application/json"};
 if(token)headers.Authorization="Bearer "+token;
 if(method==="PATCH")headers.Prefer="return=representation";
 const res=await fetch(cfg.url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:"no-store",signal:AbortSignal.timeout(15000)});
 if(!res.ok){const e=Error("Richiesta cloud non riuscita (HTTP "+res.status+").");e.code=res.status;throw e}
 if(res.status===204)return null;
 return res.json();
}
function acceptAuth(data){if(!data?.access_token||!data?.refresh_token)throw Error("Sessione non valida.");setSession({url:cfg.url,access:data.access_token,refresh:data.refresh_token,expires:Date.now()+Number(data.expires_in||3600)*1000,email:data.user?.email||session?.email||""});}
async function token(){if(!session)throw Error("Accedi prima.");if(session.expires-Date.now()>60000)return session.access;try{acceptAuth(await request("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:{refresh_token:session.refresh}}));return session.access}catch(e){if(e.code===400||e.code===401||e.code===403){setSession(null);throw Error("Sessione scaduta: accedi nuovamente.")}throw e}}
async function readRemote(){const rows=await request("/rest/v1/tabi_trip?id=eq.1&select=payload,revision,updated_at",{token:await token()});if(!Array.isArray(rows)||rows.length!==1)throw Error("Account non autorizzato al viaggio o schema non configurato.");const r=rows[0];if(!Number.isSafeInteger(r.revision)||r.revision<0||(r.payload!==null&&!hooks.valid(r.payload)))throw Error("Dati cloud incompatibili.");return r}
function adopt(r){if(!r.payload)throw Error("Il cloud non contiene ancora un viaggio.");if(!hooks.apply(r.payload))throw Error("Impossibile salvare sul dispositivo.");setMeta({revision:r.revision,dirty:false});conflict=false;report("Sincronizzato · revisione "+r.revision);}
async function publish(revision){const trip=hooks.getTrip();if(!trip||!hooks.valid(trip))throw Error("Importa prima un viaggio valido.");const snap=JSON.stringify(trip);const rows=await request("/rest/v1/tabi_trip?id=eq.1&revision=eq."+encodeURIComponent(revision)+"&select=revision,updated_at",{method:"PATCH",token:await token(),body:{payload:JSON.parse(snap)}});if(!Array.isArray(rows)||rows.length!==1){conflict=true;report("Conflitto: un altro dispositivo ha modificato il viaggio. Nessun dato sovrascritto.");return}setMeta({revision:rows[0].revision,dirty:JSON.stringify(hooks.getTrip())!==snap});conflict=false;report(meta.dirty?"Modifiche locali in attesa":"Sincronizzato · revisione "+meta.revision);}
async function exclusive(fn){if(busy)return;busy=true;hooks.status("Sincronizzazione…");try{await fn()}catch(e){report(navigator.onLine?(e.message||"Errore cloud"):"Offline · modifiche conservate sul dispositivo")}finally{busy=false;hooks.status(status)}}
async function sync(){if(!session||!ready()||!navigator.onLine||busy||conflict)return;await exclusive(async()=>{const r=await readRemote(), local=hooks.getTrip();
 if(!local&&r.payload){adopt(r);return}if(meta.revision==null){if(!local&&!r.payload){report("Cloud vuoto: importa il viaggio sul primo dispositivo.");return}report(r.payload?"Viaggio locale e cloud presenti: scegli quale usare.":"Cloud vuoto: usa Carica viaggio locale per inizializzarlo.");return}
 if(meta.dirty){if(r.revision!==meta.revision){conflict=true;report("Conflitto: modifiche su entrambi i dispositivi. Esporta il backup e scegli una versione.");return}await publish(r.revision)}
 else if(r.revision!==meta.revision&&r.payload){if(hooks.editing()){report("Aggiornamento disponibile: termina la modifica e sincronizza.");return}adopt(r)}
 else report("Sincronizzato · revisione "+r.revision);
 });}
async function login(email,password){if(!ready())throw Error("Configura prima Supabase.");await exclusive(async()=>{acceptAuth(await request("/auth/v1/token?grant_type=password",{method:"POST",body:{email,password}}));conflict=false;report("Accesso riuscito.");});if(session)await sync();}
async function download(){if(!session)return;await exclusive(async()=>{const r=await readRemote();if(!r.payload)throw Error("Il cloud è vuoto.");if(hooks.getTrip()&&!confirm("Sostituire il viaggio locale con quello cloud? Esporta prima un backup delle modifiche locali."))return;adopt(r)});}
async function upload(){if(!session)return;await exclusive(async()=>{const r=await readRemote();if(r.payload&&!confirm("Sostituire la versione cloud con il viaggio locale? Le modifiche cloud verranno sostituite. Esporta prima un backup su entrambi i dispositivi."))return;await publish(r.revision)});}
async function logout(){if(busy)return;clearTimeout(pendingTimer);if(session&&navigator.onLine){await exclusive(async()=>{try{await request("/auth/v1/logout?scope=local",{method:"POST",token:await token()})}finally{setSession(null)}})}else setSession(null);report("Disconnesso. Il viaggio locale resta sul dispositivo.");}
function changed(){if(!ready())return;setMeta({dirty:true});if(session){report("Modifiche locali in attesa");clearTimeout(pendingTimer);pendingTimer=setTimeout(()=>sync(),1000)}}
function snapshot(){return {cfg:{...cfg},connected:!!session,email:session?.email||"",status,busy,conflict,dirty:!!meta.dirty,revision:meta.revision,ready:ready()}}
function resume(){if(session&&navigator.onLine&&!hooks.editing())sync()}
window.addEventListener("online",resume);
window.addEventListener("focus",resume);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)resume()});
setInterval(()=>{if(!document.hidden)resume()},60000);
return {configure,login,logout,sync,download,upload,changed,snapshot,resume};
};
