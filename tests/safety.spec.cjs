const {test,expect}=require('@playwright/test');
const fixture=require('./fixture.cjs');
const file=(page,data)=>page.locator('input[type=file]').setInputFiles({name:'t.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});

test('import keeps an automatic copy that can be restored, and ids are assigned',async({page})=>{
 page.on('dialog',d=>d.accept());
 await page.goto('/');
 await file(page,fixture);
 await expect(page.getByRole('heading',{name:fixture.title,exact:true})).toBeVisible();
 const ids=await page.evaluate(()=>JSON.parse(localStorage.getItem('tabi-trip-v1')).days[0].activities.every(a=>typeof a.id==='string'));
 expect(ids).toBe(true);
 await page.getByRole('navigation').getByRole('button',{name:/Altro/}).click();
 await file(page,{...fixture,title:'Secondo viaggio demo'});
 await expect(page.getByRole('heading',{name:'Secondo viaggio demo',exact:true})).toBeVisible();
 await page.getByRole('navigation').getByRole('button',{name:/Altro/}).click();
 await expect(page.getByText('Copie automatiche',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Ripristina'}).first().click();
 await expect(page.getByRole('heading',{name:fixture.title,exact:true})).toBeVisible();
});

test('import rejects duplicate ids and out-of-range coordinates',async({page})=>{
 await page.goto('/');
 const dup=JSON.parse(JSON.stringify(fixture));dup.days[1].id=dup.days[0].id;
 await file(page,dup);
 await expect(page.getByText('File non valido o formato non supportato')).toBeVisible();
 const far=JSON.parse(JSON.stringify(fixture));far.places[0].lat=123;
 await file(page,far);
 await expect(page.getByText('File non valido o formato non supportato')).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('tabi-trip-v1'))).toBeNull();
});
