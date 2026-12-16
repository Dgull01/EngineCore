// End-to-end visit checks. Test only the isolated Café with fictional values.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const [playwright,base,out,engine='chrome',dimensions='1260x860']=process.argv.slice(2);
const pw=require(path.resolve(playwright)),[width,height]=dimensions.split('x').map(Number);
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(base)||base==='https://enginecore-cafe-production.up.railway.app');
const touch=width<=1024;
fs.mkdirSync(out,{recursive:true});
const receipt={base,engine,width,height,steps:[],blocked:[],errors:[],external:[],formKiB:{},testsAt:new Date()};
const record=s=>{receipt.steps.push(s);console.log(s)};
const activate=async button=>touch?button.tap():button.click();
const tab=async p=>{
  const h=await p.locator('#app-pages iframe:visible').elementHandle();
  const f=await h.contentFrame();
  await f.waitForLoadState('domcontentloaded');
 await p.locator('#app-pages iframe[data-ready]:visible').waitFor();
 return f;
};
const choose=async(p,name)=>{await activate(p.locator('[data-go="'+name+'"]'));return tab(p)};
const start=async(p,view)=>{
 await p.goto(base+'/showcase/?view='+view,{waitUntil:'domcontentloaded',timeout:45000});
 await p.locator('#app-pages iframe:visible').waitFor({timeout:35000});return tab(p);
};
async function use(p){
 p.setDefaultTimeout(9500);
 p.on('pageerror',e=>receipt.errors.push(e.message.slice(0,130)));
 p.on('filechooser',()=>receipt.errors.push('A file picker opened.'));
 p.on('console',m=>{const t=m.text();if(m.type()==='error'&&!t.includes('focus-without-user-activation'))receipt.errors.push(t.slice(0,150))});
 p.on('response',r=>{
   const target=new URL(r.url());
   if(target.pathname.startsWith('/api/forms/'))receipt.formKiB[target.pathname.split('/').pop()]=Math.ceil(Number(r.headers()['content-length'])/1024);
   if(r.status()>=400)receipt.errors.push([target.pathname,r.status()]);
 });
 await p.route('**/*',route=>{
   const r=route.request(),url=new URL(r.url());
   if(url.origin!==base){receipt.external.push(url.origin);return route.abort()}
   if(!['GET','HEAD'].includes(r.method())&&!(r.method()==='POST'&&['/api/session','/api/reset'].includes(url.pathname))){
    receipt.blocked.push([r.method(),url.pathname]);return route.abort()}
   if(r.postData()?.includes('Map lab')||r.postData()?.includes('Counter A'))receipt.errors.push('A practice value reached the network.');
   return route.continue();
 });
}
async function check(browser){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch&&engine!=='firefox',reducedMotion:'reduce'});
 const a=await ctx.newPage(),b=await ctx.newPage();
 await Promise.all([use(a),use(b)]);
 const [sa,sb]=await Promise.all([start(a,'site'),start(b,'site')]);
 for(const ws of [sa,sb])await ws.locator('#siteInspectionActions [data-new-inspection="fe"]').waitFor();
 assert.equal(await sa.evaluate(()=>self.origin),'null');
 assert(await sa.evaluate(()=>{try{return !parent.document}catch{return true}}));
 await a.bringToFront();await activate(sa.locator('[data-drawer-tab="notes"]'));
 await activate(sa.locator('.note-option').first());
 await sa.locator('#noteDetail').fill('Counter A · fictional test note');
 await activate(sa.locator('#saveNote'));
 await sa.locator('#noteHistory').getByText('Counter A · fictional test note',{exact:true}).waitFor();
 assert(!(await sb.locator('#noteHistory').textContent()).includes('Counter A'));
 record('Same-browser visits and site notes isolated.');
 await activate(sa.locator('[data-drawer-tab="reports"]'));
 await activate(sa.locator('[data-resume-inspection]').first());
 const fe=await tab(a);
 await activate(fe.locator('#addFE'));
 const row=fe.locator('#recordForm');
 await row.locator('[name=type]').selectOption({index:2});
 await row.locator('[name=location]').fill('Map lab');
 await row.locator('#feInventoryOnly').check();
 await activate(row.locator('[type=submit]'));
 await fe.getByText('Map lab',{exact:true}).first().waitFor();
 await choose(a,'extinguishers');
 await fe.locator('#fieldHud').waitFor();
 await activate(fe.locator('[data-unplaced-fe]:visible').first());
 const r=await fe.locator('#mapBoard').boundingBox(),x=Math.round(r.x+r.width*.48),y=Math.round(r.y+r.height*.42);
 if(touch)await a.touchscreen.tap(x,y);else await a.mouse.click(x,y);
 const count=async n=>fe.waitForFunction(n=>document.querySelectorAll('#mapPins [data-fe-id]').length===n,n);
 await count(5);
 await activate(fe.locator('#mapUndo'));await count(4);
 await activate(fe.locator('#mapRedo'));await count(5);
 await choose(a,'inventory');
 await activate(fe.locator('#generatePDF'));
 await a.locator('#app-options[open]').waitFor();
 assert((await a.locator('#app-choices').innerText()).includes('Map lab'));
 assert.equal(await a.locator('#app-choices a').getAttribute('href'),'/showcase/samples/example-fe.pdf');
 await activate(a.locator('#app-options .app-close'));
 record('FE drawer, fifth device, floor map, undo, redo and draft review.');
 await choose(a,'site');
 await sa.locator('#siteInspectionActions').getByText(/5 extinguishers/).waitFor();
 await activate(sa.locator('[data-resume-inspection]').nth(1));
 const inspect=await tab(a);
 const item='[data-oim-item="approved-layout"] [data-oim-status="Deficient"]';
 for(const selector of ['.oim-system-v2','[data-oim-section="configuration"]']){
  const section=inspect.locator(selector).first();await section.waitFor({state:'attached'});
  if(!await section.evaluate(el=>el.open))await activate(section.locator(':scope > summary'));
 }
 await activate(inspect.locator(item).first());
 await inspect.waitForFunction(s=>document.querySelector(s)?.getAttribute('aria-pressed')==='true',item);
 await a.locator('#visit-context').getByText(/Draft updated/).waitFor();
 await choose(a,'site');
 await sa.locator('#siteInspectionActions').getByText(/1 checks? recorded/).waitFor();
 await activate(sa.locator('[data-resume-inspection]').nth(1));
 await inspect.locator(item).first().waitFor();
 assert.equal(await inspect.locator(item).first().getAttribute('aria-pressed'),'true');
 await activate(inspect.locator('[data-edit-hood-id="H-1"][data-system-details]').first());
 await activate(inspect.locator('#openFieldBuilder'));
 await inspect.locator('#fieldBuilder.open #fieldBuilderSvg').waitFor();
 await activate(inspect.locator('#openSystemDetails'));
 await inspect.locator('#openFieldBuilder').waitFor();
 record('Semi-Annual checklist round trip, System Details and native System Builder.');
 await b.bringToFront();
 const fe2=await choose(b,'extinguishers');
 await fe2.locator('#fieldHud').waitFor();
 assert.equal(await fe2.locator('#mapPins [data-fe-id]').count(),4);
 assert(!(await fe2.locator('body').textContent()).includes('Map lab'));
 await b.bringToFront();await activate(b.locator('#app-reset'));await activate(b.locator('#confirm'));await b.locator('#confirm-reset').waitFor({state:'hidden'});await b.locator('#app-pages iframe[title^="WorkSpace"]:visible').waitFor();
 const ws2=await tab(b);await ws2.locator('#siteInspectionActions').waitFor();
 await a.bringToFront();await choose(a,'site');await activate(sa.locator('[data-drawer-tab="notes"]'));
 await sa.locator('#noteHistory').getByText('Counter A · fictional test note',{exact:true}).waitFor();
 await activate(a.locator('#app-reset'));await activate(a.locator('#confirm'));await a.locator('#confirm-reset').waitFor({state:'hidden'});
 await a.locator('#app-pages iframe[title^="WorkSpace"]:visible').waitFor();const fresh=await tab(a);
 await fresh.locator('#siteInspectionActions').waitFor();
 assert(!(await fresh.locator('#noteHistory').textContent()).includes('Counter A'));
 assert.equal(await a.locator('#app-pages iframe').count(),1);
 const reset=await choose(a,'extinguishers');await reset.locator('#fieldHud').waitFor();
 assert.equal(await reset.locator('#mapPins [data-fe-id]').count(),4);
 assert.equal(await a.evaluate(()=>sessionStorage.length+localStorage.length),0);
 assert.deepEqual(await ctx.cookies(),[]);
 record('Independent resets clear only that tab. No persistent storage or cookies.');
 assert.deepEqual(receipt.errors,[]);assert.deepEqual(receipt.external,[]);assert.deepEqual(receipt.blocked,[]);
 record('No external traffic, file chooser, operational calls, or native field write on the wire.');
 await ctx.close();
}
(async()=>{
 const browser=engine==='chrome'?await pw.chromium.launch({channel:'chrome'}):await pw[engine].launch();
 try{await check(browser)}
 catch(e){
  let pageNumber=0;for(const p of browser.contexts().flatMap(c=>c.pages()))await p.screenshot({path:path.join(out,'failure-'+(++pageNumber)+'-'+engine+'-'+width+'-'+new URL(p.url()).searchParams.get('view')+'.png')}).catch(()=>{});
  throw e;
 }finally{fs.writeFileSync(path.join(out,'visit-'+engine+'-'+width+'.json'),JSON.stringify(receipt,null,2));await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1150));process.exitCode=1})
