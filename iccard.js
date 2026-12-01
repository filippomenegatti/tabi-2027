// Lettura carte IC giapponesi (Suica/Pasmo/ICOCA, FeliCa) solo nell'app Android.
// Dati salvati solo su questo dispositivo (localStorage), mai nel viaggio o nel cloud.
(function(){
"use strict";
const KEY="tabi-iccard-v1", MAX=100;
const PROCESS={0x01:"Uscita da varco",0x02:"Ricarica",0x03:"Acquisto biglietto",0x04:"Correzione tariffa",0x05:"Pagamento a bordo",0x07:"Ingresso/uscita",0x0D:"Autobus",0x0F:"Autobus",0x14:"Ricarica automatica",0x46:"Acquisto in negozio",0x49:"Ricarica",0xC6:"Acquisto in negozio"};
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");
const bytes=s=>Uint8Array.from((s.match(/../g)||[]).map(x=>parseInt(x,16)));
function parseBlock(h){
  const b=bytes(h);if(b.length!==16)return null;
  const d=(b[4]<<8)|b[5],year=(d>>9)+2000,month=(d>>5)&15,day=d&31;
  if(month<1||month>12||day<1||day>31)return null;
  return {key:h,date:year+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0"),process:b[1],label:PROCESS[b[1]]||"Operazione 0x"+b[1].toString(16).toUpperCase(),
    from:b[6].toString(16).toUpperCase().padStart(2,"0")+"-"+b[7].toString(16).toUpperCase().padStart(2,"0"),
    to:b[8].toString(16).toUpperCase().padStart(2,"0")+"-"+b[9].toString(16).toUpperCase().padStart(2,"0"),
    balance:b[10]|(b[11]<<8)};
}
// blocks: dal più recente al più vecchio; la variazione si ricava dal blocco successivo.
function parse(blocks){
  const list=blocks.map(parseBlock).filter(Boolean);
  list.forEach((e,i)=>{e.delta=i+1<list.length?e.balance-list[i+1].balance:null});
  return {balance:list.length?list[0].balance:null,entries:list};
}
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{cards:{}}}catch{return{cards:{}}}}
function mergeInto(store,id,result){
  const c=store.cards[id]||{entries:[]},seen=new Set(c.entries.map(e=>e.key));
  const fresh=result.entries.filter(e=>!seen.has(e.key));
  c.entries=[...fresh,...c.entries].slice(0,MAX);c.balance=result.balance;c.updated=Date.now();
  store.cards[id]=c;return fresh.length;
}
function plugin(){return window.Capacitor?.isNativePlatform?.()?window.Capacitor.registerPlugin("Felica"):null}
const yen=n=>new Intl.NumberFormat("it-IT",{style:"currency",currency:"JPY",maximumFractionDigits:0}).format(n);
function view(u){
  const {el,card,h,p,button,row,heading,notify,render}=u,box=el("div",{});
  const draw=()=>{
    const store=load(),ids=Object.keys(store.cards);box.replaceChildren();
    if(!ids.length)box.append(card(p("Nessuna carta letta. Tocca \"Leggi carta\" e appoggia la carta IC sul retro del telefono.","muted")));
    ids.forEach(id=>{const c=store.cards[id];
      box.append(card(row(h("Carta ··"+id,3),p(c.balance==null?"—":yen(c.balance))),p("Aggiornata "+new Date(c.updated).toLocaleString("it-IT"),"muted"),
        ...c.entries.map(e=>row(p(e.date+" · "+e.label+" ("+e.from+" → "+e.to+")"),p(e.delta==null?yen(e.balance):(e.delta>0?"+":"")+yen(e.delta)+" · saldo "+yen(e.balance)))),
        button("Elimina dati carta",()=>{if(!confirm("Eliminare i dati di questa carta da questo dispositivo?"))return;const s=load();delete s.cards[id];localStorage.setItem(KEY,JSON.stringify(s));draw()})));
    });
  };
  const scan=async()=>{
    const P=plugin();if(!P){notify("Lettura NFC disponibile solo nell'app Android");return}
    try{
      const st=await P.status();
      if(!st.supported){notify("Questo telefono non ha NFC");return}
      if(!st.enabled){notify("Attiva l'NFC nelle impostazioni del telefono");return}
      notify("Appoggia la carta sul retro del telefono…");
      const r=await P.scan(),res=parse(r.blocks),id=(r.idm||"").slice(-4).toUpperCase();
      if(!res.entries.length){notify("Carta letta ma senza movimenti riconoscibili");return}
      const s=load(),n=mergeInto(s,id,res);localStorage.setItem(KEY,JSON.stringify(s));draw();notify("Saldo "+yen(res.balance)+" · "+n+" nuovi movimenti");
    }catch(e){notify(e?.message||"Lettura non riuscita")}
  };
  draw();
  return el("div",{},heading("Carta IC","Saldo e ultimi movimenti di Suica, Pasmo e carte compatibili."),button("Leggi carta",scan,true),p("Funziona con carte fisiche. Le stazioni sono mostrate come codici linea-stazione. I dati restano solo su questo telefono.","muted"),box);
}
if(typeof window!=="undefined")window.TabiIcCard={available:()=>!!plugin(),view,parse,mergeInto};
if(typeof module!=="undefined")module.exports={parse,parseBlock,mergeInto};
})();



