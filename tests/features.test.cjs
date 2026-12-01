const fs=require('node:fs');const vm=require('node:vm');const path=require('node:path');const window={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','features.js'),'utf8'),{window});
const checks=(function runChecks(F){
 const tests=[];function check(v,n){if(!v)throw Error(n);tests.push(n)}
 const fixture={days:[{id:"A",date:"2099-05-10",base:"Tokyo II · Centro",title:"Compleanno demo: Museo",status:"Compleanno / meteo",activities:[{text:"Museo",wiki:"Sengaku-ji"},{text:"Cena di compleanno",time:"Sera"}]},{id:"B",date:"2099-05-12",base:"Tokyo II · A/R",title:"Lago",status:"Meteo",activities:[{text:"Lago",wiki:"Lago Kawaguchi"},{text:"Preparazione bagagli",time:"Sera"}]},{id:"C",date:"2099-05-13",base:"Cambio hotel",title:"Trasferimento",activities:[]}],transports:[{id:"T",day:"B",date:"2099-05-12",open:"2099-04-12",status:"todo"}],hotels:[{name:"Hotel Demo",base:"Tokyo II",lat:35.6,lon:139.7}],places:[]};
 check(F.point("Gōtokuji")!==null,"normalizzazione coordinate");
 check(F.point("Luogo inesistente")===null,"nessun punto inventato per un nome sconosciuto");
 check(Math.abs(F.distance({lat:0,lon:0},{lat:0,lon:1})-111.195)<.1,"distanza");
 check(F.mapPoints(fixture,"A","").length===2,"filtro mappa e hotel");
 check(F.mapPoints(fixture,"B","Hotel").length===1,"filtro hotel");
 check(F.swapPlan(fixture,"A","B").ok,"stessa base con etichette diverse");
 check(!F.swapPlan(fixture,"A","C").ok,"blocco cambio hotel");
 let copy=JSON.parse(JSON.stringify(fixture));copy.transports[0].status="booked";check(!F.swapDays(copy,"A","B").ok&&copy.days[0].id==="A","blocco prenotazione");
 copy=JSON.parse(JSON.stringify(fixture));check(F.swapDays(copy,"A","B").ok,"scambio programma");
 check(copy.days[0].id==="B"&&copy.transports[0].date==="2099-05-10"&&copy.transports[0].day==="B"&&!copy.transports[0].open,"aggiornamento tratta");
 check(copy.days[0].activities.some(a=>a.text==="Cena di compleanno")&&copy.days[1].activities.some(a=>a.text==="Preparazione bagagli"),"attività fisse conservate");
 check(copy.days[0].title==="Compleanno demo: Lago"&&copy.days[1].title==="Museo","compleanno resta alla data");
 check(F.swapDays(copy,"B","A").ok&&copy.days[0].title==="Compleanno demo: Museo","scambio reversibile");
 const a=[1,2,3];check(F.moveActivity(a,2,0)&&a.join()==="3,1,2","riordino");check(!F.moveActivity(a,0,-1),"limiti riordino");
 const date="2099-05-10",data={hourly:{time:[date+"T06:00",date+"T07:00",date+"T10:00"],cloud_cover:[100,10,20],precipitation_probability:[100,5,10],visibility:[100,20000,20000]},daily:{time:[date],weather_code:[61],temperature_2m_min:[4],temperature_2m_max:[13],precipitation_probability_max:[80],wind_speed_10m_max:[25]}};
 check(F.morning(data,date).cloud===15&&F.morning(data,date).label==="Favorevole","Fuji: mattino");
 check(F.morning(data,"2099-05-11")===null,"Fuji: data assente");
 check(F.dayRisk(data,date).label==="Criticità da verificare","montagna: pioggia");
 check(F.dayRisk(data,"2099-05-11")===null,"montagna: data assente");
 check(F.extras(fixture).goshuin.length===0,"compatibilità schema storico");
 F.extras(fixture).food.push({name:"Soba"});check(F.extras(fixture).food.length===1,"registro non azzerato");
 return tests;
})(window.TABI_FEATURES);console.log(checks.length+' feature assertions passed');
