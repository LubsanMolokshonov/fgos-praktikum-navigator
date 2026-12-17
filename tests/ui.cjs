const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {resolve,extname}=require('node:path');
const base='https://local.test/fgos-praktikum-navigator/';
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'};
const errors=[];
async function fixture(browser, width, js=true) {
 const page=await browser.newPage({viewport:{width,height:960},javaScriptEnabled:js});
 page.setDefaultTimeout(4000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async r=>{
  const u=r.request().url();
  if(!u.startsWith(base)){errors.push('Внешний ресурс '+u);return r.abort()}
  const path=resolve('dist',u.slice(base.length).split(/[?#]/)[0].replace(/(^$|\/$)/,'$1index.html'));
  assert.ok(path.startsWith(resolve('dist')+'/'));
  await r.fulfill({body:readFileSync(path),contentType:types[extname(path)]});
 });
 await page.goto(base);
 await page.evaluate(()=>document.fonts.ready);
 return page;
}

test('Сборка в изолированном браузере',async t=>{
 const browser=await chromium.launch();
 t.after(()=>browser.close());
 if(process.env.MAKE_COVER){
   const page=await fixture(browser,1280);
   await page.setViewportSize({width:1280,height:640});
   await page.setContent(`<base href="${base}"><meta charset="utf-8"><link rel="stylesheet" href="assets/site.css"><main style="width:1280px;height:640px;position:relative;background:linear-gradient(112deg,#eef3ff,#dae8ff);padding:74px 68px;color:#0e173d">
    <img width="205" src="assets/logo.svg">
    <h1 style="font-size:76px;letter-spacing:-.052em;line-height:1.04;margin:62px 0 42px">Навигатор<br><em>педагогических</em><br>профессий</h1>
    <p style="font-size:28px;color:#394a79">42 профиля · 10 карьерных маршрутов</p>
    <img style="width:602px;position:absolute;right:12px;top:129px" src="assets/compass.svg"></main>`);
   await page.evaluate(()=>document.fonts.ready);
   await page.screenshot({path:'assets/cover.png'});await page.close();
 }
 for(const width of [1440,1024,768,390,320]){
   await t.test('Поиск и сравнение, ширина '+width,async()=>{
     const p=await fixture(browser,width);
     const visible=p.locator('.card:visible');
     const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Горизонтальная прокрутка');
     await fit();assert.equal(await visible.count(),42);
     if(process.env.SCREENSHOTS)await p.screenshot({path:process.env.SCREENSHOTS+'/home-'+width+'.png'});
     await p.fill('#search','ФИЗИКА');
     assert.ok((await visible.count())>0);
     await p.fill('#search','несуществующее слово');assert.equal(await visible.count(),0);
     await p.click('#empty [data-reset]');
     if(width<=850)await p.click('.mobilefilters');
     await p.selectOption('#group','primary');assert.equal(await visible.count(),2);
     await p.selectOption('#age','preschool');assert.equal(await visible.count(),0);
     await p.selectOption('#age','primary');await p.selectOption('#path','teaching');
     await p.selectOption('#goal','skill');
     assert.equal(await visible.count(),2);
     assert.match(await visible.first().locator('[data-detail]').getAttribute('href'),/#skill$/);
     await p.reload();assert.equal(await visible.count(),2);
     if(width<=850)await p.click('.mobilefilters');
     await p.click('.filters [data-reset]');
     for(let i=0;i<4;i++)await visible.nth(i).locator('[data-add]').click();
     assert.equal(await p.locator('[aria-pressed=true]').count(),3);
     await p.click('#tray [data-open]');await p.waitForSelector('.matrix');
     assert.equal(await p.locator('.matrix article').count(),3);
     await fit();await p.locator('.matrix button').first().click();
     await p.waitForSelector('#matrix select');await p.selectOption('#matrix select',{index:1});
     await p.locator('.matrix a').first().click();
     assert.equal(await p.locator('.compare b').textContent(),'3');
     assert.ok(await p.locator('.example').count()>1);
     if(process.env.SCREENSHOTS&&width===390)await p.screenshot({path:process.env.SCREENSHOTS+'/profile.png'});
     await fit();assert.ok((await p.locator('#tray').boundingBox()).height<110);await p.click('[data-clear]');
     await p.goto(base+'routes/');assert.equal(await p.locator('.routelist>a').count(),10);
     await p.locator('.routelist>a').first().click();await fit();
     await p.goto(base+'checklist/');await p.locator('.tick input').first().check();
     assert.ok(await p.locator('.tick input').first().isChecked());
     await p.emulateMedia({media:'print'});assert.equal(await p.locator('header').isVisible(),false);
     if(width===1440&&process.env.SCREENSHOTS)await p.pdf({format:'A4',path:process.env.SCREENSHOTS+'/check.pdf'});
     await p.close();
   });
 }
 await t.test('Без JavaScript',async()=>{
   const p=await fixture(browser,390,false);
   assert.equal(await p.locator('.card:visible').count(),42);
   await p.locator('.card h3 a').first().click();assert.ok(await p.locator('.example:visible').count()>=2);
   await p.close();
 });
 assert.deepEqual(errors,[]);
});
