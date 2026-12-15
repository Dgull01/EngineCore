// Public-site browser checks. All writes are intercepted, including on the live host.
// Supply an existing Playwright install, an output folder, an origin, and a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const [runtime, folder, origin = 'http://127.0.0.1:4397', engine = 'chrome'] = process.argv.slice(2);
const { chromium, webkit, firefox } = require(path.resolve(runtime));
const cafe = 'https://enginecore-cafe-production.up.railway.app/showcase/';
const apply = 'https://workspace.enginecore.org/companies/apply';
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin) || origin === 'https://enginecore.org');
fs.mkdirSync(folder, { recursive: true });
const receipts = [], noScriptRoutes = [];

async function experience(browser, width, height) {
  const mobile = width < 1200;
  const ctx = await browser.newContext({
    viewport:{width,height}, deviceScaleFactor:1, hasTouch:mobile,
    isMobile:mobile && engine !== 'firefox', reducedMotion:'reduce', serviceWorkers:'block'
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(9500);
  const errors = [], calls = [], seen = [];
  let reject = false;
  p.on('pageerror', e => errors.push(e.message));
  await ctx.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    seen.push(req.url());
    if (req.method() === 'GET' && url.origin === origin) return route.continue();
    const demo = url.pathname === '/api/public/demo-interest';
    const review = url.pathname.startsWith('/api/public/commercial-review-intakes');
    if (url.origin !== 'https://workspace.enginecore.org' || (!demo && !review) || !['POST','OPTIONS'].includes(req.method())) {
      errors.push(req.method() + ' ' + url.origin + url.pathname);
      return route.abort();
    }
    const headers = {
      'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods':'POST, OPTIONS',
      'Access-Control-Allow-Headers': req.headers()['access-control-request-headers'] || 'Content-Type'
    };
    if (req.method() === 'OPTIONS') return route.fulfill({status:204, headers});
    const file = url.pathname.includes('/files/');
    calls.push({path:url.pathname, data:file ? null : req.postDataJSON()});
    if (reject) return route.fulfill({status:503,headers,json:{error:'Test failure. Try again.'}});
    const json = demo ? {ok:true} : {ok:true,token:'mock-only',reference:'DEMO-001'};
    return route.fulfill({status:201,headers,json});
  });
  const go = async pathname => {
    const r = await p.goto(origin+pathname, {waitUntil:'load', timeout:22000});
    if (r) assert.equal(r.status(),200,pathname);
    else assert.equal(p.url(), origin+pathname, 'same-document anchor');
    await p.evaluate(() => document.fonts.ready);
  };
  const click = async sel => mobile ? p.locator(sel).tap() : p.click(sel);
  const shot = async (key, selector) => {
    if (engine !== 'chrome') return;
    const surface = selector ? p.locator(selector) : p;
    await surface.screenshot({path:path.join(folder,key+'-'+width+'.png')});
  };
  const bodyText = sel => p.locator(sel).innerText();
  const href = sel => p.locator(sel).first().getAttribute('href');
  async function fillContact() {
    for (const [k,v] of Object.entries({contactName:'Example User',email:'guest@example.invalid',companyName:'Example Café',userCount:'4'})) {
      await p.fill('form [name="'+k+'"]',v);
    }
  }

  try {
    await go('/');
    assert.equal(await href('.home-hero .hot'),cafe+'?guide=1');
    assert.equal(await href('.home-hero .outline'),'/costs.html#calculator');
    assert.equal(await href('.ec-accounts .ec-request'),apply);
    if (width < 976) {
      await click('.ec-toggle');
      assert.equal(await p.locator('#main-nav').isVisible(),true);
      await p.keyboard.press('Escape');
      assert.equal(await p.locator('#main-nav').isVisible(),false);
      assert.equal(await p.evaluate(()=>document.activeElement.className),'ec-toggle');
    }
    for (const key of ['managed-hosting','website-design','investor','request-tool']) {
      await click('[data-inquiry="'+key+'"]');
      assert.equal(await p.inputValue('[name="topic"]'),key);
    }
    await fillContact();
    await p.fill('[name="additionalContext"]','   ');
    await click('.inquiry-submit');
    assert.equal(calls.length,0);
    await p.fill('[name="additionalContext"]','Capture sample readings');
    reject=true;
    await click('.inquiry-submit');
    await p.locator('.inquiry-status[data-state=error]').waitFor();
    assert.equal(await p.inputValue('[name="additionalContext"]'),'Capture sample readings');
    reject=false;
    await click('.inquiry-submit');
    await p.locator('.inquiry-status[data-state=success]').waitFor();
    assert.match(calls.at(-1).data.additionalContext,/Request a tool/);
    assert(!('reviewRequest' in calls.at(-1).data));
    await go('/?trade=plumbing#tool-access');
    assert.equal(await p.inputValue('[name="topic"]'),'plumbing');
    assert.equal(await p.locator('#tool-access').evaluate(d=>d.open),true);
    await go('/?topic=managed-hosting#request-demo');
    assert.equal(await p.inputValue('[name="topic"]'),'managed-hosting');

    await go('/fire-protection.html');
    for (const [pin,key] of Object.entries({hood:'system-builder',griddle:'inspection',fryer:'finding',unit:'extinguishers',light:'lighting'})) {
      const selector='.pin-'+pin;
      if (mobile) await click(selector);
      else await p.locator(selector).press('Enter');
      assert.equal(await href('#selected-link'),cafe+'?view='+key);
      assert.equal(await p.locator(selector).getAttribute('aria-pressed'),'true');
    }
    await click('[data-scene=drawing]');
    assert.equal(await href('#selected-link'),cafe+'?view=drawing');
    assert(await p.isVisible('#drawing'));
    await shot('equipment-comparison','#kitchen');
    await click('[data-scene=today]');
    assert.equal(await href('#selected-link'),cafe+'?view=lighting');
    const buttons = p.locator('.role-picker button');
    assert.equal(await buttons.count(),6);
    const routeKeys=['inspection','evidence','history','site','system-builder','academy'];
    for (const [index,key] of routeKeys.entries()){
      const control=buttons.nth(index);
      if(mobile)await control.tap(); else await control.press('Space');
      const id=await control.getAttribute('aria-controls');
      assert.equal(await p.locator('.role-panel:visible').count(),1);
      assert.equal(await href('#'+id+' .btn'),cafe+'?view='+key);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      if(key==='system-builder')await shot('builder-role','#free-tools');
    }
    await go('/fire-protection.html#service-manager');
    await p.locator('#service-manager').waitFor();
    assert.equal(await href('#service-manager .btn'),cafe+'?view=evidence');
    assert.equal(await p.locator('.life li').count(),7);
    assert.equal(await p.locator('.mission-copy p').count()>=8,true);
    await go('/costs.html#calculator');
    await p.locator('#cost-tool').waitFor();
    const start = seen.length;
    const result = () => bodyText('#result-content');
    assert.match(await result(),/Enter a current expense/);
    await p.fill('#license','0');
    assert.match(await result(),/EngineCore costs more/);
    await p.fill('#license','20');
    assert.match(await result(),/Potential savings/);
    assert.match(await result(),/EngineCore costs more/);
    await shot('comparison');
    await p.fill('#users','10');
    await p.fill('#staff','12');
    await p.fill('#license','15');
    assert.match(await result(),/Same cost per month and year/);
    await click('#other-expenses summary');
    for(const key of ['software','forms','storage','support','ai','other']){
      await p.fill('#now_'+key,'5.55');
      await p.fill('#new_'+key,'1.11');
    }
    await p.fill('#hosting','0.03');
    assert.match(await result(),/\$183\.33/);
    assert.match(await result(),/\$2,199\.96/);
    assert.match(await result(),/\$15\.28\/employee/);
    assert.match(await result(),/\$56\.66\/mo/);
    assert.match(await result(),/\$156\.66\/mo/);
    await click('#other-expenses summary');
    assert.match(await bodyText('#extra-summary'),/33\.30/);
    await p.fill('#users','11');
    assert.equal(await p.inputValue('#mode'),'custom');
    assert.equal(await p.locator('#mode option[value=planning]').evaluate(option=>option.matches(':disabled')),true);
    assert.match(await result(),/Add your monthly hosting/);
    await p.fill('#low','280.30');
    assert.match(await result(),/\$286\.96/);
    await p.fill('#high','10');
    assert.equal(await p.getAttribute('#high','aria-invalid'),'true');
    await p.fill('#high','1,300.95');
    assert.match(await result(),/\$1,307\.61/);
    await p.fill('#low','-10');
    assert.equal(await p.getAttribute('#low','aria-invalid'),'true');
    await p.fill('#low','280');
    if (width===1440 && engine==='chrome'){
      await p.pdf({path:path.join(folder,'calculator-print.pdf'),format:'Letter',margin:{top:'0.4in',bottom:'0.4in',right:'0.45in',left:'0.45in'}});
    }
    await click('#reset-costs');
    assert.equal(await p.inputValue('#mode'),'planning');
    assert.equal(await p.inputValue('#new_ai'),'');
    assert.equal(await p.inputValue('#users'),'5');
    assert.equal(seen.length,start,'Calculator made a network request');
    assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
    await go('/tools-and-forms.html');
    await click('[data-demo-tool="fe_forms"]');
    assert(await p.isChecked('[name=interests][value=fe_forms]'));
    await fillContact();
    await click('#tool-demo-form button[type=submit]');
    await p.locator('#demo-message.success').waitFor();
    assert.deepEqual(calls.at(-1).data.interests,['fe_forms']);
    assert.equal((await p.locator('#tools [href^="'+cafe+'"]').count())>=8,true);

    await go('/submittal-preparation.html#package');
    for (const tag of ['P-41','P-01','P-09','P-12','P-02']) {
      const btn='button[data-part="'+tag+'"]';
      if(mobile) await click(btn); else await p.locator(btn).press('Space');
      assert.equal(await p.locator('.trace-records p:visible').count(),1);
      assert((await bodyText('.trace-records p:visible')).includes(tag));
      assert.equal(await p.locator('.iso-wrap .highlight').getAttribute('id'),'tag-'+tag);
      assert(await p.evaluate(()=>{
        const frame=document.querySelector('.iso-wrap').getBoundingClientRect();
        const rect=document.querySelector('.iso-wrap .highlight .i-tag').getBoundingClientRect();
        return rect.left>=frame.left-1 && rect.right<=frame.right+1;
      }));
      if(tag==='P-02')await shot('trace-ledger','.vsheet');
    }
    await go('/review.html?service=submittal');
    assert.match(await bodyText('#selected-review-price'),/\$99/);
    await go('/review.html?service=site-compliance');
    assert.match(await bodyText('#selected-review-price'),/by request/);
    const beforeReview = calls.length;
    await p.fill('[name=email]','guest@example.invalid');
    await p.fill('[name=reviewRequest]','Test only: sample job');
    await click('#submit-review');
    assert.equal(calls.length,beforeReview);
    assert.match(await bodyText('#form-message'),/authorization/);
    const fileInput = p.locator('[data-role=project_documents] input[type=file]');
    await fileInput.setInputFiles({name:'test.txt',mimeType:'text/plain',buffer:Buffer.from('sample')});
    assert.match(await bodyText('#form-message'),/not a PDF/);
    const file = {name:'sample.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-fake-local-check')};
    await fileInput.setInputFiles(file);
    await click('.file-pill button');
    assert.equal(await p.locator('.file-pill').count(),0);
    await fileInput.setInputFiles(file);
    await p.locator('[name=authorized]').check();
    await p.locator('[name=pipeVerification]').check();
    await click('#submit-review');
    await p.locator('#success-panel').waitFor();
    assert.match(await bodyText('#success-reference'),/DEMO-001/);
    assert.match(calls[beforeReview].data.reviewRequest,/Site Compliance Review/);
    assert.match(calls[beforeReview].data.reviewRequest,/pipe verification/);
    assert.match(calls.at(-2).path,/files\/project_documents/);
    assert.deepEqual(calls.at(-1).data,{authorized:true});
    assert.equal(calls.length,beforeReview+3);
    assert.deepEqual(errors,[]);
    receipts.push({width,height,sections:['menu','inquiries','legacy links','five markers','sketch','six roles','calculator','cost privacy','tools','drawing tags','reviews','upload and authorization'],mockedWrites:calls.length,realWrites:0,errors});
    console.log(engine,width,'passed',calls.length,'intercepted POSTs');
  } catch(e) {
    await p.screenshot({path:path.join(folder,'failure-'+engine+'-'+width+'.png')}).catch(()=>{});
    console.error(p.url(),errors);
    throw e;
  } finally {await ctx.close()}
}
(async()=>{
 const browser=engine==='chrome'?await chromium.launch({channel:'chrome'}):await ({webkit,firefox})[engine].launch();
 try{
   for (const [width,height] of [[1440,960],[390,844],[820,1180],[1180,820]]) await experience(browser,width,height);
   const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:375,height:812},hasTouch:true,isMobile:engine!=='firefox'});
   page.setDefaultTimeout(9000);
   for(const key of ['/','/fire-protection.html','/tools-and-forms.html','/costs.html','/about-enginecore.html',
                     '/hvac.html','/fire-alarm.html','/submittal-preparation.html','/review.html',
                     '/site-compliance-review.html','/pipe-verification.html']){
     await page.goto(origin+key);
     assert(!(await page.locator('#main-nav').isVisible()));
     const toggle=page.locator('.ec-toggle');
     await toggle.tap();
     assert(await page.locator('#main-nav').isVisible(),key+' menu');
     await toggle.tap();
     assert(!(await page.locator('#main-nav').isVisible()),key+' close');
     assert(await page.locator('a[href^="'+cafe+'"]').first().isVisible());
     if(key.includes('fire-protection')) assert.equal(await page.locator('.role-panel:visible').count(),6);
     if(key.includes('costs')) assert(await page.locator('#calc-fallback').isVisible());
     if(key.includes('submittal')) assert.equal(await page.locator('.trace-records p:visible').count(),5);
     const next=key==='/fire-protection.html'?'/tools-and-forms.html':'/fire-protection.html';
     await toggle.tap();
     await page.locator('#main-nav a[href="'+next+'"]').tap();
     await page.waitForURL(origin+next);
     noScriptRoutes.push(key);
   }
   console.log('No-script routes and calculator explanation passed');
 }finally{
   fs.writeFileSync(path.join(folder,'journeys-'+engine+'.json'),JSON.stringify({origin,engine,time:new Date(),receipts,noScriptRoutes},null,2));
   await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
