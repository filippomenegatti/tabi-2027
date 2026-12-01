const {test,expect}=require('@playwright/test');
const base=require('./fixture.cjs');
const nav=(p,n)=>p.getByRole('navigation').getByRole('button',{name:new RegExp(n)});
test.describe('inside the Android app (window.TabiNative stub)',()=>{
 test('scan button reads the card, imports and aligns the balance',async({page})=>{
  await page.addInitScript(()=>{window.__scans=0;window.TabiNative={startSuicaScan(){window.__scans++;setTimeout(()=>window.onTabiSuica({type:'status',text:'Appoggia la Suica'}),10);setTimeout(()=>window.onTabiSuica({type:'result',balance:207,entries:[{date:'2099-05-19',type:'ride',amount:230,text:'Suica #1 bus'}]}),60)},stopSuicaScan(){},saveFile(n,t){window.__saved={n,t};return true}}});
  await page.goto('/');
  await page.locator('input[type=file]').setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(base))});
  await expect(page.getByRole('heading',{name:base.title,exact:true})).toBeVisible();
  await nav(page,'Strumenti').click();
  await page.getByRole('button',{name:'Suica',exact:true}).click();
  await page.getByRole('button',{name:'Leggi la Suica',exact:true}).click();
  await expect(page.locator('#notice')).toContainText('saldo allineato');
  await expect(page.locator('.big')).toContainText(/207/);
  expect(await page.evaluate(()=>window.__scans)).toBe(1);
 });
 test('backup goes through the native bridge',async({page})=>{
  await page.addInitScript(()=>{window.TabiNative={startSuicaScan(){},stopSuicaScan(){},saveFile(n,t){window.__saved={n,t};return true}}});
  await page.goto('/');
  await page.locator('input[type=file]').setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(base))});
  await expect(page.getByRole('heading',{name:base.title,exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Impostazioni'}).click();
  await page.getByRole('button',{name:'Esporta backup JSON'}).first().click();
  const saved=await page.evaluate(()=>window.__saved);
  expect(saved.n).toMatch(/^tabi-backup-.*\.json$/);
  expect(JSON.parse(saved.t).title).toBe(base.title);
 });
});
