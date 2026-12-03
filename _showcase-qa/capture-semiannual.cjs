'use strict';
// Capture the public production client with a local-only synthetic API. No production session.
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const [driverPath,filename] = process.argv.slice(2);
const puppeteer = require(require.resolve('puppeteer',{paths:[path.resolve(driverPath)]}));
const id = 'b015a001-0000-4000-b000-000000000001', companyId = 'a015a001-0000-4000-b000-000000000001';
const sample = {id,company_id:companyId,job_number:'CAFÉ-SA-02',inspection_date:'2026-12-03',technician:'Café demonstration technician',customer:'Ember Table Hospitality',location:'EngineCore Café · 42 Ember Lane',
  status:'In Progress',revision:1,workspace_site_report_id:id,workspace_report_token:'local-only',workspace_filing_status:'draft',created_at:'2026-12-03T15:00:00Z',updated_at:'2026-12-03T15:00:00Z',
  payload:{systems:[{id:'H-1',groupId:'H-1',name:'EngineCore Café · Cook line',systemChoice:'Ansul R-102',hoodLabel:'Hood H-1',hoodLength:'10 ft',cylinders:[],spaces:[],links:[],ductPhotos:[],ductCount:1,duct1:'18 × 18 in',equipment:[
    {id:'G-1',label:'Griddle G-1',type:'Griddle'}, {id:'F-1',label:'Fryer F-1',type:'Fryer'}]}],review:{}}};
const cache = new Map();
const server=http.createServer(async (request,response) => {
  try {
    const {pathname:route}=new URL(request.url,'http://127.0.0.1');
    const json=(value,code=200)=>{response.writeHead(code,{'Content-Type':'application/json'});response.end(JSON.stringify(value));};
    if (route==='/api/auth/workspace/config') return json({enabled:false});
    if (route==='/api/auth/status') return json({needsSetup:false,user:{id:1,username:'Café demonstration technician',role:'technician',companyId}});
    if (route==='/api/company/profile') return json({company:{name:'EngineCore Café'}});
    if (route==='/api/jobs') return json({jobs:[sample]});
    if (route==='/api/jobs/'+id) return json({job:sample});
    if (request.method!=='GET'||!(route==='/'||/^\/(?:vendor\/)?[a-z0-9.-]+\.(?:css|js|svg|png|ico)$/i.test(route))) return json({},404);
    // Every outbound request is an anonymous GET for a public browser asset.
    if (!cache.has(route)) cache.set(route,fetch('https://semiannual.enginecore.org'+route,{redirect:'error'}).then(async res=>({status:res.status,type:res.headers.get('Content-Type'),body:Buffer.from(await res.arrayBuffer())})));
    const resource=await cache.get(route);
    response.writeHead(resource.status,{'Content-Type':resource.type||'text/plain'});response.end(resource.body);
  } catch {response.writeHead(500);response.end();}
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await puppeteer.launch({executablePath:process.env.PUPPETEER_EXECUTABLE_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try {
    const page=await browser.newPage();
    await page.setViewport({width:1220,height:830,deviceScaleFactor:1.4});
    await page.setBypassServiceWorker(true);
    await page.setRequestInterception(true);
    page.on('request',r=>r.url().startsWith(origin+'/')||/^(data|blob):/.test(r.url())?r.continue():r.abort());
    await page.goto(origin,{waitUntil:'networkidle2',timeout:45000});
    await page.waitForFunction(()=>document.querySelector('#locationDisplay')?.textContent.includes('EngineCore Café'),{timeout:20000});
    const checklist=await page.waitForSelector('.oim-system-v2',{visible:true});
    if (!(await checklist.evaluate(el=>el.open))) await page.click('.oim-system-v2 > summary');
    const section=await page.waitForSelector('[data-oim-section="configuration"]',{visible:true});
    if (!(await section.evaluate(el=>el.open))) await page.click('[data-oim-section="configuration"] > summary');
    const button=await page.waitForSelector('[data-oim-item="approved-layout"] [data-oim-status="Deficient"]',{visible:true});
    await button.click();
    assert(await page.$('[data-oim-item="approved-layout"].status-deficient'));
    await page.$eval('.oim-system-v2',el=>{
      document.activeElement.blur();
      window.scrollTo(0,el.getBoundingClientRect().top+scrollY-150);
    });
    const bounds=await page.$eval('.oim-system-v2',el=>{
      const r=el.getBoundingClientRect();
      return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height};
    });
    await fs.mkdir(path.dirname(filename),{recursive:true});
    await page.screenshot({path:filename,type:'webp',quality:88,clip:{x:bounds.x,y:bounds.y,width:bounds.width,height:Math.min(650,bounds.height)}});
    console.log(JSON.stringify({filename,assets:cache.size,capture:'Production Semi-Annual browser assets, local Café records, real checklist interaction.'}));
  } finally {await browser.close();server.closeAllConnections();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
