window.createTabiViews = function createTabiViews(ctx){
"use strict";
const {el,card,p,h,button,badge,row,link,links,map,field,select,tick,heading,dateFmt,today,notify,save,go,days,transports,checks,fetchWeather,guideData}=ctx;
const F=window.TABI_FEATURES,getTrip=ctx.trip,getSelected=ctx.selected;
let activeMap=null,leafletPromise=null;
function disposeMap(){if(activeMap){activeMap.remove();activeMap=null}}
function leaflet(){if(window.L)return Promise.resolve(window.L);if(leafletPromise)return leafletPromise;leafletPromise=new Promise((resolve,reject)=>{
 const css=el("link",{rel:"stylesheet",href:"https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",integrity:"sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=",crossorigin:"anonymous"});document.head.append(css);
 const script=el("script",{src:"https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",integrity:"sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=",crossorigin:"anonymous"});
 script.onload=()=>window.L?resolve(window.L):reject(Error("Mappa non disponibile"));script.onerror=()=>reject(Error("Mappa non disponibile"));document.head.append(script);
 }).catch(e=>{leafletPromise=null;throw e});return leafletPromise}
function directions(x){return link("Indicazioni","https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(x.name+" Giappone"))}
function mapView(){
 const trip=getTrip(),area=el("div",{class:"travel-map","aria-label":"Mappa interattiva"}),list=el("div",{}),status=p("La lista dei luoghi è disponibile anche offline.","muted");
 let pos=null,loaded=false;
 const day=el("select",{"aria-label":"Giornata della mappa"},el("option",{value:"",text:"Tutto il viaggio"}),days().map(d=>el("option",{value:d.id,text:dateFmt(d.date)+" · "+d.title})));
 day.value=getSelected()||"";
 const category=el("select",{"aria-label":"Categoria della mappa"},el("option",{value:"",text:"Tutte le categorie"}),[...new Set(F.mapPoints(trip,"","",guideData).map(x=>x.kind))].sort().map(v=>el("option",{value:v,text:v})));
 function draw(){
  const points=F.mapPoints(trip,day.value,category.value,guideData);if(pos)points.sort((a,b)=>F.distance(pos,a)-F.distance(pos,b));
  list.replaceChildren(p(points.length+" luoghi · coordinate indicative","muted"),...points.map(x=>card(row(h(x.name,3),badge(x.kind)),pos?p(F.distance(pos,x).toFixed(1)+" km in linea d'aria","muted"):null,links(directions(x),guideData[x.name]?button("Scheda culturale",()=>go("explore",x.name)):null))));
  if(!points.length)list.append(p("Nessun punto per il filtro selezionato."));
  if(!loaded||!area.isConnected||!window.L)return;
  disposeMap();const L=window.L,m=activeMap=L.map(area,{scrollWheelZoom:false});
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(m);
  const bounds=[];
  for(const x of points){const latlng=[x.lat,x.lon];bounds.push(latlng);L.circleMarker(latlng,{radius:8,color:"#fff",weight:2,fillColor:x.kind==="Hotel"?"#48675b":"#a63b32",fillOpacity:1}).addTo(m).bindPopup(el("div",{},h(x.name,3),p(x.kind),directions(x)))}
  if(pos)L.circleMarker([pos.lat,pos.lon],{radius:8,color:"#286bc0",fillOpacity:1}).addTo(m).bindTooltip("La tua posizione");
  if(bounds.length)m.fitBounds(bounds,{padding:[22,22],maxZoom:15});else m.setView([36,138],6);
  setTimeout(()=>{if(activeMap===m)m.invalidateSize()},30);
 }
 day.addEventListener("change",draw);category.addEventListener("change",draw);
 const load=button("Carica mappa",async()=>{if(!navigator.onLine){status.textContent="Offline: usa la lista dei luoghi.";return}load.disabled=true;status.textContent="Caricamento cartografia…";try{await leaflet();if(!area.isConnected)return;loaded=true;status.textContent="Cartografia online · OpenStreetMap. I punti sono indicativi; verifica gli ingressi.";draw()}catch{status.textContent="Cartografia non disponibile. La lista resta utilizzabile."}finally{load.disabled=false}},true);
 const locate=button("Vicino a me",()=>{if(!navigator.geolocation){status.textContent="Geolocalizzazione non disponibile.";return}navigator.geolocation.getCurrentPosition(x=>{if(!area.isConnected)return;pos={lat:x.coords.latitude,lon:x.coords.longitude};status.textContent="Ordinato per distanza in linea d'aria. Posizione non salvata.";draw()},()=>{status.textContent="Posizione non disponibile o permesso negato."},{timeout:10000,maximumAge:60000})});
 draw();
 return el("div",{},heading("Mappa","Filtra le tappe, esplora e trova i luoghi più vicini."),card(day,category,row(load,locate,button("Rimuovi posizione",()=>{pos=null;draw();status.textContent="Posizione rimossa."})),status,area),list)
}
function dayEdit(d){
 const trip=getTrip(),name=el("input",{"aria-label":"Nuova attività",placeholder:"Aggiungi una visita, una pausa…"}),time=el("input",{type:"time","aria-label":"Orario nuova attività"});
 const refresh=()=>{save();go("itinerary",d.id);document.querySelector("#day-edit")?.setAttribute("open","")};
 const editList=d.activities.map((a,i)=>{
  const title=el("input",{"aria-label":"Attività "+(i+1),value:a.text});title.addEventListener("change",()=>{if(title.value.trim()){a.text=title.value.trim();save()}else title.value=a.text});
  return card(title,field("Orario indicativo",a.time||"",v=>{a.time=v;save()}),row(el("button",{type:"button","aria-label":"Sposta attività "+(i+1)+" in alto",disabled:i===0?"":null,onclick:()=>{if(F.moveActivity(d.activities,i,i-1))refresh()},text:"↑"}),el("button",{type:"button","aria-label":"Sposta attività "+(i+1)+" in basso",disabled:i===d.activities.length-1?"":null,onclick:()=>{if(F.moveActivity(d.activities,i,i+1))refresh()},text:"↓"}),button("Elimina",()=>{if(confirm("Eliminare questa attività?")){d.activities.splice(i,1);refresh()}})));
 });
 const candidates=days().filter(x=>x.id!==d.id&&x.date>="2027-05-30"&&x.date<="2027-06-02");
 const target=el("select",{"aria-label":"Giornata da scambiare"},el("option",{value:"",text:"Scegli una giornata"}),candidates.map(x=>el("option",{value:x.id,text:dateFmt(x.date)+" · "+x.title})));
 const swap=button("Scambia programma",()=>{const result=F.swapPlan(trip,d.id,target.value);if(!result.ok)return notify(result.reason);if(!confirm("Scambiare "+dateFmt(result.a.date)+" e "+dateFmt(result.b.date)+"? I programmi e le tratte non prenotate seguiranno la nuova data. Verifica compleanni, cene e orari."))return;F.swapDays(trip,d.id,target.value);refresh();notify("Giornate scambiate. Ricontrolla le vendite dei trasporti.")});
 return el("details",{class:"card",id:"day-edit"},el("summary",{text:"Modifica programma"}),p("Le modifiche vengono salvate e sincronizzate. Spostare una visita non modifica un biglietto.","muted"),editList,name,time,button("+ Aggiungi attività",()=>{if(!name.value.trim())return notify("Inserisci il nome");d.activities.push({text:name.value.trim(),time:time.value,done:false});refresh()},true),d.date>="2027-05-30"&&d.date<="2027-06-02"?el("div",{},h("Scambia giornate",3),p("Solo nel soggiorno finale a Tokyo. Le prenotazioni compilate bloccano lo scambio; controlla anche cene e compleanni.","muted"),target,swap):null)
}
function fujiMonitor(){
 const trip=getTrip(),loc=trip.places.find(x=>x.id==="fuji");if(!loc)return card(p("Destinazione Fuji non configurata.","muted"));
 const box=el("div",{}),candidate=days().filter(d=>d.date>="2027-05-30"&&d.date<="2027-06-02");
 const show=()=>{box.replaceChildren();const c=ctx.cache()["weather:"+loc.id];if(c)box.append(p("Aggiornato "+new Date(c.at).toLocaleString("it-IT"),"muted"));for(const d of candidate){const m=F.morning(c?.data,d.date);box.append(card(row(h(dateFmt(d.date),3),badge(m?.label||"Non disponibile")),p(d.title,"muted"),m?p("Nuvole "+Math.round(m.cloud)+"% · pioggia "+Math.round(m.rain)+"% · visibilità "+(m.vis/1000).toFixed(1)+" km"):p("Data fuori previsione o dati insufficienti.","muted"),m&&m.low!=null?p("Nuvole basse / medie / alte: "+[m.low,m.mid,m.high].map(x=>x==null?"—":Math.round(x)+"%").join(" / "),"muted"):null,button("Apri giornata",()=>go("itinerary",d.id))))}};
 const update=async(force=false)=>{if(!navigator.onLine)return notify("Offline: ultime previsioni conservate.");try{await fetchWeather(loc,force);show()}catch{notify("Previsioni non disponibili")}};
 show();if(navigator.onLine)update();
 return el("div",{},heading("Fuji Monitor","Scegli il giorno con condizioni più promettenti"),card(p("Confronto 7–10, ora giapponese. Indicatore orientativo: non è una probabilità di vedere il vulcano e non sposta automaticamente le prenotazioni."),box,button("Aggiorna confronto",()=>update(true),true),links(link("Webcam e informazioni sul Fuji","https://www.fujigoko.tv/"),link("Fonte Open-Meteo","https://open-meteo.com/"))))
}
function passportView(){
 const trip=getTrip(),selected=getSelected(),kind=["goshuin","food","shopping"].includes(selected)?selected:"goshuin",data=F.extras(trip),records=data[kind],names={goshuin:"Goshuin passport",food:"Food passport",shopping:"Shopping wishlist"};
 const choices=kind==="goshuin"?[...new Set(days().flatMap(d=>d.activities.map(a=>a.wiki).filter(t=>["Tempio","Santuario"].includes(guideData[t]?.category))))]:kind==="food"?F.foods.map(x=>x.name):[];
 const name=el("input",{"aria-label":"Nome da aggiungere",placeholder:kind==="goshuin"?"Tempio o santuario":kind==="food"?"Specialità":"Oggetto o negozio"});
 const region=el("input",{"aria-label":"Luogo","placeholder":"Città / negozio"}),notes=el("textarea",{"aria-label":"Note nuova voce",placeholder:"Note, dettagli, ricordi…"});
 const add=(n,where="",detail="")=>{if(!n.trim())return notify("Inserisci un nome");if(records.some(x=>x.name===n.trim()&&x.where===where.trim()))return notify("Voce già presente");records.push({id:crypto.randomUUID(),name:n.trim(),where:where.trim(),notes:detail,date:"",done:false,rating:""});save();go("passport",kind)};
 const entries=records.map(x=>el("details",{class:"passport-entry"},el("summary",{text:(x.done?"✓ ":"")+x.name+(x.where?" · "+x.where:"")}),tick(kind==="goshuin"?"Raccolto":kind==="food"?"Assaggiato":"Acquistato",x.done,v=>{x.done=v;if(v&&!x.date)x.date=today();save();go("passport",kind)}),field("Data",x.date,v=>{x.date=v;save()},"date"),field("Luogo",x.where,v=>{x.where=v;save()}),kind==="food"?select("Valutazione",x.rating||"",[["","Non valutato"],...["1","2","3","4","5"].map(v=>[v,v+" / 5"])],v=>{x.rating=v;save()}):null,field("Note",x.notes,v=>{x.notes=v;save()},"textarea"),links(map(x.where||x.name)),button("Elimina voce",()=>{if(confirm("Eliminare questa voce?")){records.splice(records.indexOf(x),1);save();go("passport",kind)}})));
 const suggestions=choices.length?card(h("Suggerimenti"),choices.filter(n=>!records.some(x=>x.name===n)).map(n=>{const f=F.foods.find(x=>x.name===n);return row(el("div",{},h(n,3),f?p(f.region+" · "+f.description,"muted"):null),button("+",()=>add(n,f?.region||"",f?.description||""))) })):kind==="shopping"?card(h("Idee"),["Manga e anime","Orologi vintage","Skincare e cosmetici","Abbigliamento vintage","Librerie e vinili"].filter(n=>!records.some(x=>x.name===n)).map(n=>row(p(n),button("+",()=>add(n))))):null;
 return el("div",{},heading(names[kind],"Piccole collezioni e scoperte del viaggio"),row(...Object.entries(names).map(([k,t])=>button(t,()=>go("passport",k),k===kind))),card(row(h("Le tue voci"),badge(records.filter(x=>x.done).length+" / "+records.length)),entries,records.length?null:p("Ancora nessuna voce. Aggiungi qualcosa da ricordare.","muted")),suggestions,card(h("Nuova voce"),name,region,notes,button("Aggiungi",()=>add(name.value,region.value,notes.value),true)))
}
function practicalView(){return el("div",{},heading("Promemoria","Le prossime verifiche prima della partenza"),card(h("Prenotazioni"),transports().filter(t=>!["booked","skip"].includes(t.status)).sort((a,b)=>(a.open||"9999").localeCompare(b.open||"9999")).map(t=>row(el("div",{},h(t.route,3),p(t.open?dateFmt(t.open)+" · apertura indicativa":"Data da verificare","muted")),button("Apri",()=>go("transport",t.id))))),card(h("Da ricordare"),checks().filter(x=>!x.done).map(x=>p("• "+x.text)),button("Apri checklist",()=>go("checklist"))),card(p("Promemoria nell'app, non notifiche push. Le date di vendita devono essere confermate dagli operatori.","muted")))}
return {disposeMap,mapView,dayEdit,fujiMonitor,passportView,practicalView};
};
