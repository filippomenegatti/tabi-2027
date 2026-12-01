// Synthetic itinerary only: never commit private travel exports or real booking codes.
module.exports = {
 schema:1,title:'Viaggio dimostrativo',
 days:[
  {id:'D1',date:'2099-05-19',title:'Passeggiata a Tokyo',base:'Tokyo',place:'tokyo',status:'Definito',activities:[{time:'09:00',text:'Visita al parco',wiki:'Tokyo',done:false}]},
  {id:'D2',date:'2099-05-20',title:'Escursione al Fuji',base:'Tokyo',place:'fuji',status:'Flessibile',activities:[{text:'Passeggiata al lago',done:false}],alternative:'Museo'}
 ],
 transports:[{id:'T1',day:'D1',date:'2099-05-19',route:'Treno dimostrativo',service:'Treno',status:'todo',roundTrip:true,currency:'JPY',open:'2099-04-19',url:'https://example.com/'}],
 checklist:[{text:'Verificare documenti',done:false}],
 places:[{id:'tokyo',name:'Tokyo',lat:35.68,lon:139.69},{id:'fuji',name:'Kawaguchiko',lat:35.51,lon:138.75}],
 flights:['Volo dimostrativo'],
 hotels:[{name:'Hotel dimostrativo',dates:'19–20 maggio',base:'Tokyo',detail:'Dati fittizi'}],
 expenses:[],food:['Soba'],budget:'Budget di esempio'
};
