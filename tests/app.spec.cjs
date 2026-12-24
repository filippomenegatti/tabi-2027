const {test, expect} = require('@playwright/test');
const fs = require('node:fs/promises');
const fixture = require('./fixture.cjs');

const errors = new WeakMap();
const nav = (page, name) => page.getByRole('navigation').getByRole('button',{name:new RegExp(name)});
const more = async (page,name) => {await nav(page,'Strumenti').click();await page.getByRole('button',{name,exact:true}).click()};
async function importTrip(page) {
 await page.locator('input[type=file]').setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
 await expect(page.getByRole('heading',{name:fixture.title,exact:true})).toBeVisible();
}
async function openDay(page,title='Passeggiata a Tokyo') {
 await nav(page,'Itinerario').click();
 await page.getByRole('button',{name:new RegExp(title)}).click();
}
test.beforeEach(async({page})=>{
 errors.set(page,[]);
 page.on('pageerror', e=>errors.get(page).push(e.message));
 await page.route('https://api.open-meteo.com/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{
 daily:{time:['2099-05-19','2099-05-20'],weather_code:[0,61],temperature_2m_max:[22,19],temperature_2m_min:[15,12],precipitation_probability_max:[5,80],wind_speed_10m_max:[10,20]},
 hourly:{time:['2099-05-19T07:00','2099-05-20T07:00'],cloud_cover:[10,90],visibility:[10000,1000],precipitation_probability:[5,80]}
 }}));
 await page.route('https://*.wikipedia.org/w/api.php?**',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{query:{pages:[{title:'Tokyo',extract:'Test enciclopedico sintetico.',fullurl:'https://it.wikipedia.org/wiki/Tokyo'}]}}}));
 await page.goto('/');
});
test.afterEach(async({page})=>expect(errors.get(page)).toEqual([]));

test('import, navigation and screenshots',async({page},info)=>{
 await expect(page.getByRole('heading',{name:'Importa il tuo viaggio'})).toBeVisible();
 await importTrip(page);
 await page.screenshot({path:info.outputPath('home.png'),fullPage:true});
 await openDay(page);
 await expect(page.getByRole('heading',{name:'Passeggiata a Tokyo'})).toBeVisible();
 await expect(page.getByText('Treno dimostrativo',{exact:true})).toBeVisible();
 await expect(page.getByText(/Sereno.*22/)).toBeVisible();
 await page.screenshot({path:info.outputPath('giornata.png'),fullPage:true});
 await nav(page,'Trasporti').click();
 await expect(page.getByRole('heading',{name:'Treno dimostrativo'})).toBeVisible();
 await page.getByText('Dettagli e compilazione',{exact:true}).click();
 await page.screenshot({path:info.outputPath('trasporti.png'),fullPage:true});
 await more(page,'Voli, hotel e contatti');
 await expect(page.getByRole('heading',{name:'Hotel dimostrativo'})).toBeVisible();
 await expect(page.getByText('Volo dimostrativo',{exact:true})).toBeVisible();
 await more(page,'Meteo');
 await expect(page.getByRole('heading',{name:'Meteo · Kawaguchiko'})).toBeVisible();
 await expect(page.getByText(/nuvolosità media/).first()).toBeVisible();
 await page.screenshot({path:info.outputPath('meteo.png'),fullPage:true});
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
});

