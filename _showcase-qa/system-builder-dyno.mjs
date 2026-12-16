import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';
import {createCafe} from '../_cafe/server.mjs';

const [runtime,receiptDirectory,host]=process.argv.slice(2);
if (!runtime || !receiptDirectory) throw Error('Supply a Puppeteer-equipped checkout and a receipt directory.');
if (host) assert.equal(host,'https://enginecore-cafe-production.up.railway.app');
const puppeteer=createRequire(path.resolve(runtime,'package.json'))('puppeteer');
const targetSizes=[
  {name:'desktop',width:1440,height:960,hasTouch:false},
  {name:'tablet-portrait',width:820,height:1180,hasTouch:true},
  {name:'tablet-landscape',width:1180,height:820,hasTouch:true},
  {name:'phone',width:390,height:844,hasTouch:true}
];
const canvas='#fieldBuilderSvg';
const openBuilder='[data-open-system-builder]';
const checkResult='[data-oim-item="approved-layout"] [data-oim-status="Pass"]';

async function click(page,selector,touch=false) {
  const control=await page.waitForSelector(selector,{visible:true});
  if (touch) await control.tap();else await control.click();
}

async function newVisit(browser,origin,viewport,route,issues) {
  const context=await browser.createBrowserContext();
  const page=await context.newPage();
  await page.setViewport({...viewport,isMobile:viewport.hasTouch,deviceScaleFactor:1});
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>issues.push(e.message));
  page.on('console',m=>{if(m.type()==='error' && /content security policy/i.test(m.text())) issues.push(m.text());});
  page.on('request',r=>{
    if(r.url().startsWith('http') && new URL(r.url()).origin!==origin) issues.push('Unexpected origin '+new URL(r.url()).origin);
  });
  page.on('response',r=>{if(r.status()>=400 && !r.url().endsWith('favicon.ico')) issues.push(r.status()+' '+new URL(r.url()).pathname);});
  await page.goto(origin+'/showcase/?'+route);
  return {context,page};
}

async function namesOfPlacedNozzles(page) {
  return page.$$eval(canvas+' [data-builder-kind="nozzle"][data-object-id]',nodes=>
    [...new Set(nodes.map(n=>n.dataset.objectId))].sort());
}

async function nozzleShape(page,svgSelector,identity) {
  // Read the visibly drawn two-part drop, excluding the larger transparent hit area.
  // The read-only preview retains the record note in its native SVG title.
  return page.$$eval(svgSelector+' .hood-sketch-standalone-nozzle', (groups,key)=>{
    const group=groups.find(g=>g.dataset.objectId===key || g.querySelector('title')?.textContent.includes(key));
    return group?.querySelector('path[data-standalone-feature="two-part-drop"]')?.getAttribute('d');
  },identity);
}

// Request the point in SVG units through the production drawing's transformation
// matrix. The input below is a real Chromium mouse or touch action. No event is
// dispatched into the application from this helper.
async function placeAt(page,offset,touch) {
  const svg=await page.waitForSelector(canvas,{visible:true});
  await svg.evaluate(el=>el.scrollIntoView({block:'center',inline:'center',behavior:'instant'}));
  const point=await svg.evaluate((el,inches)=>{
    // The qualified native front elevation maps the 120-inch H-1 hood to 82..1118.
    const p=el.createSVGPoint();p.x=82+(1118-82)*inches/120;p.y=255;
    const frame=el.closest('.field-canvas-frame');
    if(frame){
      const view=p.matrixTransform(el.getScreenCTM()),r=frame.getBoundingClientRect();
      frame.scrollLeft+=view.x-Math.max(r.left+10,Math.min(r.right-10,view.x));
      frame.scrollTop+=view.y-Math.max(r.top+10,Math.min(r.bottom-10,view.y));
    }
    const q=p.matrixTransform(el.getScreenCTM());
    return {x:q.x,y:q.y,hit:el.contains(document.elementFromPoint(q.x,q.y))};
  },offset);
  assert.ok(point.hit,'The hood target must be visible and reachable by a visitor.');
  if(touch) await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);
  return {x:Math.round(point.x),y:Math.round(point.y)};
}

