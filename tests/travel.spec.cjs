const {test,expect}=require('@playwright/test');
const base=require('./fixture.cjs');
function fixture(){const t=JSON.parse(JSON.stringify(base));t.days=[
{id:'A',date:'2099-05-19',base:'Tokyo II · Centro',title:'Compleanno demo: Museo',status:'Compleanno / meteo',place:'tokyo',activities:[{text:'Visita al museo',wiki:'Sengaku-ji',done:false},{text:'Cena di compleanno',time:'Sera',done:false}]},
{id:'B',date:'2099-05-20',base:'Tokyo II · A/R',title:'Escursione al Fuji',status:'Meteo',place:'fuji',activities:[{text:'Visita al lago',wiki:'Lago Kawaguchi',done:false},{text:'Preparazione bagagli',time:'Sera',done:false}]}
];t.transports=[{id:'T8',day:'B',date:'2099-05-20',route:'Treno demo',status:'todo',currency:'JPY',open:'2099-04-20'}];return t}
const nav=(p,n)=>p.getByRole('navigation').getByRole('button',{name:new RegExp(n)});
async function more(p,n){await nav(p,'Altro').click();await p.getByRole('button',{name:n,exact:true}).click()}
async function day(p,n){await nav(p,'Itinerario').click();await p.getByRole('button',{name:new RegExp(n)}).click()}
test.beforeEach(async({page})=>{
 await page.route('https://api.open-meteo.com/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{daily:{time:['2099-05-19','2099-05-20'],weather_code:[0,61],temperature_2m_max:[22,19],temperature_2m_min:[15,12],precipitation_probability_max:[5,80],wind_speed_10m_max:[10,20]},hourly:{time:['2099-05-19T07:00','2099-05-20T07:00'],cloud_cover:[10,90],visibility:[20000,1000],precipitation_probability:[5,80],cloud_cover_low:[5,80],cloud_cover_mid:[5,80],cloud_cover_high:[10,90]}}}));
 await page.goto('/');
 await page.locator('input[type=file]').setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture()))});
 await expect(page.getByRole('heading',{name:base.title,exact:true})).toBeVisible();
});
test('map filters and directions remain usable without loading tiles',async({page},info)=>{
 await day(page,'Compleanno demo');
 await page.getByRole('button',{name:'Mappa della giornata'}).click();
 await expect(page.getByRole('heading',{name:'Sengaku-ji',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Lago Kawaguchi',exact:true})).toHaveCount(0);
 await page.getByLabel('Giornata della mappa').selectOption('B');
 await expect(page.getByRole('heading',{name:'Lago Kawaguchi',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Sengaku-ji',exact:true})).toHaveCount(0);
 await expect(page.getByRole('link',{name:'Indicazioni'}).first()).toHaveAttribute('href',/google.com\/maps\/dir/);
 await page.screenshot({path:info.outputPath('mappa-lista.png'),fullPage:true});
});
test('edit and swap keep date-locked events and transport consistent',async({page})=>{
 await day(page,'Compleanno demo');
 await page.getByText('Modifica programma',{exact:true}).click();
 await page.getByLabel('Nuova attività',{exact:true}).fill('Pausa demo');
 await page.getByRole('button',{name:'+ Aggiungi attività'}).click();
 await expect(page.getByRole('checkbox',{name:'Pausa demo'})).toBeVisible();
 await page.getByLabel('Giornata da scambiare').selectOption('B');
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Scambia programma'}).click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('tabi-trip-v1')));
 expect(saved.days[0].id).toBe('B');expect(saved.days[0].title).toBe('Compleanno demo: Escursione al Fuji');
 expect(saved.days[0].activities.some(a=>a.text==='Cena di compleanno')).toBe(true);
 expect(saved.days[1].activities.some(a=>a.text==='Preparazione bagagli')).toBe(true);
 expect(saved.transports[0].date).toBe('2099-05-19');expect(saved.transports[0].open).toBeUndefined();
 await page.reload();await nav(page,'Itinerario').click();
 await expect(page.getByRole('button',{name:/Compleanno demo: Escursione al Fuji/})).toBeVisible();
});
test('booked transport prevents day swap',async({page})=>{
 await nav(page,'Trasporti').click();await page.getByText('Dettagli e compilazione',{exact:true}).click();
 await page.getByLabel('Stato',{exact:true}).selectOption('booked');
 await day(page,'Compleanno demo');await page.getByText('Modifica programma',{exact:true}).click();
 await page.getByLabel('Giornata da scambiare').selectOption('B');
 await page.getByRole('button',{name:'Scambia programma'}).click();
 await expect(page.getByRole('status')).toContainText('Una tratta ha dati di prenotazione');
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('tabi-trip-v1')));
 expect(saved.days[0].id).toBe('A');
});
test('Fuji comparison and all passports persist',async({page},info)=>{
 await more(page,'Fuji Monitor');
 await expect(page.getByText('Favorevole',{exact:true})).toBeVisible();
 await expect(page.getByText('Sfavorevole',{exact:true})).toBeVisible();
 await page.screenshot({path:info.outputPath('fuji.png'),fullPage:true});
 await more(page,'Passaporti e wishlist');
 await page.getByLabel('Nome da aggiungere').fill('Tempio demo');
 await page.getByRole('button',{name:'Aggiungi',exact:true}).click();
 await page.getByText('Tempio demo',{exact:true}).click();
 await page.getByRole('checkbox',{name:'Raccolto'}).check();
 await page.getByRole('button',{name:'Food passport',exact:true}).click();
 await page.getByLabel('Nome da aggiungere').fill('Soba demo');
 await page.getByRole('button',{name:'Aggiungi',exact:true}).click();
 await page.getByRole('button',{name:'Shopping wishlist',exact:true}).click();
 await page.getByLabel('Nome da aggiungere').fill('Orologio demo');
 await page.getByRole('button',{name:'Aggiungi',exact:true}).click();
 await page.reload();await more(page,'Passaporti e wishlist');
 await expect(page.getByText('✓ Tempio demo',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Food passport',exact:true}).click();
 await expect(page.getByText('Soba demo',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Shopping wishlist',exact:true}).click();
 await expect(page.getByText('Orologio demo',{exact:true})).toBeVisible();
 await page.screenshot({path:info.outputPath('wishlist.png'),fullPage:true});
});
