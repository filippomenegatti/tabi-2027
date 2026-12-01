const {test,expect}=require('@playwright/test');const fixture=require('./fixture.cjs');
test('appearance is dark by default and persists independently of trip',async({page})=>{
 await page.goto('/');await expect(page.locator('html')).toHaveAttribute('data-palette','aizome');await expect(page.locator('html')).toHaveAttribute('data-mode','dark');
 await page.locator('input[type=file]').setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
 await page.getByRole('navigation').getByRole('button',{name:/Altro/}).click();
 await page.locator('summary').filter({hasText:'Aspetto'}).click();
 const before=await page.evaluate(()=>localStorage.getItem('tabi-trip-v1'));
 await page.getByRole('button',{name:/Naruto/}).click();await expect(page.locator('html')).toHaveAttribute('data-palette','naruto');
 await page.getByLabel('Modalità',{exact:true}).selectOption('light');await expect(page.locator('html')).toHaveAttribute('data-mode','light');
 await page.reload();await expect(page.locator('html')).toHaveAttribute('data-palette','naruto');await expect(page.locator('html')).toHaveAttribute('data-mode','light');
 expect(await page.evaluate(()=>localStorage.getItem('tabi-trip-v1'))).toBe(before);
});