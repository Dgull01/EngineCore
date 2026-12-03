const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const [repo,rootArg,output]=process.argv.slice(2),root=path.resolve(rootArg),origin='http://localhost:47081';
const puppeteer=createRequire(path.resolve(repo,'package.json'))('puppeteer');
const dom='<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main id="fixture"></main></body></html>';
async function run(){
  const chrome=process.env.PUPPETEER_EXECUTABLE_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
  const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--disable-background-networking']});
  try{
    fs.mkdirSync(output,{recursive:true});
    const p=await browser.newPage(),errors=[],external=[];await p.setRequestInterception(true);
    p.on('pageerror',e=>errors.push(e.message));p.on('request',async r=>{
      const u=new URL(r.url());if(u.protocol==='data:'||u.protocol==='blob:')return r.continue();
      if(u.origin!==origin){external.push(u.origin);return r.abort();}if(u.pathname==='/')return r.respond({contentType:'text/html',body:dom});
      const f=path.resolve(root,'.'+u.pathname);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
      const ext=path.extname(f);await r.respond({contentType:({'.js':'text/javascript','.css':'text/css','.webp':'image/webp','.pdf':'application/pdf'})[ext]||'text/plain',body:fs.readFileSync(f)});
    });
    await p.goto(origin);
    await p.evaluate(async()=>{
      const {mountSite}=await import('/site/index.js');window.state={};
      window.go=view=>{mountSite(document.querySelector('#fixture'),{state,view,update:async p=>Object.assign(state,p),navigate:window.go});};
      window.go('site');
    });
    assert.equal(await p.$eval('#drawerTitle',n=>n.textContent),'EngineCore Café');
    for(const tab of ['contacts','systems','reports','work','notes','time','vault','overview']){await p.click('[data-drawer-tab="'+tab+'"]');assert.ok(await p.$eval('.cafe-panel',el=>el.innerText.length>40));}
    await p.evaluate(()=>{state.finding={observedCondition:'Dyno observation for F-1',component:'F-1',location:'H-1',measurement:'3.5 in',photo:true,correctiveAction:'Review associated scope.'};go('evidence');});
    await p.waitForSelector('.cafe-figure svg image');await p.select('[name=annotation]','highlight');
    await p.$eval('[name=evidenceNote]',e=>e.value='Dyno reviewer note');await p.click('.cafe-form [type=submit]');
    assert.equal(await p.evaluate(()=>state.annotation),'highlight');
    await p.click('[data-go=quote]');await p.select('[name=quoteOption]','survey');await p.$eval('[name=laborHours]',e=>{e.value='2';e.dispatchEvent(new Event('input',{bubbles:true}));});
    await p.click('.cafe-form [type=submit]');assert.equal(await p.evaluate(()=>state.laborHours),2);
    await p.click('[data-go=package]');await p.waitForSelector('.cafe-figure image');
    assert.match(await p.$eval('.cafe-workspace',e=>e.innerText),/\$200\.00/);
    const pdf=await p.evaluate(async()=>{
      const {createPackage}=await import('/site/package-pdf.js');
      const blob=await (await fetch('/site/kitchen.webp')).blob();
      const photo=await new Promise((resolve,reject)=>{const r=new FileReader;r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});
      const b64=bytes=>{let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(binary);};
      const seeded=await createPackage({},async()=>photo);
      const live=await createPackage(state,async()=>photo);
      return {seed:b64(seeded),live:b64(live)};
    });
    fs.writeFileSync(path.join(root,'site','sample-package.pdf'),Buffer.from(pdf.seed,'base64'));
    fs.writeFileSync(path.join(output,'session-package.pdf'),Buffer.from(pdf.live,'base64'));
    const widths=[];
    for(const width of [375,768,1440]){await p.setViewport({width,height:900});for(const view of ['site','history','evidence','quote','drawing','package']){await p.evaluate(v=>go(v),view);await p.waitForSelector('.cafe-workspace');const w=await p.evaluate(()=>document.documentElement.scrollWidth);widths.push({width,view,w});assert.ok(w<=width,view+' overflow '+w+'>'+width);}}
    await p.evaluate(()=>go('drawing'));const geometries=new Set();for(const direction of ['front','rear','flat']){await p.select('[name=projection]',direction);const pts=await p.$eval('.cafe-pipe polyline',el=>el.getAttribute('points'));assert.ok(!/NaN|Infinity/.test(pts));geometries.add(pts);}assert.equal(geometries.size,3);assert.ok(await p.$('.cafe-pipe polyline'));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    fs.writeFileSync(path.join(output,'site-component-dyno.json'),JSON.stringify({workSpace:'129f35bdd2259b65387e745c99a9a079077ca36a',viewports:widths,errors,externalRequests:external,pdf:'seed and changed session generated',editedQuote:'200.00',siteTabs:8},null,2));
    console.log('Site tabs, annotations, linked quote and package, 18 responsive routes and PDF generation passed.');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