test('transport changes survive reload and update budget',async({page})=>{
 await importTrip(page);
 await nav(page,'Trasporti').click();
 await page.getByText('Dettagli e compilazione',{exact:true}).click();
 await page.getByLabel('Stato',{exact:true}).selectOption('booked');
 await page.getByLabel('Partenza',{exact:true}).fill('09:15');
 await page.getByLabel('Arrivo',{exact:true}).fill('10:45');
 await page.getByLabel('Numero corsa',{exact:true}).fill('DEMO-42');
 await page.getByLabel('Carrozza / posti',{exact:true}).fill('2 / 4A');
 await page.getByLabel('Codice prenotazione',{exact:true}).fill('FAKE-123');
 await page.getByLabel('Importo totale per due',{exact:true}).fill('6000');
 await page.getByRole('button',{name:'Salva',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('Salvato');
 await page.reload();
 await nav(page,'Trasporti').click();
 await page.getByText('Dettagli e compilazione',{exact:true}).click();
 await expect(page.getByLabel('Partenza',{exact:true})).toHaveValue('09:15');
 await expect(page.getByLabel('Codice prenotazione',{exact:true})).toHaveValue('FAKE-123');
 await expect(page.getByLabel('Stato',{exact:true})).toHaveValue('booked');
 await more(page,'Budget e spese');
 await expect(page.locator('.big').filter({hasText:/6[.\s]?000/})).toBeVisible();
});

test('activity, notes and checklist persist',async({page})=>{
 await importTrip(page);
 await openDay(page);
 await page.getByRole('checkbox',{name:/Visita al parco/}).check();
 await page.getByLabel('Note personali').fill('Nota dimostrativa');
 await page.getByLabel('Note personali').blur();
 await more(page,'Preparativi');
 await page.getByRole('checkbox',{name:'Verificare documenti'}).check();
 await expect(page.getByText('1 di 1 completati')).toBeVisible();
 await page.reload();
 await openDay(page);
 await expect(page.getByRole('checkbox',{name:/Visita al parco/})).toBeChecked();
 await expect(page.getByLabel('Note personali')).toHaveValue('Nota dimostrativa');
 await more(page,'Preparativi');
 await expect(page.getByRole('checkbox',{name:'Verificare documenti'})).toBeChecked();
});

test('Wikipedia and weather handle deterministic API data',async({page})=>{
 await importTrip(page);
 await openDay(page);
 await expect(page.getByText(/Sereno.*22/)).toBeVisible();
 await page.getByRole('button',{name:'Scheda culturale'}).click();
 await page.getByRole('button',{name:'Carica approfondimento'}).click();
 await expect(page.getByText('Test enciclopedico sintetico.')).toBeVisible();
 await expect(page.getByRole('link',{name:'Articolo Wikipedia'})).toHaveAttribute('href','https://it.wikipedia.org/wiki/Tokyo');
 await page.reload();
 await openDay(page);
 await page.getByRole('button',{name:'Scheda culturale'}).click();
 await expect(page.getByText('Test enciclopedico sintetico.')).toBeVisible();
});

test('rejects invalid import and exports valid backup',async({page},info)=>{
 await page.locator('input[type=file]').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"schema":999}')});
 await expect(page.getByRole('status')).toContainText('File non valido');
 await importTrip(page);
 await page.getByRole('button',{name:'Impostazioni'}).click();
 const downloadPromise=page.waitForEvent('download');
 await page.getByRole('button',{name:'Esporta backup JSON'}).click();
 const download=await downloadPromise;
 const path=info.outputPath('backup-demo.json');
 await download.saveAs(path);
 const data=JSON.parse(await fs.readFile(path,'utf8'));
 expect(data.schema).toBe(1);
 expect(data.days).toHaveLength(2);
 expect(data.title).toBe(fixture.title);
});

test('expense registration and deletion',async({page})=>{
 await importTrip(page);
 await more(page,'Budget e spese');
 await page.getByLabel('Descrizione',{exact:true}).fill('Pranzo demo');
 await page.getByLabel('Importo',{exact:true}).fill('1200');
 await page.getByRole('button',{name:'Aggiungi spesa'}).click();
 await expect(page.getByRole('heading',{name:'Pranzo demo'})).toBeVisible();
 await page.reload();
 await more(page,'Budget e spese');
 await expect(page.getByRole('heading',{name:'Pranzo demo'})).toBeVisible();
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Elimina',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Pranzo demo'})).toHaveCount(0);
});

test('offline reload retains itinerary and saved transport',async({page,context,browserName})=>{
 test.skip(browserName==='webkit','Service worker offline emulation is covered by Chromium; iOS offline requires real-device validation.');
 await importTrip(page);
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await nav(page,'Trasporti').click();
 await page.getByText('Dettagli e compilazione',{exact:true}).click();
 await page.getByLabel('Codice prenotazione',{exact:true}).fill('OFFLINE-DEMO');
 await page.getByRole('button',{name:'Salva',exact:true}).click();
 await context.setOffline(true);
 await page.reload();
 await expect(page.getByRole('heading',{name:fixture.title,exact:true})).toBeVisible();
 await nav(page,'Trasporti').click();
 await page.getByText('Dettagli e compilazione',{exact:true}).click();
 await expect(page.getByLabel('Codice prenotazione',{exact:true})).toHaveValue('OFFLINE-DEMO');
 await context.setOffline(false);
});

test('offline copy repairs itself after the caches are deleted',async({page,context,browserName})=>{
 test.skip(browserName==='webkit','Service worker offline emulation is covered by Chromium; iOS offline requires real-device validation.');
 await importTrip(page);
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 // The origin is shared with other apps, and browsers may evict caches: one online visit must be enough.
 await page.evaluate(async()=>{for(const k of await caches.keys())await caches.delete(k)});
 await page.reload();
 await expect.poll(()=>page.evaluate(async()=>(await Promise.all(['./index.html','./app.js','./views.js','./style.css'].map(u=>caches.match(u)))).every(Boolean))).toBe(true);
 await context.setOffline(true);
 await page.reload();
 await expect(page.getByRole('heading',{name:fixture.title,exact:true})).toBeVisible();
 await context.setOffline(false);
});
