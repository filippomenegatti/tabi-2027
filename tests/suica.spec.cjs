const {test,expect}=require('@playwright/test');
const base=require('./fixture.cjs');
const nav=(p,n)=>p.getByRole('navigation').getByRole('button',{name:new RegExp(n)});
test.beforeEach(async({page})=>{
 await page.goto('/');
 await page.locator('input[type=file]').setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(base))});
 await expect(page.getByRole('heading',{name:base.title,exact:true})).toBeVisible();
 await nav(page,'Strumenti').click();
 await page.getByRole('button',{name:'Suica',exact:true}).click();
});
test('Suica ledger tracks balance, budget link, alignment and persistence',async({page})=>{
 await expect(page.getByRole('heading',{name:'Suica',level:1})).toBeVisible();
 await page.getByLabel('Tipo').selectOption('topup');
 await page.getByLabel('Importo (yen)').fill('3000');
 await page.getByLabel('Registra la ricarica anche nel budget (spese)').check();
 await page.getByRole('button',{name:'Aggiungi',exact:true}).click();
 await expect(page.locator('.big')).toContainText(/3\D?000/);
 await page.getByLabel('Tipo').selectOption('ride');
 await page.getByLabel('Importo (yen)').fill('210');
 await page.getByRole('button',{name:'Aggiungi',exact:true}).click();
 await expect(page.locator('.big')).toContainText(/2\D?790/);
 await page.getByLabel('Saldo letto sulla carta o alla macchina').fill('2500');
 await page.getByRole('button',{name:'Allinea saldo'}).click();
 await expect(page.locator('.big')).toContainText(/2\D?500/);
 await page.reload();
 await nav(page,'Strumenti').click();
 await page.getByRole('button',{name:'Suica',exact:true}).click();
 await expect(page.locator('.big')).toContainText(/2\D?500/);
 const trip=await page.evaluate(()=>JSON.parse(localStorage.getItem('tabi-trip-v1')));
 expect(trip.expenses.some(x=>x.name.startsWith('Ricarica Suica')&&x.cost===3000&&x.currency==='JPY')).toBe(true);
});
test('Suica import sets the opening balance on a fresh card instead of a correction',async({page})=>{
 const file={balance:207,entries:[{date:'2099-05-19',type:'ride',amount:230,text:'Suica #2 bus'},{date:'2099-05-20',type:'ride',amount:100,text:'Suica #3 bus'}]};
 await page.getByLabel('Importa movimenti Suica').setInputFiles({name:'suica.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))});
 await expect(page.locator('#notice')).toContainText('saldo iniziale impostato');
 await expect(page.locator('.big')).toContainText(/207/);
 await expect(page.getByRole('heading',{name:'Correzione',level:3})).toHaveCount(0);
 const card=await page.evaluate(()=>JSON.parse(localStorage.getItem('tabi-trip-v1')).suica.cards[0]);
 expect(card.opening).toBe(537);
 expect(card.entries.some(e=>e.type==='adjust')).toBe(false);
});
test('Suica import falls back to a correction when the history cannot be explained by an opening balance',async({page})=>{
 const file={balance:207,entries:[{date:'2099-05-19',type:'topup',amount:2000,text:'Suica #1'},{date:'2099-05-19',type:'ride',amount:230,text:'Suica #2 bus'}]};
 await page.getByLabel('Importa movimenti Suica').setInputFiles({name:'suica.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))});
 await expect(page.locator('#notice')).toContainText('saldo allineato');
 await expect(page.locator('.big')).toContainText(/207/);
 await expect(page.getByRole('heading',{name:'Correzione',level:3})).toHaveCount(1);
});
test('Suica import skips duplicates and invalid rows',async({page})=>{
 const rows=[{date:'2099-05-19',type:'ride',amount:180,text:'A-B'},{date:'2099-05-19',type:'ride',amount:180,text:'A-B'},{date:'bad',type:'ride',amount:1}];
 await page.getByLabel('Importa movimenti Suica').setInputFiles({name:'suica.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(rows))});
 await expect(page.locator('#notice')).toContainText('1 aggiunti, 1 già presenti, 1 non validi');
});

test('without the Android app the scan card explains the limit',async({page})=>{
 await expect(page.getByText(/serve l'app Tabi per Android/)).toBeVisible();
 await expect(page.getByRole('button',{name:'Leggi la Suica'})).toHaveCount(0);
});
