const {test,expect}=require('@playwright/test');
const fixture=require('./fixture.cjs');
test('guide search, local content and licensed photo metadata',async({page})=>{
 const demo=JSON.parse(JSON.stringify(fixture));
 demo.days[0].activities.push({text:'Visita a un castello',wiki:'Castello di Matsumoto',done:false});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://*.wikipedia.org/w/api.php?**',async r=>{
  const q=new URL(r.request().url()).searchParams;
  expect(Number(q.get('exchars'))).toBeLessThanOrEqual(1200);
  await r.fulfill({headers:{'access-control-allow-origin':'*'},json:{query:{pages:[{title:'Castello di Matsumoto',extract:'Estratto di prova.',fullurl:'https://it.wikipedia.org/wiki/Castello_di_Matsumoto',pageimage:'Example.jpg'}]}}});
 });
 await page.route('https://commons.wikimedia.org/w/api.php?**',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{query:{pages:[{imageinfo:[{mime:'image/jpeg',thumburl:'https://upload.wikimedia.org/example.jpg',descriptionurl:'https://commons.wikimedia.org/wiki/File:Example.jpg',extmetadata:{Artist:{value:'Autore di prova'},LicenseShortName:{value:'CC BY-SA 4.0'},LicenseUrl:{value:'https://creativecommons.org/licenses/by-sa/4.0/'}}}]}]}}}));
 await page.route('https://upload.wikimedia.org/example.jpg',r=>r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')}));
 await page.goto('/');
 await page.locator('input[type=file]').setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(demo))});
 await page.getByRole('navigation').getByRole('button',{name:/Esplora/}).click();
 await page.getByRole('searchbox',{name:'Cerca attrazioni'}).fill('Matsumoto');
 await expect(page.getByText('1 attrazioni',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Apri',exact:true}).click();
 await expect(page.getByText('松本城',{exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Cosa osservare'})).toBeVisible();
 await page.getByRole('button',{name:'Carica approfondimento'}).click();
 await expect(page.getByText('Estratto di prova.',{exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:'Fonte Wikimedia Commons'})).toBeVisible();
 await expect(page.getByText(/Autore di prova/)).toBeVisible();
 expect(errors).toEqual([]);
});
