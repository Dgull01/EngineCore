'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const [driverRoot,assetRoot,receiptPath]=process.argv.slice(2);
const puppeteer=require(require.resolve('puppeteer',{paths:[path.resolve(driverRoot)]}));
const root=path.resolve(assetRoot);
const script=`import {mountInspection} from '/showcase/inspection/inspection.js';
import {mountSubmittal} from '/showcase/submittal/index.js';
window.demoState={};let cleanup;
window.show=view=>{cleanup?.(); const mount=view==='submittal'?mountSubmittal:mountInspection;const value=mount(document.querySelector('main'),{state:window.demoState,view,
update:async patch=>Object.assign(window.demoState,structuredClone(patch)),navigate:show});cleanup=typeof value==='function'?value:null;window.lastView=view;};
show('inspection');`;
const server=http.createServer(async(req,res)=>{
  const route=new URL(req.url,'http://localhost').pathname;
  if(route==='/'){res.setHeader('content-type','text/html');return res.end('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Café test</title><main></main><script type="module" src="/harness.js"></script></html>');}
  if(route==='/harness.js'){res.setHeader('content-type','text/javascript');return res.end(script);}
  const file=path.resolve(root,'.'+route.replace(/^\/showcase\//,'/'));
  if(!file.startsWith(root+path.sep)){res.writeHead(404);return res.end();}
  try{
    const bytes=await fs.readFile(file);
    res.setHeader('content-type',({'.js':'text/javascript','.css':'text/css','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream');res.end(bytes);
  }catch{res.writeHead(404);res.end();}
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await puppeteer.launch({headless:true,executablePath:process.env.PUPPETEER_EXECUTABLE_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  const receipts=[];
  try{for(const [width,height] of [[1440,900],[390,844],[820,1180],[1180,820]]){
    const page=await browser.newPage(), errors=[], outbound=new Set();
    await page.setViewport({width,height,hasTouch:width!==1440,isMobile:width!==1440});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(!r.url().startsWith(origin))outbound.add(r.url());});
    await page.goto(origin,{waitUntil:'networkidle0'});
    const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    const click=async s=>{await page.waitForSelector(s,{visible:true,timeout:4000});await page.click(s);};
    const badge='[data-oim-item="approved-layout"]';
    await fit();await click(badge+' [data-oim-status="Deficient"]');
    assert.equal(await page.$eval(badge+' [aria-pressed="true"]',b=>b.textContent),'Deficient');
    await click(badge+' [data-oim-create-finding]');await fit();
    assert.equal(await page.evaluate(()=>demoState.inspection.answers['approved-layout']),'Deficient');
    await click('[data-sample]');await page.type('[name=measurement]','4 in from prior position');await click('[data-photo]');
    await click('button[type=submit]');await page.waitForFunction(()=>lastView==='evidence');
    const finding=await page.evaluate(()=>demoState.finding);
    assert(finding.observedCondition.includes('Fryer F-1')&&finding.correctiveAction&&finding.photo&&finding.measurement==='4 in from prior position');
    await page.evaluate(()=>show('finding'));assert.equal(await page.$eval('[name=measurement]',n=>n.value),finding.measurement);
    await page.evaluate(()=>show('lighting'));await fit();
    await click('[data-field-mode]');await click('[data-row="0"]');await fit();
    assert.equal(await page.$eval('[name=make]',n=>n.value),'Lithonia Lighting');
    await click('[name=make]');await page.keyboard.down('Control');await page.keyboard.press('a');await page.keyboard.up('Control');await page.keyboard.type('sure');
    await page.waitForFunction(()=>document.querySelector('[role=option]')?.textContent.includes('Sure-Lites'));
    await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
    assert.equal(await page.$eval('[name=make]',n=>n.value),'Sure-Lites');
    await click('.cafe-lighting-tests summary');await page.select('[name=inspectionType]','recurring');await page.select('[name=functionResult]','fail');await page.type('[name=deficiency]','Exit legend dim during test.');
    await click('button[value=next]');assert.equal(await page.$eval('[name=location]',n=>n.value),'Kitchen corridor');
    await click('[data-inventory]');await click('[data-add]');
    await page.type('[name=location]','Dining room');await page.type('[name=make]','Lumi');await click('[role=option]');
    await click('button[value=next]');assert.equal(await page.$eval('[name=location]',n=>n.value),'');
    assert(await page.$eval('[name=make]',n=>n.value.length>0));
    await click('[data-inventory]');await page.keyboard.press('Escape');
    assert.equal(await page.$eval('dialog',n=>n.open),false);
    assert.equal(await page.evaluate(()=>demoState.lighting.fixtures.length),4);
    assert.equal(await page.evaluate(()=>demoState.lighting.fixtures[0].deficiency),'Exit legend dim during test.');
    for(const i of [4,5,6,7]){await click('[data-add]');await page.type('[name=location]','Test fixture '+i);await click('button[value=save]');}
    assert(await page.$eval('[data-add]',b=>b.disabled));
    await page.evaluate(()=>show('lighting'));assert.equal(await page.$$eval('[data-row]',a=>a.length),8);
    await fit();
    await page.evaluate(()=>show('submittal'));await fit();
    assert.equal(await page.$$eval('[data-table] tbody tr',r=>r.length),2);
    await page.select('[data-schedule]','hood-schedule');assert(await page.$eval('[data-table]',t=>t.textContent.includes('H-1')));
    await page.select('[data-schedule]','system-data');assert(await page.$eval('[data-table]',t=>t.textContent.includes('ANSUL R-102')));
    await click('[data-evidence] details summary');assert.equal(await page.$$eval('[data-evidence] details',r=>r.length),5);
    await page.select('[data-sheet]','1');await page.waitForFunction(()=>document.querySelector('[data-page]').complete && document.querySelector('[data-page]').naturalWidth===1320);
    assert(await page.$eval('[data-page]',img=>img.src.endsWith('evidence.webp')));
    const file=await page.evaluate(async()=>{const res=await fetch(document.querySelector('a[download]').href);return String.fromCharCode(...new Uint8Array(await res.arrayBuffer()).subarray(0,4));});
    assert.equal(file,'%PDF');await click('[data-site]');assert.equal(await page.evaluate(()=>lastView),'site');
    assert.deepEqual(errors,[]);assert.deepEqual(Array.from(outbound),[]);
    receipts.push({width,height,checks:['native result selection','persisted checklist and finding','synthetic picture','measurement','re-open edited finding','Field Mode enter/exit','autocomplete keyboard and pointer','recurring test and deficiency','save and next','add similar without copying test results','eight-fixture limit','reopen saved inventory','no horizontal page overflow','no page exceptions or off-origin requests','three Builder schedules','five derived evidence rows','rendered drawing sheet picker','PDF bytes and return to site']});
    await page.close();
  }
  await fs.mkdir(path.dirname(receiptPath),{recursive:true});
  await fs.writeFile(receiptPath,JSON.stringify(receipts,null,2));console.log(JSON.stringify(receipts.map(r=>({width:r.width,checks:r.checks.length}))));
  }finally{await browser.close();server.closeAllConnections();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
