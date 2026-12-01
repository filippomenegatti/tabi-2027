const {test,expect}=require('@playwright/test');
const fixture=require('./fixture.cjs');
const load=async page=>{await page.goto('/');await page.locator('input[type=file]').setInputFiles({name:'t.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});await expect(page.getByRole('heading',{name:fixture.title,exact:true})).toBeVisible()};

test('home shows next step, progress and shortcuts before the trip',async({page})=>{
 await load(page);
 await expect(page.getByText('PROSSIMO PASSO')).toBeVisible();
 await expect(page.getByRole('button',{name:/Trasporti acquistati/})).toBeVisible();
 await expect(page.getByRole('button',{name:'Budget',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Budget',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Budget',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'‹ Strumenti'}).click();
 await expect(page.getByRole('heading',{name:'Strumenti',exact:true})).toBeVisible();
});

test('home highlights the current activity during the trip',async({page})=>{
 await page.clock.setFixedTime(new Date('2099-05-19T03:00:00Z'));
 await load(page);
 await expect(page.getByText('Giorno 1 di 2')).toBeVisible();
 await expect(page.getByText(/^ORA · /)).toBeVisible();
 await expect(page.getByRole('button',{name:'Apri la giornata'})).toBeVisible();
});

test('tools lists every tool and settings groups appearance, cloud and data',async({page})=>{
 await load(page);
 await page.getByRole('navigation').getByRole('button',{name:'Strumenti'}).click();
 for(const n of ['Mappa','Budget e spese','Preparativi','Meteo','Voli, hotel e contatti','Promemoria e scadenze','Collezioni','Monte Fuji'])await expect(page.getByRole('button',{name:n,exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Impostazioni'}).click();
 await expect(page.getByRole('heading',{name:'Aspetto'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Dati e privacy'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Esporta backup JSON'})).toBeVisible();
});

test('settings are reachable without a trip',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Impostazioni'}).click();
 await expect(page.getByRole('heading',{name:'Aspetto'})).toBeVisible();
 await expect(page.locator('input[type=file]')).toHaveCount(1);
});