async function selectText(page,selector,value) {
  const field=await page.waitForSelector(selector,{visible:true});
  await field.focus();await page.keyboard.press('Home');await page.keyboard.down('Shift');await page.keyboard.press('End');await page.keyboard.up('Shift');
  await page.keyboard.type(value);await page.keyboard.press('Tab');
}

async function waitForFit(page) {
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),'The public builder must fit horizontally.');
}

async function saveToInspection(page,touch) {
  const saved=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/session' && r.request().method()==='PATCH' && r.status()===200 && r.request().postData()?.includes('"systemBuilder"'));
  await click(page,'#fieldSaveClose',touch);
  const {state}=await (await saved).json();
  await page.waitForSelector(openBuilder,{visible:true});
  return state;
}

async function exercise(browser,origin,target) {
  const {name,...viewport}=target,issues=[];
  const {context,page}=await newVisit(browser,origin,viewport,'view=site&guide=1',issues);
  const touch=target.hasTouch,notes='Fictional placement '+name;
  const receipt={viewport,inputs:touch?'touch and keyboard':'mouse and keyboard',checks:[]};
  const passed=check=>receipt.checks.push(check);
  try {
    await click(page,'#step-next',touch);
    await page.waitForSelector('[data-builder-preview] svg',{visible:true});
    assert.match(await page.$eval('.inspection-builder figcaption',e=>e.innerText),/1 placed · 1 awaiting placement/);
    await click(page,checkResult,touch);
    await click(page,openBuilder,touch);
    await page.waitForSelector(canvas,{visible:true});
    assert.equal(new URL(page.url()).searchParams.get('view'),'system-builder');
    assert.equal(new URL(page.url()).searchParams.get('guide'),'1');
    await waitForFit(page);
    const dock=await page.$eval('#fieldWorkTabs',el=>getComputedStyle(el).display);
    assert.equal(dock,'grid','Builder controls must have their final styles as soon as the view opens.');
    passed('Guided site and Semi-Annual inspection open the builder with a saved checklist result');
    await page.$eval('.cafe-builder',el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    await page.screenshot({path:path.join(receiptDirectory,name+'-open.png')});
    await click(page,'#fieldZoomFit',touch);
    const fitWidth=await page.$eval(canvas,svg=>svg.getBoundingClientRect().width);
    await click(page,'#fieldZoomIn',touch);
    await page.waitForFunction((sel,w)=>document.querySelector(sel).getBoundingClientRect().width>w+2,{},canvas,fitWidth);
    await click(page,'#fieldZoomFit',touch);
    await page.waitForFunction((sel,w)=>Math.abs(document.querySelector(sel).getBoundingClientRect().width-w)<=2,{},canvas,fitWidth);
    assert.equal(await page.$eval('#fieldZoomFit',b=>b.getAttribute('aria-pressed')),'true');
    await click(page,'#fieldPan',touch);
    assert.equal(await page.$eval('#fieldPan',b=>b.getAttribute('aria-pressed')),'true');
    await click(page,'#fieldPan',touch);
    passed('Zoom enlarges the drawing, Fit restores its extent, and Pan can be switched on and off');
    const seed=await namesOfPlacedNozzles(page);
    const preset='[data-quick-preset="straight-down"]';
    const tool=await page.waitForSelector(preset,{visible:true});
    const accessibility=await page.evaluate((s)=>{
      const svg=document.querySelector(s),preset=document.querySelector('[data-quick-preset="straight-down"]');
      const box=svg.getBoundingClientRect(),target=preset.getBoundingClientRect();
      return {canvasLabel:svg.getAttribute('aria-label') || svg.querySelector('title')?.textContent || '',
        canvasWidth:Math.round(box.width),presetName:preset.getAttribute('aria-label')||preset.textContent.trim(),presetHeight:Math.round(target.height)};
    },canvas);
    assert.ok(accessibility.canvasLabel && accessibility.canvasWidth>=220);
    assert.ok(accessibility.presetName && accessibility.presetHeight>=24);
    receipt.visualControls=accessibility;
    await tool.focus();await page.keyboard.press('Enter');
    const placement=await placeAt(page,28,touch);
    await page.waitForFunction((s,ids)=>[...document.querySelectorAll(s+' [data-builder-kind="nozzle"]')].some(n=>!ids.includes(n.dataset.objectId)),{},canvas,seed);
    const added=(await namesOfPlacedNozzles(page)).filter(id=>!seed.includes(id));
    assert.equal(added.length,1);const id=added[0];
    await page.waitForSelector('#fieldDeviceOffset',{visible:true});
    const initialOffset=Number(await page.$eval('#fieldDeviceOffset',f=>f.value));
    assert.ok(Math.abs(initialOffset-28)<=2,'Recorded the tapped hood location');
    const firstShape=await nozzleShape(page,canvas,id);assert.match(firstShape,/^M/);
    passed('Keyboard activates the native Nozzle control and a drawing tap creates one nozzle at the requested offset');
    await selectText(page,'#fieldDeviceNotes',notes);
    await selectText(page,'#fieldDeviceMarking','Café sample');
    await page.select('#fieldDeviceProtects','F-1');
    await click(page,'#fieldMoveSelected',touch);
    const movement=await placeAt(page,82,touch);
    await page.waitForFunction(()=>Math.abs(Number(document.querySelector('#fieldDeviceOffset')?.value)-82)<=2);
    assert.deepEqual(await namesOfPlacedNozzles(page),[...seed,id].sort());
    const movedShape=await nozzleShape(page,canvas,id);assert.match(movedShape,/^M/);
    assert.notEqual(movedShape,firstShape,'Moving the nozzle must move the rendered path');
    receipt.positions={placement,movement};
    await waitForFit(page);
    await page.screenshot({path:path.join(receiptDirectory,name+'-placed.png')});
    const state=await saveToInspection(page,touch);
    const device=state.systemBuilder.devices.find(d=>d.id===id);
    assert.equal(device.notes,notes);assert.equal(device.preset,'straight-down');assert.ok(Math.abs(device.x-82)<=2);
    assert.equal(device.marking,'Café sample');assert.equal(device.protects,'F-1');
    assert.equal(state.inspection.answers['approved-layout'],'Pass');
    assert.equal(await page.$eval(checkResult,b=>b.getAttribute('aria-pressed')),'true');
    await page.waitForSelector('[data-builder-preview] svg',{visible:true});
    assert.match(await page.$eval('.inspection-builder figcaption',e=>e.innerText),/2 placed · 1 awaiting placement/);
    assert.equal(await nozzleShape(page,'[data-builder-preview] svg',notes),movedShape,'The form preview must draw the saved device in its true location');
    passed('Moving and editing preserves device identity and saves alongside the existing inspection answers');
    const second=await newVisit(browser,origin,viewport,'view=system-builder&guide=1',issues);
    try {
      await second.page.waitForSelector(canvas,{visible:true});
      assert.deepEqual(await namesOfPlacedNozzles(second.page),seed);
      assert(!await second.page.$('[data-device-id="'+id+'"]'));
    } finally {await second.context.close();}
    passed('A fresh visitor follows the direct link and sees the original seed');
    await click(page,openBuilder,touch);
    await page.waitForSelector(canvas,{visible:true});
    assert.deepEqual(await namesOfPlacedNozzles(page),[...seed,id].sort());
    assert.equal(await nozzleShape(page,canvas,id),movedShape,'Reopened builder must match the actual form preview');
    await click(page,'[data-workbench-tab="placed"]',touch);
    await click(page,'#fieldDeviceInventory [data-device-id="'+id+'"]',touch);
    assert.equal(await page.$eval('#fieldDeviceNotes',f=>f.value),notes);
    assert.equal(await page.$eval('#fieldDeviceMarking',f=>f.value),'Café sample');
    assert.equal(await page.$eval('#fieldDeviceProtects',f=>f.value),'F-1');
    assert.ok(Math.abs(Number(await page.$eval('#fieldDeviceOffset',f=>f.value))-82)<=2);
    passed('Reopening from the Semi-Annual form reproduces the geometry, note and selected device record');
    await click(page,'#fieldDeleteSelected',touch);
    await page.waitForFunction((s,id)=>!document.querySelector(s+' [data-object-id="'+id+'"]'),{},canvas,id);
    const afterDelete=await saveToInspection(page,touch);
    assert(!afterDelete.systemBuilder.devices.some(d=>d.id===id));
    assert.match(await page.$eval('.inspection-builder figcaption',e=>e.innerText),/1 placed · 1 awaiting placement/);
    passed('Deleting a selected placement removes it from the drawing and persisted inspection');
    await click(page,openBuilder,touch);
    await click(page,'[data-workbench-tab="unplaced"]',touch);
    await click(page,'#fieldUnplacedInventory [data-device-id="cafe-nozzle-1"]',touch);
    await placeAt(page,64,touch);
    await page.waitForSelector(canvas+' [data-builder-kind="nozzle"][data-object-id="cafe-nozzle-1"]');
    const placedSeed=await saveToInspection(page,touch);
    const seeded=placedSeed.systemBuilder.devices.filter(d=>d.id==='cafe-nozzle-1');
    assert.equal(seeded.length,1);assert.ok(Math.abs(seeded[0].x-64)<=2);
    assert.equal(placedSeed.systemBuilder.devices.length,afterDelete.systemBuilder.devices.length);
    passed('A recorded unplaced nozzle acquires a tap position without adding another device');
    if(!touch){
      await click(page,openBuilder);
      const link=await page.waitForSelector('[data-quick-device="link"]',{visible:true});
      await link.focus();await page.keyboard.press('Space');
      let reachedCanvas=false;
      for(let tabs=0;tabs<50;tabs++){
        reachedCanvas=await page.$eval(canvas,svg=>document.activeElement===svg);
        if(reachedCanvas)break;
        await page.keyboard.press('Tab');
      }
      assert.ok(reachedCanvas,'Keyboard visitors must be able to tab from the placement toolbar to the drawing');
      await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
      const keyboardSaved=await saveToInspection(page,false);
      const originalIds=new Set(placedSeed.systemBuilder.devices.map(d=>d.id));
      const byKey=keyboardSaved.systemBuilder.devices.filter(d=>!originalIds.has(d.id));
      assert.equal(byKey.length,1);assert.equal(byKey[0].kind,'link');assert.ok(Number.isFinite(byKey[0].x));
      passed('Desktop keyboard operates the placement tool and saves a link without pointer input on the drawing');
    }
    await click(page,'#reset',touch);await click(page,'#confirm',touch);
    await page.waitForSelector('.site-drawer, #app-pages iframe[data-ready]',{visible:true});
    await click(page,'[data-go="inspection"]',touch);await page.waitForSelector(openBuilder,{visible:true});
    assert.equal(await page.$eval(checkResult,b=>b.getAttribute('aria-pressed')),'false');
    assert.match(await page.$eval('.inspection-builder figcaption',e=>e.innerText),/1 placed · 1 awaiting placement/);
    await click(page,openBuilder,touch);await page.waitForSelector(canvas,{visible:true});
    assert.deepEqual(await namesOfPlacedNozzles(page),seed);
    assert(!await page.$('[data-device-id="'+id+'"]'));
    await click(page,'[data-workbench-tab="unplaced"]',touch);
    await page.waitForSelector('#fieldUnplacedInventory [data-device-id="cafe-nozzle-1"]',{visible:true});
    passed('Reset returns to the seed and clears both the inspection selection and visitor placement');
    assert.deepEqual(issues,[]);passed('All observed requests remain on the isolated origin with no page, CSP or HTTP errors');
    return receipt;
  } catch(error) {
    await page.screenshot({path:path.join(receiptDirectory,name+'-failure.png')}).catch(()=>{});
    console.error(name+': '+page.url()+' after '+receipt.checks.length+' completed checks',issues);
    throw error;
  } finally {await context.close();}
}

let server,browser;
try {
  await mkdir(receiptDirectory,{recursive:true});
  if(!host){server=await createCafe({env:{}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));}
  const origin=host || 'http://127.0.0.1:'+server.address().port;
  browser=await puppeteer.launch({headless:true,args:['--disable-extensions']});
  const results=[];
  for(const target of targetSizes) results.push(await exercise(browser,origin,target));
  await writeFile(path.join(receiptDirectory,'system-builder-dyno.json'),JSON.stringify({at:new Date(),origin,results},null,2));
  console.log(JSON.stringify(results.map(r=>({width:r.viewport.width,touch:r.viewport.hasTouch,checks:r.checks.length}))));
} finally {await browser?.close();server?.close();}
