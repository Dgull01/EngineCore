/* Render the verified WorkSpace build locally. The browser can request only the synthetic fixture and tracked UI assets. */
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs');
const {createRequire}=require('node:module');
const [repo,release,out,kitchen]=process.argv.slice(2);
if(!kitchen)throw Error('Usage: node capture-workspace.cjs WORKSPACE_CHECKOUT VERIFIED_COMMIT OUTPUT_DIRECTORY CAFE_PHOTO');
const puppeteer=createRequire(path.resolve(repo,'package.json'))('puppeteer');
const origin='http://cafe.localhost', id='81000000-0000-4000-b000-000000000001';
const user={id:'82000000-0000-4000-b000-000000000001',name:'Casey Reed',companyId:'83000000-0000-4000-b000-000000000001',email:'service@example.invalid',role:'office',canEditPricing:false,canUseOdek:false};
const systems=[{id:'kitchen',system_type:'Kitchen Suppression',label:'Hood H-1',manufacturer:'ANSUL',notes:'R-102',status:'active'}, {id:'ext',system_type:'Fire Extinguishers',label:'Extinguishers',fe_count:3,floor_count:1,status:'active'}, {id:'lights',system_type:'Emergency Lighting',label:'Three fixtures',manufacturer:'Mixed',system_size:'1 floor',status:'active'}];
const site={id,name:'EngineCore Café',default_customer_name:'Ember Table Hospitality',city:'Hearthfield',state:'IL',address_line1:'42 Ember Lane',postal_code:'',protected_systems:systems,system_types:systems,image_url:'/cafe-photo.webp',open_work:1,next_service_at:'2026-12-10T16:00:00Z',last_service_at:'2026-06-10T16:00:00Z',summary:'One-story restaurant. The kitchen line, portable extinguishers and exit lighting are maintained on this site record.'};
const notes=[{id:'note-1',note_type:'Service completed',detail:'Replaced the kitchen corridor emergency-light battery and recorded the return visit.',source:'entered',entered_by_name:'Casey Reed',entered_at:'2026-06-10T16:15:00Z'}];
function fixture(p){
  const tables={'/api/auth/me':{user},'/api/companies/current':{company:{profile:{id:user.companyId,name:'EngineCore Café Demonstration'}}},'/api/sites':{sites:[site]},'/api/customers':{customers:[]},'/api/work-orders':{workOrders:[]},'/api/users':{users:[user]},'/api/inventory':{items:[]},'/api/services':{services:[]},'/api/appointments':{appointments:[]},'/api/calendar-events':{events:[]},'/api/channels':{channels:[]},'/api/ticker':{items:[],preferences:{speedSeconds:60}},'/api/signals':{signals:[]},'/api/spitballs':{spitballs:[]},'/api/pulse/layout-preferences':{layout:null,version:0},'/api/inventory/locations':{locations:[]},'/api/appointments':{appointments:[]},'/api/admin/users':{users:[user]},'/api/settings':{defaultTaxRate:0,canEdit:false},'/api/calendar/preferences':{preferences:{legend_orientation:'horizontal',technician_colors:{}}},'/api/pulse/wheel-preferences':{preferences:null},'/api/pulse/layer-alert-preferences':{rules:null},'/api/company-vault':{files:[]},'/api/company-vehicles':{vehicles:[]}};
  if(p==='/api/deeb/defaults')return {defaults:{},canEdit:false};if(p==='/api/deeb/equipment')return {manufacturers:[],models:[]};if(p==='/api/deeb/bootstrap')return {user,company:{id:user.companyId,name:'Café Demonstration'},sites:[site],context:{siteId:id,siteName:site.name},documents:[],templates:[]};
  if(p==='/api/deeb/context')return {context:{siteId:id,siteName:site.name,siteAddress:site.address_line1,systems:[]}};
  if(p==='/api/deeb/documents/cafe-example')return {id:'cafe-example',version:1,revision:1,status:'draft',document:{title:'EngineCore Café · Cooking-line position review',siteId:id,siteName:site.name,siteAddress:site.address_line1+', Hearthfield, IL',systemName:'Hood H-1 · ANSUL R-102',manufacturer:'ANSUL',model:'R-102',deficiencies:[{id:'fryer',title:'Fryer F-1 position review',category:'Observation',location:'Hood H-1',blocks:[{id:'obs',type:'observation',text:'Fryer F-1 appears offset from the position recorded on Café equipment sketch E-01.'},{id:'photo',type:'photo',layout:'single',photos:[{assetId:'cafe-photo',id:'cafe-photo',name:'Kitchen line · F-1',caption:'Fictional Café cooking line',src:'/api/deeb/assets/cafe-photo',width:1080,height:720,annotations:[{id:'fryer-mark',type:'arrow',points:[{x:430,y:185},{x:620,y:320}],color:'#efa92a'}]}]},{id:'method',type:'alternative',text:'Verify the recorded position against the applicable design before specifying corrections.'}]}]}};
  if(p==='/api/pulse/window-preferences')return {version:0,layout:null};
  if(p.endsWith('/permit-submittals'))return {submittals:[]};
  if(p.endsWith('/permit-piping-catalog'))return {parts:[]};
  if(p.endsWith('/permit-equipment'))return {equipment:[]};
  if(p.endsWith('/permit-piping-groups'))return {groups:[],assignments:[]};
  if(p.endsWith('/permit-piping-tool-bags'))return {toolBags:[]};
  if(p.includes('inventory/locations'))return {locations:[]};if(p.endsWith('/summary'))return {site,serviceNotes:notes};
  if(p.endsWith('/systems'))return {systems};
  if(p.endsWith('/contacts'))return {contacts:[{name:'Morgan Vale',title:'Site manager',primary_contact:true,email:'morgan@example.invalid'}]};
  if(p.endsWith('/vault'))return {files:[],folders:[]};
  if(p.endsWith('/inspections'))return {inspections:[]};
  if(p.endsWith('/findings')||p.includes('deficienc'))return {findings:[],records:[]};
  return tables[p]||{};
}
async function run(){
  fs.mkdirSync(out,{recursive:true});
  const chrome=process.env.PUPPETEER_EXECUTABLE_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
  const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--disable-background-networking','--disable-gpu']});
  try{
    const p=await browser.newPage();await p.setViewport({width:1280,height:870,deviceScaleFactor:1});
    await p.setRequestInterception(true);
    p.on('request',r=>{
      if(r.url().startsWith('data:'))return r.continue();
      const u=new URL(r.url());if(u.origin!==origin||r.method()!=='GET')return r.abort();
      if(u.pathname==='/api/deeb/assets/cafe-photo')return r.respond({contentType:'image/webp',body:fs.readFileSync(kitchen)});if(u.pathname.startsWith('/api/'))return r.respond({contentType:'application/json',body:JSON.stringify(fixture(u.pathname))});
      if(u.pathname==='/cafe-photo.webp')return r.respond({contentType:'image/webp',body:fs.readFileSync(kitchen)});
      const name=u.pathname==='/app'?'index.html':u.pathname.slice(1);
      if(!/^[\w./-]+\.(?:js|css|html|png|jpeg|webp|svg|ico)$/i.test(name)||name.includes('..'))return r.abort();
      try{const file=execFileSync('git',['-C',repo,'show',release+':'+name],{maxBuffer:6000000,stdio:['ignore','pipe','ignore']});return r.respond({contentType:name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.html')?'text/html':name.endsWith('.svg')?'image/svg+xml':'image/png',body:file});}catch{return r.abort();}
    });
    p.on('pageerror',e=>console.error('UI error',e.message));p.on('console',m=>{if(m.type()==='error')console.error('Console',m.text().slice(0,180));});p.on('dialog',d=>d.dismiss());await p.goto(origin+'/app',{waitUntil:'networkidle2'});await p.waitForSelector('.workspace-window[aria-label="Window 1"] [role="tab"]');
    await p.evaluate(()=>[...document.querySelectorAll('.workspace-window[aria-label="Window 1"] [role="tab"]')].find(b=>b.textContent.trim()==='Sites').click());
    const container=await p.waitForSelector('iframe.workspace-window-frame[data-layer-id="workspace:Sites"]');
    const frame=await container.contentFrame();await frame.waitForSelector('.site-card',{visible:true});
    await frame.click('.site-card');await frame.waitForSelector('#drawerBackdrop.open');
    await frame.waitForFunction(()=>document.querySelector('#drawerTitle')?.textContent==='EngineCore Café');
    await frame.waitForFunction(()=>document.querySelector('#drawerEnteredNotes')?.textContent.includes('Replaced'),{timeout:7000});
    const surface=await p.waitForSelector('.workspace-window[aria-label="Window 1"]');await surface.screenshot({path:path.join(out,'workspace.webp'),type:'webp',quality:88});
    await frame.click('#drawerClose');
    await p.goto(origin+'/deeb.html?id=cafe-example&findingId=fryer',{waitUntil:'networkidle2'});
    await p.waitForSelector('#studio:not([hidden])',{timeout:4500}).catch(async e=>{console.error('DEEB',await p.evaluate(()=>document.body.innerText.slice(-900)));throw e;});
    const annotation=await p.$('.dv-paper');if(annotation){await annotation.evaluate(x=>x.scrollIntoView({block:'center'}));}
    await p.screenshot({path:path.join(out,'deeb.webp'),type:'webp',quality:86});
    await p.goto(origin+'/permit-portal.html?siteId='+id,{waitUntil:'networkidle2'});
    await p.waitForSelector('#newBlankSubmittal',{visible:true,timeout:10000});await p.click('#newBlankSubmittal');
    await p.waitForSelector('.flex-sheet');await p.click('[data-live-form-step="drawings"]');await p.waitForSelector('.live-form-card',{visible:true});
    await p.screenshot({path:path.join(out,'builder.webp'),type:'webp',quality:86});console.log('Captured WorkSpace, Evidence Builder and Submittal Builder at '+release);
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
