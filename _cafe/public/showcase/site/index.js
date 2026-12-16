// The short example only needs an inventory list. All map links open the FE client.
const cafeExtinguisherLocations={front:{label:'Main entry'},dining:{label:'Dining room'},kitchen:{label:'Cook line · H-1'},rear:{label:'Service hall'}};
const cafeExtinguishers=Object.keys(cafeExtinguisherLocations).map((location,index)=>({location,number:index+1,type:index===2?'WET CHEM 6L':'ABC 5#'}));
import {cafeFixtures} from '../inspection/lighting.js';
import {drawerMarkup, vaultText as esc, protectedAssetSummary, systemCardSummary, contactMarkup, renderBlock, projectPoint30, projectPointUnfolded} from './vendor/workspace.js';
import {site, records, photoRecord, dollars, reference, watermark} from './records.js';
const stylesheet = new URL('./site.css', import.meta.url).href;
const sample = new URL('./sample-package.pdf', import.meta.url).href;
const action = (text,view,primary=false) => '<button type="button" class="cafe-button'+(primary?' cafe-primary':'')+'" data-go="'+view+'">'+esc(text)+'</button>';
const row = (label,value) => '<div class="drawer-row"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';
const section = (title,body) => '<section class="drawer-section"><h3>'+esc(title)+'</h3>'+body+'</section>';
const stamp = '<div class="cafe-watermark">'+watermark+'</div>';
const heading = (tool,title,description='') => '<header class="cafe-heading"><span class="drawer-kicker">'+esc(tool)+'</span><h2>'+esc(title)+'</h2>'+(description?'<p>'+esc(description)+'</p>':'')+'</header>';
const sitePhoto = '<img class="cafe-site-photo" width="1080" height="720" src="'+esc(site.photo)+'" alt="Fictional Café cooking line with griddle and fryer under Hood H-1">';
const historical = '<details class="cafe-record"><summary><span>Jun 10, 2026 · WO-C024</span><strong>Emergency-light battery replacement</strong></summary><p>Casey Reed replaced the battery in L2 after the June service visit. Morgan Vale provided access. A separate reviewer recorded the return test and closed the lighting finding on June 12.</p>'+row('Related equipment','L2 · Kitchen corridor')+row('Work order','Completed · Historical example')+row('Verification','Return test reviewed · Jun 12, 2026')+'</details>';
function bindGo(host,navigate) {
  host.querySelectorAll('[data-go]').forEach(b=>b.onclick??=()=>navigate(b.dataset.go));
}
function item(title,body) {return '<details class="cafe-record"><summary>'+esc(title)+'</summary>'+body+'</details>';}
function renderSite(host,ctx,data) {
  let tab='overview';
  const extinguishers=ctx.state.feEntries||cafeExtinguishers;
  const fixtures=ctx.state.lighting?.fixtures||cafeFixtures;
  const kind={exit_sign:'Exit sign',emergency_light:'Emergency light',combined:'Combination light'};
  const systems=site.systems.map(s=>({...s}));
  systems[1].fe_count=extinguishers.length;
  systems[2].label=fixtures.length+' fixtures';
  host.innerHTML='<article class="site-drawer">'+drawerMarkup.title+drawerMarkup.tabs+'<div class="cafe-panel"></div></article>';
  const q=s=>host.querySelector(s);
  q('.drawer-title').textContent=site.name;q('.customer').textContent=site.customer;
  q('.site-record-head').insertAdjacentHTML('beforeend',sitePhoto);
  const panel=q('.cafe-panel');
  function show(name) {
    tab=name;
    host.querySelectorAll('[data-drawer-tab]').forEach(b=>{
      b.classList.toggle('selected',b.dataset.drawerTab===name);
      b.setAttribute('aria-pressed',String(b.dataset.drawerTab===name));b.type='button';
    });
    const openFinding=section('Open deficiencies',action(data.current?'Open your inspection finding':'Review fryer position · CFE-F01','evidence'));
    const installed=systems.map((s,i)=>itemText(systemCardSummary(s),[
      row('Installed system','ANSUL R-102 · Wet chemical')+row('Hood','H-1 · Main cooking line')+row('Cooking appliances','F-1 double-basket fryer · G-1 griddle')+action('Open semi-annual inspection','inspection'),
      extinguishers.map(e=>row('FE-'+e.number,[e.type,cafeExtinguisherLocations[e.location]?.label,e.observed,e.followup].filter(Boolean).join(' · '))).join('')+action('Open extinguisher inventory','extinguishers'),
      fixtures.map((f,i)=>row('L'+(i+1),[kind[f.fixtureType],f.location,f.make,f.deficiency].filter(Boolean).join(' · '))).join('')+action('Open lighting field mode','lighting')
    ][i])).join('');
    const views={
      overview:()=>drawerMarkup.reality+section('Upcoming service',row('Dec 10, 2026','Kitchen system design review')+action('Start semi-annual inspection','inspection',true))+openFinding+drawerMarkup.timeline+section('Building',row('Occupancy',site.building)),
      systems:()=>section('Protected Systems & Assets',installed),
      reports:()=>section('Inspections',action('Open semi-annual inspection','inspection',true)+action('View coordinated package','package')+row('Dec 3, 2026',data.current?'Inspection draft · Finding recorded':'Semi-annual inspection · Training draft')+row('Jun 4, 2026','Kitchen and lighting service filed')),
      contacts:()=>section('Site Contacts',site.contacts.map(c=>contactMarkup(c,'site')).join('')),
      work:()=>section('Work Orders',historical+action('Open draft repair quotation','quote')),
      notes:()=>section('Service Note History',row('Nov 30, 2026','Site manager reported that the fryer was moved during floor cleaning.')+row('Jun 10, 2026','Replacement battery installed for L2. Follow-up test requested.')),
      time:()=>historyBody(data,ctx.state),
      vault:()=>section('Site Vault',action('View coordinated documents','package')+action('Open equipment sketch E-01','drawing')+item('Kitchen photograph · December 2026',sitePhoto+'<p>Synthetic field photograph.</p>'))
    };
    panel.innerHTML=views[tab]();
    if(tab==='overview'){
      q('#drawerAddress').textContent=site.address;q('#drawerSystems').textContent=protectedAssetSummary(systems)+' · '+extinguishers.length+' extinguishers · '+fixtures.length+' light fixtures';
      q('#drawerWork').textContent='1 scheduled review';q('#drawerLast').textContent='Jun 10, 2026';q('#drawerNext').textContent='Dec 10, 2026';
    }
    bindGo(panel,ctx.navigate);
  }
  host.querySelectorAll('[data-drawer-tab]').forEach(b=>b.onclick=()=>show(b.dataset.drawerTab));
  show(tab);
}
function itemText(safeSummary,body){return '<details class="cafe-record"><summary>'+safeSummary+'</summary>'+body+'</details>';}
let encodedPhoto;
function picture(){
  if(!encodedPhoto) encodedPhoto=fetch(site.photo,{credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>{if(!r.ok)throw Error('The Café photograph could not load.');return r.blob();}).then(blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('The photo could not be read.'));reader.readAsDataURL(blob);})).catch(err=>{encodedPhoto=undefined;throw err;});
  return encodedPhoto;
}
function sourceBanner(data){
  return '<p class="cafe-trace">'+(data.current?'From your semi-annual inspection':'Seeded inspection example')+' · CFE-F01 · Hood H-1</p>';
}
// The sketch, guided Next and in-form preview must carry the same saved draft.
// Only an explicitly labelled save action writes to the temporary Café visit.
function reviewForm(host,ctx,values,savedMessage) {
  const form=host.querySelector('form');
  const submit=form.querySelector('[type=submit]');
  const status=host.querySelector('.cafe-status');
  const labels={quote:'Save & open quotation',package:'Save & preview package',drawing:'Save & inspect drawing'};
  const links=[...host.querySelectorAll('[data-go]')].filter(b=>labels[b.dataset.go]);
  const initial=links.map(b=>b.textContent);
  let version=0,dirty=false;
  function change() {
    version++;
    if (dirty) return;
    dirty=true;
    status.textContent='Unsaved changes. Save before switching tools.';
    links.forEach(b=>{b.textContent=labels[b.dataset.go];});
    ctx.setAdvance?.(save);
  }
  async function save(next) {
    if (submit.disabled || !form.reportValidity()) return;
    const fields=host.querySelectorAll('[name^="annotation"]');
    for (const field of fields) if (!field.reportValidity()) return;
    const pending=version;
    submit.disabled=true;
    status.textContent='Saving to this visit…';
    try {
      await ctx.update(values());
      if (!host.isConnected) return;
      if (pending!==version) {
        status.textContent='There are newer changes. Save again to include them.';
        return;
      }
      dirty=false;
      links.forEach((b,i)=>{b.textContent=initial[i];});
      ctx.setAdvance?.(null);
      status.textContent=savedMessage;
      if (next) ctx.navigate(next);
    } catch (error) {
      status.textContent=error.message;
      if (next) status.scrollIntoView({block:'center'});
    } finally {submit.disabled=false;}
  }
  host.addEventListener('input',change);
  form.onsubmit=e=>{e.preventDefault();save();};
  links.forEach(b=>{b.onclick=()=>dirty?save(b.dataset.go):ctx.navigate(b.dataset.go);});
  return change;
}
function evidence(host,ctx,data){
  let draft={annotation:ctx.state.annotation||'arrow',annotationX:ctx.state.annotationX??62,annotationY:ctx.state.annotationY??49};
  host.innerHTML=heading('Deficiency Explanation & Evidence Builder','Cooking-line position review')+sourceBanner(data)+
    section('Observed condition','<p>'+esc(data.finding.observedCondition)+'</p>'+row('Installed system','ANSUL R-102')+row('Equipment',data.observed.equipment)+row('Reported measurement',data.finding.measurement||'Not recorded'))+
    section('Photographic evidence',data.finding.photo?'<div class="cafe-figure" aria-live="off">Loading field photograph…</div><div class="cafe-controls"><label>Annotation<select name="annotation"><option value="arrow">Arrow</option><option value="highlight">Highlight</option><option value="dimension">Measurement notation</option></select></label><label>Horizontal position (%)<input type="number" name="annotationX" min="0" max="100" step="1"></label><label>Vertical position (%)<input type="number" name="annotationY" min="0" max="100" step="1"></label></div><p class="cafe-meta">Tap the photograph or use the position fields to place the annotation.</p>':'<p>This inspection has no attached photograph.</p>'+action('Return to inspection','inspection'))+
    section('Evidence & applicability','<p>'+esc(reference)+'</p>'+action('Inspect source drawing','drawing')+'<p>Sketch E-01 identifies the recorded appliance positions. Manufacturer criteria, installed coverage and jurisdictional requirements still need qualified review.</p>')+
    '<form class="cafe-form"><label>Reviewer note<textarea name="evidenceNote" maxlength="400" rows="3">'+esc(data.evidenceNote)+'</textarea></label><div class="cafe-actions"><button type="submit" class="cafe-button cafe-primary">Save evidence review</button>'+action('Open repair quotation','quote')+'</div><p class="cafe-status" role="status"></p></form>';
  const changed=reviewForm(host,ctx,()=>({...draft,evidenceNote:host.querySelector('[name=evidenceNote]').value.trim()}),'Evidence review saved to this session.');
  if(data.finding.photo){
    const figure=host.querySelector('.cafe-figure'),fields=[...host.querySelectorAll('[name^="annotation"]')];
    let src;
    const draw=()=>{if(src)figure.innerHTML=renderBlock({layout:'single',photos:[photoRecord(draft,data.finding,src)]});};
    function syncFields(){for(const f of fields)f.value=draft[f.name];}
    syncFields();fields.forEach(f=>{f.oninput=()=>{if(!f.checkValidity()||!f.value)return;draft[f.name]=f.name==='annotation'?f.value:Number(f.value);draw();};});
    picture().then(v=>{if(figure.isConnected){src=v;draw();}}).catch(e=>{figure.textContent=e.message;});
    figure.onclick=e=>{const svg=e.target.closest('svg');if(!svg)return;const rect=svg.getBoundingClientRect();draft.annotationX=Math.round(100*(e.clientX-rect.left)/rect.width);draft.annotationY=Math.round(100*(e.clientY-rect.top)/rect.height);syncFields();draw();changed();};
  }
}
function quote(host,ctx,data){
  host.innerHTML=heading('Repair quotation','Corrective scope and quote','Illustrative prices in USD. Office review is pending.')+sourceBanner(data)+section('Inherited corrective scope','<p>'+esc(data.scope)+'</p>')+
    '<form class="cafe-form"><div class="cafe-controls"><label>Proposed method<select name="quoteOption"><option value="review">Verify placement and renew position labels</option><option value="survey">Survey the layout and update the sketch</option></select></label><label>Technician hours<input name="laborHours" type="number" min="0.25" max="8" step="0.25" required></label></div><div class="cafe-prices" aria-live="polite"></div>'+
    section('Outstanding review','<p>Confirm design applicability, access and the actual corrective scope before release. Any system alteration requires a separate design and estimate.</p>')+
    '<div class="cafe-actions"><button class="cafe-button cafe-primary" type="submit">Save quote draft</button>'+action('Preview coordinated package','package')+'</div><p class="cafe-status" role="status"></p></form>';
  const f=host.querySelector('form'),hours=f.elements.laborHours,option=f.elements.quoteOption,summary=host.querySelector('.cafe-prices');
  hours.value=data.hours;option.value=data.quoteOption;
  const changes=()=>({laborHours:Number(hours.value),quoteOption:option.value});
  const refresh=()=>{if(!hours.validity.valid){summary.textContent='Enter a quarter-hour increment between 0.25 and 8.';return;}summary.innerHTML=estimateTable(records({...ctx.state,...changes()}));};
  f.oninput=refresh;refresh();
  reviewForm(host,ctx,changes,'Draft saved to this session.');
}
function estimateTable(data){
  return '<table><caption>Illustrative estimate</caption><thead><tr><th>Scope item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>'+data.estimate.lineItems.map(l=>'<tr><td>'+esc(l.description)+'</td><td>'+esc(l.quantity)+'</td><td>'+dollars(Number(l.unitPrice)*100)+'</td><td>'+dollars(l.line_total_cents)+'</td></tr>').join('')+'</tbody><tfoot><tr><th colspan="3">Draft total · USD</th><td>'+dollars(data.estimate.total_cents)+'</td></tr></tfoot></table>';
}
function historyBody(data,state){
  return section('Site history',
    (state.quoteOption?item('This session · Repair quote draft',action('Open quote draft','quote')):'')+
    (state.evidenceNote||state.annotation?item('This session · Evidence review',action('Open evidence review','evidence')):'')+
    (state.inspection?.saved?item('This session · Semi-annual inspection',action('Open inspection','inspection')+(data.current?action('Open linked finding','evidence'):'')):'')+
    item('Dec 10, 2026 · Scheduled design review','<p>Upcoming appointment. Site manager Morgan Vale will provide access to the cooking line.</p>')+
    item('Dec 3, 2026 · Cooking-line position review',sourceBanner(data)+action('Review finding','evidence')+action('View proposed scope','quote'))+
    item('Nov 30, 2026 · Site manager note','<p>Fryer moved during floor cleaning. Compare appliance placement with the filed equipment sketch before identifying corrective work.</p>')+
    historical+item('Jun 4, 2026 · Kitchen and lighting service','<p>Technician filed the semi-annual kitchen inspection and recorded a battery finding for fixture L2. Corrective visit WO-C024 followed on June 10.</p>'));
}
function documentPackage(host,ctx,data){
  const answers=Object.entries(ctx.state.inspection?.answers||{});
  host.innerHTML=heading('Site documents','Coordinated service package')+sourceBanner(data)+
    '<article class="cafe-paper">'+stamp+'<h3>Inspection record</h3>'+row('Site',site.name)+row('Customer',site.customer)+row('System','ANSUL R-102 · Hood H-1')+'<p>'+esc(data.finding.observedCondition)+'</p>'+row('Measurement',data.finding.measurement||'Not recorded')+
    (answers.length?row('Recorded checklist items',answers.length):'')+'</article>'+
    '<article class="cafe-paper">'+stamp+'<h3>Deficiency explanation & supporting evidence</h3><p>'+esc(data.evidenceNote)+'</p>'+row('Reference','Equipment sketch E-01 · rev. A · sheet 1')+(data.finding.photo?'<div class="cafe-figure">Loading photograph…</div>':'')+'</article>'+
    '<article class="cafe-paper">'+stamp+'<h3>Repair proposal · Draft</h3><p>'+esc(data.scope)+'</p>'+estimateTable(data)+'<p>Illustrative scope. Design review, pricing approval and customer authorization remain outstanding.</p></article>'+
    '<div class="cafe-actions"><button type="button" class="cafe-button cafe-primary" data-current-export>Download session PDF</button><a href="'+sample+'" download="EngineCore-Cafe-Sample.pdf" class="cafe-button">Download seeded sample PDF</a>'+action('Return to site history','history')+'</div><p class="cafe-meta">The session PDF includes your saved entries. The seeded sample shows the starting Café example.</p>';
  const download=host.querySelector('[data-current-export]');
  const note=host.querySelector('.cafe-meta');
  download.onclick=async()=>{
    download.disabled=true;
    try {
      const {createPackage}=await import('./package-pdf.js');
      const bytes=await createPackage(ctx.state,picture);
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
      const link=document.createElement('a');link.href=url;link.download='EngineCore-Cafe-Session.pdf';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
      note.textContent='Watermarked session PDF prepared.';
    }catch(err){note.textContent='Unable to prepare the session PDF. '+err.message;}finally{download.disabled=false;}
  };
  const figure=host.querySelector('.cafe-figure');
  if(figure)picture().then(src=>{if(figure.isConnected)figure.innerHTML=renderBlock({layout:'single',photos:[photoRecord(ctx.state,data.finding,src)]});}).catch(e=>{figure.textContent=e.message;});
}
function drawing(host){
  host.innerHTML=heading('Café site vault','Equipment sketch E-01','Fictional equipment record · Revision A · Sheet 1')+
    '<div class="cafe-paper">'+stamp+'<h3>Recorded cooking-line arrangement</h3><div class="cafe-plan"><div>Hood H-1</div><div><span>G-1 · Griddle</span><span>F-1 · Fryer</span></div></div><p>The sketch identifies the intended arrangement for comparison with the visit photograph. Dimensions, acceptance criteria and approved protection details are outside this record.</p></div>'+
    action('Open editable Drawing Studio','studio')+section('Pipe Builder · Projection study','<label class="cafe-field">Drawing view<select name="projection"><option value="front">Front right isometric</option><option value="rear">Rear left isometric</option><option value="flat">Unfolded</option></select></label><div class="cafe-pipe"></div><p>Fictional route geometry, shown with the production Pipe Builder projection functions. This study has no design approval or hydraulic evaluation.</p>')+action('Review the field evidence','evidence');
  const select=host.querySelector('[name="projection"]'),canvas=host.querySelector('.cafe-pipe');
  const points=[{x:0,y:0,z:0},{x:0,y:0,z:75},{x:0,y:20,z:75},{x:100,y:20,z:75},{x:100,y:20,z:40}];
  function draw(){
    const projected=points.map(p=>select.value==='flat'?projectPointUnfolded(p):projectPoint30(p,{viewDirection:select.value==='rear'?'REAR_LEFT':'FRONT_RIGHT'}));
    const xs=projected.map(p=>p.x),ys=projected.map(p=>p.y),minX=Math.min(...xs),maxY=Math.max(...ys),scale=Math.min(400/(Math.max(...xs)-minX||1),155/(maxY-Math.min(...ys)||1));
    const coords=projected.map(p=>({x:25+(p.x-minX)*scale,y:18+(p.y-Math.min(...ys))*scale}));
    canvas.innerHTML='<svg viewBox="0 0 460 195" role="img" aria-label="Synthetic pipe run in the selected projection"><polyline points="'+coords.map(p=>p.x+','+p.y).join(' ')+'" stroke="#245d79" stroke-width="4" fill="none"/>'+coords.map((p,i)=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="4" fill="#a94321"/><text x="'+(p.x+7)+'" y="'+(p.y+11)+'" font-size="11">'+(i+1)+'</text>').join('')+'</svg>';
  }
  select.onchange=draw;draw();
}
export function mountSite(root,ctx) {
  if(!document.querySelector('link[data-cafe-site-style]')){
    const link=document.createElement('link');link.rel='stylesheet';link.href=stylesheet;link.dataset.cafeSiteStyle='';document.head.append(link);
  }
  const host=document.createElement('div');host.className='cafe-workspace';root.replaceChildren(host);
  const data=records(ctx.state||{});
  switch(ctx.view){
    case 'evidence': evidence(host,ctx,data);break;
    case 'quote': quote(host,ctx,data);break;
    case 'package': case 'documents': documentPackage(host,ctx,data);break;
    case 'history':host.innerHTML=heading('WorkSpace · Time Machine',site.name)+historyBody(data,ctx.state)+action('Open site overview','site');break;
    case 'drawing':drawing(host);break;
    default:renderSite(host,ctx,data);
  }
  bindGo(host,ctx.navigate);
}
