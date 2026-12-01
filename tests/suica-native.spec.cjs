const {test,expect}=require('@playwright/test');
const base=require('./fixture.cjs');
const nav=(p,n)=>p.getByRole('navigation').getByRole('button',{name:new RegExp(n)});
const stub=()=>{window.__saved=null;window.__next=null;window.TabiNative={startSuicaScan(){setTimeout(()=>window.onTabiSuica({type:'status',text:'Appoggia la Suica'}),5);setTimeout(()=>window.onTabiSuica({type:'result',...window.__next}),40)},stopSuicaScan(){},saveFile(n,t){window.__saved={n,t};return true}}};
const result=(cardId,balance,entries)=>({cardId,balance,entries});
const ride=(n,amount=230)=>({date:'2099-05-19',type:'ride',amount,text:'Suica #'+n+' bus'});
async function open(page){
 await page.addInitScript(stub);
 await page.goto('/');
 await page.locator('input[type=file]').setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(base))});
 await expect(page.getByRole('heading',{name:base.title,exact:true})).toBeVisible();
 await nav(page,'Strumenti').click();
 await page.getByRole('button',{name:'Suica',exact:true}).click();
}
const scan=async(page,r)=>{await page.evaluate(v=>{window.__next=v},r);await page.getByRole('button',{name:'Leggi la Suica',exact:true}).click()};
const cards=page=>page.locator('.suica-cards button');
test.describe('inside the Android app (window.TabiNative stub)',()=>{
 test('a new card gets a nickname and does not overwrite the existing one',async({page})=>{
  await open(page);
  await scan(page,result('AAAA1111BBBB2222',207,[ride(1)]));
  await expect(page.getByRole('heading',{name:'Nuova carta rilevata'})).toBeVisible();
  await page.getByLabel('Nickname della nuova carta').fill('Carta di Anna');
  await page.getByRole('button',{name:'Salva come nuova carta'}).click();
  await expect(page.locator('#notice')).toContainText('Carta di Anna: 1 aggiunti');
  await expect(page.locator('.big')).toContainText(/207/);
  await expect(cards(page)).toHaveText(['Suica','Carta di Anna','+ Nuova carta']);
  // same card again: no prompt, same sheet updated, duplicates skipped
  await scan(page,result('AAAA1111BBBB2222',100,[ride(1),ride(2,107)]));
  await expect(page.locator('#notice')).toContainText('Carta di Anna: 1 aggiunti, 1 già presenti');
  await expect(page.getByRole('heading',{name:'Nuova carta rilevata'})).toHaveCount(0);
  await expect(page.locator('.big')).toContainText(/100/);
  // another physical card becomes a third sheet; the first one is untouched
  await scan(page,result('CCCC3333DDDD4444',50,[ride(9,50)]));
  await page.getByLabel('Nickname della nuova carta').fill('Carta B');
  await page.getByRole('button',{name:'Salva come nuova carta'}).click();
  await expect(cards(page)).toHaveText(['Suica','Carta di Anna','Carta B','+ Nuova carta']);
  await cards(page).nth(0).click();
  await expect(page.locator('.big')).toContainText(/0/);
  const s=await page.evaluate(()=>JSON.parse(localStorage.getItem('tabi-trip-v1')).suica);
  expect(s.cards.map(c=>c.cardId)).toEqual(['','AAAA1111BBBB2222','CCCC3333DDDD4444']);
  expect(s.cards[0].entries.length).toBe(0);
 });
 test('a scanned card can be linked to an existing manual card',async({page})=>{
  await open(page);
  await page.getByLabel('Saldo iniziale (yen)').fill('1000');
  await page.getByLabel('Saldo iniziale (yen)').press('Tab');
  await scan(page,result('EEEE5555FFFF6666',207,[ride(1)]));
  await page.getByRole('button',{name:'Collega a questa carta'}).click();
  await expect(page.locator('#notice')).toContainText('Suica: 1 aggiunti');
  await expect(cards(page)).toHaveText(['Suica','+ Nuova carta']);
  await expect(page.locator('.big')).toContainText(/207/);
  await scan(page,result('EEEE5555FFFF6666',207,[ride(1)]));
  await expect(page.locator('#notice')).toContainText('1 già presenti');
  await expect(page.getByRole('heading',{name:'Nuova carta rilevata'})).toHaveCount(0);
 });
 test('cards can be renamed and deleted',async({page})=>{
  await open(page);
  await page.getByRole('button',{name:'+ Nuova carta'}).click();
  await expect(cards(page)).toHaveText(['Suica','Suica 2','+ Nuova carta']);
  await page.getByLabel('Nickname',{exact:true}).fill('Regalo');
  await page.getByLabel('Nickname',{exact:true}).press('Tab');
  await expect(cards(page)).toHaveText(['Suica','Regalo','+ Nuova carta']);
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'Elimina questa carta'}).click();
  await expect(cards(page)).toHaveText(['Suica','+ Nuova carta']);
  await expect(page.getByRole('button',{name:'Elimina questa carta'})).toHaveCount(0);
 });
 test('backup goes through the native bridge',async({page})=>{
  await open(page);
  await page.getByRole('button',{name:'Impostazioni'}).click();
  await page.getByRole('button',{name:'Esporta backup JSON'}).first().click();
  const saved=await page.evaluate(()=>window.__saved);
  expect(saved.n).toMatch(/^tabi-backup-.*\.json$/);
  expect(JSON.parse(saved.t).title).toBe(base.title);
 });
});
