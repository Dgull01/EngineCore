import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createCafe} from '../_cafe/server.mjs';
const [runtime,out,host]=process.argv.slice(2);
if (!runtime || !out) throw Error('Supply a Puppeteer-equipped checkout and receipt directory.');
const browserLib=createRequire(path.resolve(runtime,'package.json'))('puppeteer');
let server,origin;
if (host) {assert.equal(host,'https://enginecore-cafe-production.up.railway.app');origin=host;}
else {server=await createCafe({env:{}});await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;}
const browser=await browserLib.launch({headless:true,args:['--disable-extensions','--no-sandbox']});
await mkdir(out,{recursive:true});
const results=[];
try {
  for (const width of [1440,390,820]) {
    const context=await browser.createBrowserContext(),page=await context.newPage();
    const errors=[],origins=new Set(),failed=[];let clicks=0,bytes=0;
    page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().startsWith('http'))origins.add(new URL(r.url()).origin);});
    page.on('response',r=>{if (r.status()>=400 && !r.url().endsWith('favicon.ico')) failed.push([r.status(),new URL(r.url()).pathname]);bytes+=Number(r.headers()['content-length'])||0;});
    page.on('console',m=>{if (m.type()==='error' && /content security policy/i.test(m.text())) errors.push(m.text());});
    page.setDefaultTimeout(10000);await page.setViewport({width,height:width===1440?960:844});
    const started=Date.now();await page.goto(origin+'/showcase/');await page.waitForSelector('#record .site-drawer',{visible:true});const entryMs=Date.now()-started;
    async function click(selector){await page.waitForSelector(selector,{visible:true});await page.click(selector);clicks++;}
    async function textIn(selector,text){await page.waitForFunction((s,t)=>document.querySelector(s)?.innerText.includes(t),{},selector,text);}
    async function route(name,selector){await page.select('#mobile-route',name).catch(()=>{});await page.waitForSelector(selector,{visible:true});}
    // These actions follow the same visible buttons on phone, tablet and desktop.
    await click('#guide');await click('#step-next');
    await page.waitForSelector('.cafe-field-module summary');
    const targets=await page.$$eval('.cafe-field-module summary',rows=>rows.map(row=>row.getBoundingClientRect().height));
    assert(targets.length && targets.every(size=>size>=44),'Checklist must open with its full touch targets');
    await click('[data-oim-status="Deficient"]');await click('[data-next]');await click('[data-sample]');
    await page.type('[name="measurement"]','4 in right');await click('[data-photo]');await click('#record form [type=submit]');
    await textIn('#record','From your semi-annual inspection');await page.waitForSelector('.cafe-figure svg');
    // Keep the separate save actions and the combined save-and-continue paths covered.
    async function advance(target,inline) {
      await textIn('#step-next','Save & review '+target);
      if (width===1440) {
        await click('#record form button[type=submit]');
        await textIn('.cafe-status','saved');
      }
      await click(width===390?'#record [data-go="'+inline+'"]':'#step-next');
    }
    await page.select('[name=annotation]','highlight');
    await advance('quote','quote');
    await page.waitForSelector('[name=quoteOption]');
    await page.select('[name=quoteOption]','survey');
    await advance('package','package');
    await textIn('#record','4 in right');await textIn('#record','115.00');await textIn('#record','ENGINECORE DEMONSTRATION');
    const pdf=await page.$eval('a[download]',a=>a.href);const documentResponse=await fetch(pdf);assert.equal(documentResponse.status,200);assert.match(documentResponse.headers.get('content-type'),/pdf/);
    await click('#step-next');await textIn('#record','This session · Repair quote draft');await click('#step-next');await textIn('#status','Guided visit complete');
    const guidedClicks=clicks;const tools=[];
    for (const [name,selector] of [['site','.site-drawer'],['inspection','[data-oim-item]'],['system-builder','#fieldBuilderSvg'],['finding','[data-sample]'],['evidence','.cafe-figure svg'],['quote','[name=quoteOption]'],['package','a[download]'],['history','.cafe-record'],['drawing','[name=projection]'],['studio','#cafe-elevation g'],['lighting','[data-add]'],['extinguishers','.fe-fields, .fe-map-pin, [data-fe-number], .fe-cafe'],['odek','#record details'],['academy','#record legend'],['submittal','#record :is(h2,h3)']]) {
      if (width>720) await click('#routes [data-view="'+name+'"]');
      else await page.select('#mobile-route',name);
      if(name==='extinguishers') await textIn('#record','extinguisher');
      else if(name==='submittal') await page.waitForSelector('.sb-preview [data-page]',{visible:true});
      else await page.waitForSelector(selector,{visible:true});
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
      assert.equal(overflow,false,'Horizontal overflow '+width+' '+name);tools.push(name);
      if(name==='system-builder') {await click('#fieldSaveClose');await page.waitForSelector('[data-open-system-builder]',{visible:true});}
      if(name==='studio') {await click('#save-drawing');await textIn('#drawing-status','saved');}
      if(name==='academy') {await click('#record fieldset button');await page.waitForSelector('.answer-feedback');}
    }
    const privateGuest=await browser.createBrowserContext(),p2=await privateGuest.newPage();await p2.goto(origin+'/showcase/?view=evidence');await p2.waitForSelector('.cafe-trace');assert.match(await p2.$eval('.cafe-trace',e=>e.innerText),/Seeded/);await privateGuest.close();
    await click('#reset');await click('#confirm');await page.waitForSelector('.site-drawer');assert.match(await page.$eval('.demo-foot a',a=>a.href),/^https:\/\/workspace\.enginecore\.org\/companies\/apply$/);
    assert.deepEqual([...origins],[origin]);assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
    results.push({width,entryMs,guidedButtonClicks:guidedClicks,additionalSelects:2,typedFields:1,tools,transferredBytes:bytes,origins:[...origins],pageErrors:errors,httpFailures:failed});
    await page.screenshot({path:path.join(out,'demo-'+width+'.png')});await context.close();
  }
  await writeFile(path.join(out,'product-dyno.json'),JSON.stringify({origin,at:new Date(),results},null,2));
  console.log(JSON.stringify(results.map(({width,entryMs,guidedButtonClicks,tools,transferredBytes})=>({width,entryMs,guidedButtonClicks,tools:tools.length,transferredBytes}))));
} finally {await browser.close();server?.close();}
