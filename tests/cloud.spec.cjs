const {test,expect}=require('@playwright/test');
const fixture=require('./fixture.cjs');

test('shared cloud login, upload, download and conflict protection', async ({browser})=>{
 const contexts=[];
 let remote={payload:null,revision:0,updated_at:'2027-01-01T00:00:00Z'};
 const cors={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS','access-control-allow-headers':'apikey,authorization,content-type,prefer'};
 async function device(importLocal,email){
  const ctx=await browser.newContext({baseURL:'http://127.0.0.1:4173'});
  contexts.push(ctx);
  await ctx.route('https://demo.supabase.co/**',async route=>{
   const req=route.request(), url=new URL(req.url());
   const reply=(json,status=200)=>route.fulfill({status,headers:cors,json});
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
   if(url.pathname==='/auth/v1/token')return reply({access_token:'fake-token',refresh_token:'fake-refresh',expires_in:3600,user:{email}});
   if(url.pathname==='/rest/v1/tabi_trip'){
    if(req.method()==='PATCH'){
     const revision=Number(url.searchParams.get('revision').slice(3));
     if(revision!==remote.revision)return reply([]);
     remote={payload:req.postDataJSON().payload,revision:revision+1,updated_at:'2027-01-01T00:00:00Z'};
     return reply([{revision:remote.revision,updated_at:remote.updated_at}]);
    }
    return reply([remote]);
   }
   return reply({},404);
  });
  const page=await ctx.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  if(importLocal){
   await page.locator('input[type=file]').setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
   await expect(page.getByRole('heading',{name:fixture.title,exact:true})).toBeVisible();
   await page.getByRole('navigation').getByRole('button',{name:/Altro/}).click();
   await page.getByRole('button',{name:'Account e sincronizzazione'}).click();
  }else await page.getByRole('button',{name:'Accedi al cloud'}).click();
  if(!await page.getByLabel('Project URL').isVisible())await page.getByText('Configurazione Supabase',{exact:true}).click();
  await page.getByLabel('Project URL').fill('https://demo.supabase.co');
  await page.getByLabel('Chiave pubblicabile').fill('sb_publishable_fake');
  await page.getByRole('button',{name:'Salva configurazione'}).click();
  await page.getByLabel('Email',{exact:true}).fill(email);
  await page.getByLabel('Password',{exact:true}).fill('mock-password');
  await page.getByRole('button',{name:'Accedi',exact:true}).click();
  await expect(page.getByText('Account: '+email,{exact:true})).toBeVisible();
  return {page,errors};
 }
 try {
  const a=await device(true,'demo-a@example.com');
  await a.page.getByRole('button',{name:'Carica viaggio locale'}).click();
  await expect(a.page.locator('#cloud-status')).toContainText('revisione 1');
  const b=await device(false,'demo-b@example.com');
  await expect(b.page.locator('#cloud-status')).toContainText('revisione 1');
  await b.page.getByRole('button',{name:'Torna alla home'}).click();
  await expect(b.page.getByRole('heading',{name:fixture.title,exact:true})).toBeVisible();
  // Simulate a remote revision while device A has an unsent local change.
  await a.page.getByRole('navigation').getByRole('button',{name:/Trasporti/}).click();
  await a.page.getByText('Dettagli e compilazione',{exact:true}).click();
  await a.page.getByLabel('Codice prenotazione',{exact:true}).fill('LOCAL-DEMO');
  remote={...remote,revision:2,payload:{...remote.payload,title:'Remote demo'}};
  await a.page.getByLabel('Codice prenotazione',{exact:true}).blur();
  await a.page.getByRole('navigation').getByRole('button',{name:/Altro/}).click();
  await a.page.getByRole('button',{name:'Account e sincronizzazione'}).click();
  await a.page.getByRole('button',{name:'Sincronizza ora'}).click();
  // Different fields changed on both devices: merged automatically, nothing lost.
  await expect(a.page.locator('#cloud-status')).toContainText('revisione 3');
  expect(remote.payload.title).toBe('Remote demo');
  expect(remote.payload.transports[0].reference).toBe('LOCAL-DEMO');
  // Same field changed on both devices: conflict, nothing overwritten.
  await a.page.getByRole('navigation').getByRole('button',{name:/Trasporti/}).click();
  await a.page.getByText('Dettagli e compilazione',{exact:true}).click();
  await a.page.getByLabel('Codice prenotazione',{exact:true}).fill('LOCAL-2');
  remote={...remote,revision:4,payload:{...remote.payload,transports:remote.payload.transports.map((t,i)=>i===0?{...t,reference:'REMOTE-X'}:t)}};
  await a.page.getByLabel('Codice prenotazione',{exact:true}).blur();
  await a.page.getByRole('navigation').getByRole('button',{name:/Altro/}).click();
  await a.page.getByRole('button',{name:'Account e sincronizzazione'}).click();
  await a.page.getByRole('button',{name:'Sincronizza ora'}).click();
  await expect(a.page.locator('#cloud-status')).toContainText('Conflitto');
  expect(remote.revision).toBe(4);
  expect(remote.payload.transports[0].reference).toBe('REMOTE-X');
  const local=await a.page.evaluate(()=>JSON.parse(localStorage.getItem('tabi-trip-v1')));
  expect(local.transports[0].reference).toBe('LOCAL-2');
  expect(a.errors).toEqual([]);
  expect(b.errors).toEqual([]);
 } finally {await Promise.all(contexts.map(c=>c.close()))}
});
