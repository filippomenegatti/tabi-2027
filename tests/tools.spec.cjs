const {test,expect}=require('@playwright/test');
const base=require('./fixture.cjs');
// Tool icons must all be text glyphs: an emoji (e.g. an alarm clock) is drawn in colour and at another size on Android.
test('every Strumenti icon is a plain text glyph, not a colour emoji',async({page})=>{
 await page.goto('/');
 await page.locator('input[type=file]').setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(base))});
 await expect(page.getByRole('heading',{name:base.title,exact:true})).toBeVisible();
 await page.getByRole('navigation').getByRole('button',{name:/Strumenti/}).click();
 const icons=await page.locator('.tool .ic').allTextContents();
 expect(icons.length).toBeGreaterThanOrEqual(9);
 for(const icon of icons)expect(/\p{Emoji_Presentation}/u.test(icon),'emoji icon: '+icon).toBe(false);
 const boxes=await page.locator('.tool .ic').evaluateAll(n=>n.map(x=>Math.round(x.getBoundingClientRect().height)));
 expect(Math.max(...boxes)-Math.min(...boxes)).toBeLessThanOrEqual(2);
});
