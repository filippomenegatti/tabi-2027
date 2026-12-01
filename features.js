window.TABI_FEATURES = (function createTabiFeatures(){
 const coords=[
 ["Ameya-Yokochō",35.709,139.774],["Cimitero di Yanaka",35.725,139.770],["Koishikawa Kōrakuen",35.705,139.749],["Kagurazaka",35.702,139.739],["Tokyo Metropolitan Government Building",35.6896,139.692],["Ōi Racecourse",35.594,139.748],["Sengaku-ji",35.637,139.737],["Zōjō-ji",35.6586,139.748],["Hie-jinja Tokyo",35.6747,139.739],["Kichijōji",35.703,139.580],["Nakano Broadway",35.709,139.666],["Shinkyō Bridge",36.754,139.604],["Rinnō-ji",36.757,139.600],["Nikkō Tōshō-gū",36.758,139.599],["Futarasan-jinja",36.7585,139.596],["Taiyūin Mausoleum",36.758,139.594],["Castello di Matsumoto",36.238,137.969],["Matsumoto",36.233,137.970],["Kamikōchi",36.248,137.638],["Zenkō-ji",36.662,138.188],["Nagamachi Kanazawa",36.561,136.650],["Oyama-jinja Kanazawa",36.566,136.655],["Shirakawa-gō",36.257,136.906],["Ogimachi Shirakawa-go",36.259,136.908],["Higashi Chaya Kanazawa",36.572,136.667],["Kenroku-en",36.562,136.662],["Castello di Kanazawa",36.565,136.659],["Omicho Market",36.571,136.656],["Hase-dera Kamakura",35.312,139.533],["Kōtoku-in",35.316,139.536],["Tsurugaoka Hachimangū",35.326,139.556],["Meiji Jingū",35.676,139.699],["Harajuku",35.670,139.705],["Omotesandō",35.665,139.712],["Gōtoku-ji",35.648,139.647],["Shimokitazawa",35.661,139.667],["Lago Kawaguchi",35.513,138.755],["Chūreitō Pagoda",35.501,138.801],
 ["Yanaka Ginza",35.727,139.765],["Zenkokuji",35.700,139.740],["Shiba Park",35.654,139.749],["Inokashira Park",35.700,139.574],["Nawate-dōri",36.235,137.970],["Nakamachi",36.233,137.971],["Yohashira-jinja",36.235,137.971],["Taishō Pond",36.232,137.625],["Kappa Bridge",36.249,137.638],["Wada House",36.259,136.907],["Shiroyama Viewpoint",36.264,136.908],["Kazue-machi",36.571,136.665],["Nomura Residence",36.562,136.650],["Komachi-dōri",35.323,139.552],["Cat Street Tokyo",35.666,139.705],["Oishi Park",35.525,138.746],["Tōgō-jinja",35.673,139.705],["Nezu-jinja",35.720,139.761],["Senda-ke Garden",36.562,136.650],
 ["MONday Apart Premium AKIHABARA ASAKUSABASHI Station",35.698,139.782],["Richmond Hotel Matsumoto",36.233,137.966],["Sotetsu Fresa Inn Nagano-Zenkojiguchi",36.644,138.187],["The Square Hotel Kanazawa",36.570,136.656],["Dai-ichi Hotel Tokyo",35.669,139.758]
 ];
 const normalize=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
 const index=new Map(coords.map(([name,lat,lon])=>[normalize(name),{name,lat,lon}]));
 const aliases={"yanakacemetery":"cimiterodiyanaka","matsumotocastle":"castellodimatsumoto","kanazawacastle":"castellodikanazawa","hieshrine":"hiejinjatokyo","hiejinja":"hiejinjatokyo","meijishrine":"meijijingu","gotokuji":"gotokuji","hasedera":"hasederakamakura","lakekawaguchi":"lagokawaguchi","kawaguchiko":"lagokawaguchi","nikkotoshogu":"nikkotoshogu","toshogu":"nikkotoshogu","shinkyo":"shinkyobridge","nagamachi":"nagamachikanazawa","higashichaya":"higashichayakanazawa","oyamajinja":"oyamajinjakanazawa","shirakawagoogimachi":"ogimachishirakawago","oi":"oiracecourse","ameyoko":"ameyayokocho","tokyocityfleamarket":"oiracecourse","tokyometropolitangovernmentbuilding":"tokyometropolitangovernmentbuilding"};
 function point(name){const k=normalize(name);return index.get(k)||index.get(aliases[k])||null}
 function distance(a,b){const r=Math.PI/180,dy=(b.lat-a.lat)*r,dx=(b.lon-a.lon)*r;const v=Math.sin(dy/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dx/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,v))))}
 function mapPoints(trip,dayId,cat,guide={}){
  const ds=trip.days.filter(d=>!dayId||d.id===dayId),out=new Map();
  function add(name,kind,p,day){if(!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lon))return;const key=kind+":"+normalize(name);if(!out.has(key))out.set(key,{name,kind,lat:p.lat,lon:p.lon,days:[]});if(day&&!out.get(key).days.includes(day))out.get(key).days.push(day)}
  for(const d of ds){
   const loc=trip.places.find(x=>x.id===d.place);if(loc)add(loc.name,"Destinazione",loc,d.id);
   for(const a of d.activities){const name=a.wiki||a.map;if(!name)continue;const pos=point(a.map)||point(a.wiki);const g=guide[a.wiki]||{};add(name,g.category||"Attrazione",pos,d.id);if(g.near)add(g.near,"Chicca",point(g.near),d.id)}
  }
  for(const hotel of trip.hotels||[]){if(!dayId)add(hotel.name,"Hotel",point(hotel.name));}
  return [...out.values()].filter(x=>!cat||x.kind===cat)
 }
 function swapPlan(trip,aId,bId){
  const a=trip.days.find(d=>d.id===aId),b=trip.days.find(d=>d.id===bId);
  if(!a||!b||a===b)return {ok:false,reason:"Seleziona due giornate diverse."};
  // Only interchange days in the final Tokyo stay: no hotel moves or airport days.
  const allowed=d=>d.date>="2027-05-30"&&d.date<="2027-06-02"&&/tokyo/i.test(d.base||"");
  if(!allowed(a)||!allowed(b)||!normalize(a.base).startsWith("tokyoii")||!normalize(b.base).startsWith("tokyoii"))return {ok:false,reason:"Scambio consentito solo nel soggiorno finale a Tokyo (30 maggio–2 giugno), senza cambi hotel."};
  const moved=trip.transports.filter(t=>[a.id,b.id].includes(t.day)||[a.date,b.date].includes(t.date));
  if(moved.some(t=>t.status==="booked"||t.reference||t.purchased||t.departure||t.returnDeparture))return {ok:false,reason:"Una tratta ha dati di prenotazione: verifica e modifica il biglietto prima di spostare la giornata."};
  return {ok:true,a,b,moved}
 }
 function swapDays(trip,aId,bId){const plan=swapPlan(trip,aId,bId);if(!plan.ok)return plan;const {a,b,moved}=plan,ad=a.date,bd=b.date;for(const t of moved){const target=t.day===a.id?bd:t.day===b.id?ad:t.date===ad?bd:ad;t.date=target;t.day=target===bd?a.id:b.id;if(t.open){delete t.open;t.notes=[t.notes,"Data apertura vendite da ricontrollare dopo lo scambio."].filter(Boolean).join("\n")}}a.date=bd;b.date=ad;trip.days.sort((x,y)=>x.date.localeCompare(y.date));return {ok:true}}
 function moveActivity(list,i,j){if(i<0||j<0||i>=list.length||j>=list.length)return false;const [item]=list.splice(i,1);list.splice(j,0,item);return true}
 function morning(data,date){const h=data?.hourly;if(!Array.isArray(h?.time))return null;const idx=h.time.flatMap((s,i)=>s.startsWith(date)&&Number(s.slice(11,13))>=7&&Number(s.slice(11,13))<=10?[i]:[]);if(!idx.length)return null;const avg=k=>{const values=idx.map(i=>h[k]?.[i]).filter(Number.isFinite);return values.length?values.reduce((a,b)=>a+b,0)/values.length:null};const cloud=avg("cloud_cover"),rain=avg("precipitation_probability"),vis=avg("visibility"),low=avg("cloud_cover_low"),mid=avg("cloud_cover_mid"),high=avg("cloud_cover_high");if([cloud,rain,vis].some(v=>v===null))return null;const label=cloud<=30&&rain<=20&&vis>=10000?"Favorevole":cloud>=75||rain>=65||vis<3000?"Sfavorevole":"Incerto";return {cloud,rain,vis,low,mid,high,label}}
 const foods=[
 {name:"Yuba",region:"Nikkō",description:"Sfoglia ricavata dal latte di soia, delicata e morbida."},{name:"Sanzoku-yaki",region:"Matsumoto",description:"Pollo marinato con aglio e soia e fritto."},{name:"Soba",region:"Nagano / Matsumoto",description:"Tagliatelle di grano saraceno, in brodo o fredde."},{name:"Oyaki",region:"Nagano",description:"Focaccine ripiene di verdure o miso."},{name:"Jibuni",region:"Kanazawa",description:"Stufato con brodo denso, carne e verdure."},{name:"Oden",region:"Kanazawa",description:"Ingredienti cotti nel brodo dashi."},{name:"Hōba miso",region:"Shirakawa-gō",description:"Miso scaldato su una foglia di magnolia."},{name:"Hida beef",region:"Shirakawa-gō",description:"Manzo locale."},{name:"Shirasu",region:"Kamakura",description:"Piccoli pesci bianchi, serviti anche su riso."}
 ];
 function extras(trip){if(!trip.extras||typeof trip.extras!=="object"||Array.isArray(trip.extras))trip.extras={};for(const k of ["goshuin","food","shopping"])if(!Array.isArray(trip.extras[k]))trip.extras[k]=[];return trip.extras}
 return {point,distance,mapPoints,swapPlan,swapDays,moveActivity,morning,foods,extras};
})();
