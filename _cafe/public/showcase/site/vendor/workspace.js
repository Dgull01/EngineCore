// Generated from Dgull01/WorkSpace 129f35bdd2259b65387e745c99a9a079077ca36a. See refresh-site-components.cjs.

export const drawerMarkup={"title":"<div class=\"drawer-kicker\">Site Record</div><div class=\"site-record-head\"><div><h2 id=\"drawerTitle\" class=\"drawer-title\"></h2><div id=\"drawerCustomer\" class=\"customer\"></div></div></div>","tabs":"<div class=\"drawer-tabs\"><button class=\"selected\" data-drawer-tab=\"overview\">Overview</button><button data-drawer-tab=\"systems\">Systems</button><button data-drawer-tab=\"reports\">Inspections</button><button data-drawer-tab=\"contacts\">Contacts</button><button data-drawer-tab=\"work\">Work Orders</button><button data-drawer-tab=\"notes\">Service Notes</button><button data-drawer-tab=\"time\">Time Machine</button><button data-drawer-tab=\"vault\">Vault</button></div>","reality":"<div class=\"drawer-section\"><h3>Current Reality</h3><div class=\"drawer-row\"><span>Site address</span><strong id=\"drawerAddress\"></strong></div><div class=\"drawer-row\"><span>Protected assets</span><strong id=\"drawerSystems\"></strong></div><div class=\"drawer-row\"><span>Open work</span><strong id=\"drawerWork\"></strong></div></div>","timeline":"<div id=\"siteTimelineSection\" class=\"drawer-section\"><h3>Service Timeline</h3><div class=\"drawer-row\"><span>Last visit</span><strong id=\"drawerLast\"></strong></div><div class=\"drawer-row\"><span>Next scheduled service</span><strong id=\"drawerNext\"></strong></div></div>","notes":"<div id=\"siteRecentNotesSection\" class=\"drawer-section\"><h3>Recent Service Notes</h3><div class=\"recent-note-columns\"><div class=\"recent-note-column\"><h4>Entered Notes</h4><div id=\"drawerEnteredNotes\" class=\"scroll-list\"></div></div><div class=\"recent-note-column\"><h4>System Activity</h4><div id=\"drawerSystemNotes\" class=\"scroll-list\"></div></div></div></div>"};

const currentUser={role:"viewer"};

function vaultText(value){return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}

function systemTypeName(type){return type==='Kitchen Suppression'?'KFSS':type;}

function systemLastService(system){return system?.last_appointment_at?`${new Date(system.last_appointment_at).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})} · ${String(system.last_appointment_status||'scheduled').replaceAll('_',' ')}`:'No scheduled appointment history';}

function protectedAssetSummary(systems){if(!systems.length)return 'Systems not entered';const counts=systems.reduce((totals,system)=>{const type=systemTypeName(system.system_type||'Other');totals[type]=(totals[type]||0)+1;return totals;},{});return Object.entries(counts).map(([type,count])=>`${count} ${type}`).join(' · ');}

function restrictionSummary(system){const labels={escort:'Escort required',keys_code:'Keys / code needed',other:system.site_restrictions_other||'Other restriction',none:'None known'};return (Array.isArray(system.site_restrictions)?system.site_restrictions:[]).map(value=>labels[value]||value).join(', ')||'None known';}

function systemCardSummary(system){if(system.system_type==='Kitchen Suppression'){const note=!system.notes?'Notes — None':system.notes_critical?'<span class="critical-system-note">Notes — Critical / Review Required</span>':'Notes — General Info';return `KFSS — ${vaultText(system.manufacturer||'MFG not entered')} — ${note}`;}if(system.system_type==='Fire Extinguishers')return `Fire Extinguishers — ${Number(system.fe_count||0)} FE — ${Number(system.floor_count||1)} ${Number(system.floor_count||1)===1?'floor':'floors'} — ${vaultText(restrictionSummary(system))}`;if(system.system_type==='Fire Alarm')return `Fire Alarm — ${vaultText(system.label||'Label not entered')} — ${vaultText(system.control_panel||'Control panel not entered')}`;return [systemTypeName(system.system_type),system.label,system.manufacturer||'MFG not entered',system.system_size||'Size not entered'].map(vaultText).join(' — ');}

function contactMarkup(contact,owner){const editable=['admin','office'].includes(currentUser?.role);return `<article class="contact-card"><div><strong>${vaultText(contact.name)}</strong>${contact.primary_contact?'<span class="primary-mark">Primary</span>':''}<div class="record-sub">${vaultText(contact.title||'Contact')}</div></div><span>${vaultText(contact.phone||'No phone')}</span><span>${vaultText(contact.email||'No email')}</span>${editable?`<button type="button" class="shop-button edit-contact" data-owner="${vaultText(owner)}" data-contact="${vaultText(contact.id)}">Edit</button>`:'<span></span>'}</article>`;}

export {vaultText,systemLastService,protectedAssetSummary,systemCardSummary,contactMarkup};

  const layouts = {
    auto: 'Automatic placement',
    single: 'Single large photograph', pair: 'Side by side', stack: 'Stacked',
    detail: 'Primary with details', four: 'Four-image comparison',
    beforeAfter: 'Before and after', existingProposed: 'Existing and proposed', diagram: 'Photograph and diagram'
  };
  const toolNames = {
    select:'Select / move', pan:'Pan', crop:'Crop image', arrow:'Arrow', dimension:'Dimension line',
    coverage:'Coverage boundary', text:'Text box', callout:'Numbered callout', line:'Straight line',
    doubleArrow:'Double-headed arrow', leader:'Leader line', dashed:'Dashed line', rectangle:'Rectangle',
    circle:'Circle', ellipse:'Ellipse', freehand:'Freehand', polygon:'Polygon outline',
    highlight:'Highlight', shade:'Shaded area', reference:'Reference marker', beforeAfter:'Before / after marker'
  };
  const provenance = {
    reported:'Reported field measurement', verified:'Verified field measurement', specified:'Manufacturer-specified dimension',
    discrepancy:'Calculated discrepancy', estimated:'Estimated dimension', illustrative:'Illustrative reference'
  };
  const polygonTools = ['polygon','coverage','shade'];
  const textTools = ['text','callout','reference','beforeAfter','leader'];
  const labelAtPoint = ['text','callout','reference','beforeAfter'];
  const primaryTools={select:'Select',arrow:'Arrow',highlight:'Highlight',text:'Text',dimension:'Dimension',rectangle:'Rectangle',circle:'Circle',freehand:'Freehand'};
  const shortcuts={v:'select',a:'arrow',h:'highlight',t:'text',d:'dimension',r:'rectangle',c:'circle',f:'freehand'};
  const units = ['in','ft','mm','cm','m'];
  const printCSS = `.dv-figures{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;align-items:start;min-width:0}
    .dv-figures.dv-auto,.dv-figures.dv-pair,.dv-figures.dv-four,.dv-figures.dv-detail,.dv-figures.dv-beforeAfter,.dv-figures.dv-existingProposed,.dv-figures.dv-diagram{grid-template-columns:repeat(2,minmax(0,1fr))}
    .dv-auto>.dv-full,.dv-detail>.dv-figure:first-child{grid-column:1/-1}
    .dv-figure{margin:0;min-width:0;break-inside:avoid;page-break-inside:avoid}
    .dv-figure svg{display:block;width:100%;height:auto;max-height:4.3in;overflow:hidden}
    .dv-figure figcaption{font:inherit;font-size:.85em;line-height:1.4;margin-top:.35em;overflow-wrap:anywhere;color:inherit}
    .dv-figure figcaption strong{font-weight:700}.dv-legend{margin:.3em 0;padding-left:1.3em;font-size:.85em;line-height:1.4}
    .dv-legend li{margin:.15em 0;overflow-wrap:anywhere}.dv-figure small{display:block;font-size:.8em;line-height:1.35;margin-top:.25em}`;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const num = (value, fallback, min, max) => Number.isFinite(Number(value)) ? Math.min(max, Math.max(min, Number(value))) : fallback;
  const color = (value, fallback) => /^#[a-f\d]{6}$/i.test(value) ? value : fallback;
const validSource = src => typeof src === "string" && /^data:image\/(?:png|jpeg|webp);base64,[a-z\d+/=]+$/i.test(src);
  const xy = p => ({x:num(p?.x,0,-100000,100000),y:num(p?.y,0,-100000,100000)});
  const copy = value => JSON.parse(JSON.stringify(value));
  const label = (map, key, fallback) => Object.hasOwn(map, key) ? map[key] : fallback;
  function geometry(photo) {
    const width = 1000, height = width * num(photo.height,1,1,100000) / num(photo.width,1,1,100000);
    const c = photo.crop || {}, x = num(c.x,0,0,width-1), y = num(c.y,0,0,Math.max(0,height-1));
    const w = num(c.width,width-x,1,width-x), h = num(c.height,height-y,1,height-y);
    const turn = [90,180,270].includes(photo.rotation) ? photo.rotation : 0;
    const transforms = {0:'',90:`translate(${h} 0) rotate(90)`,180:`translate(${w} ${h}) rotate(180)`,270:`translate(0 ${w}) rotate(270)`};
    return {width,height,x,y,w,h,turn,viewW:turn%180?h:w,viewH:turn%180?w:h,transform:`${transforms[turn]} translate(${-x} ${-y})`};
  }
  function bounds(points) {
    const xs=points.map(p=>p.x), ys=points.map(p=>p.y);
    return {x:Math.min(...xs),y:Math.min(...ys),right:Math.max(...xs),bottom:Math.max(...ys)};
  }
  function measurement(a) {
    const v=String(a.value??'').trim(), unit=units.includes(a.unit)?a.unit:'';
    return v ? (v+' '+unit).trim() : 'Value pending';
  }
  function arrowHead(tip,tail,size,ink) {
    const angle=Math.atan2(tip.y-tail.y,tip.x-tail.x);
    const point=offset=>`${tip.x-size*Math.cos(angle+offset)},${tip.y-size*Math.sin(angle+offset)}`;
    return `<polygon points="${tip.x},${tip.y} ${point(.47)} ${point(-.47)}" stroke="none" fill="${ink}"/>`;
  }
  function badgeGeometry(text,at,a,g) {
    const size=num(a.fontSize,28,12,80), available=Math.max(14,g.w-8);
    const chars=Math.min(72,Math.max(1,Math.floor((available-14)/(size*.64))));
    const line=Array.from(String(text)).slice(0,chars).join(''), shown=line.length<String(text).length?line.slice(0,-1)+'…':line;
    const w=Math.min(available,Math.max(size,Array.from(shown).length*size*.64+14)), h=size*1.38;
    const x=num(at.x,g.x,g.x,Math.max(g.x,g.x+g.w-w)), y=num(at.y,g.y,g.y,Math.max(g.y,g.y+g.h-h));
    return {size,shown,w,h,x,y};
  }
  function badge(text,at,a,g) {
    const {size,shown,w,h,x,y}=badgeGeometry(text,at,a,g);
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${color(a.background,'#17252e')}" fill-opacity="${num(a.backgroundOpacity,.9,0,1)}" stroke="none"/>
      <text x="${x+7}" y="${y+h*.72}" fill="${color(a.textColor,'#ffffff')}" stroke="none" font-family="Arial,sans-serif" font-size="${size}" font-weight="600">${esc(shown)}</text>`;
  }
  function annotationSVG(a,g,calloutNo) {
    if(!a || a.visible===false || !Object.hasOwn(toolNames,a.type) || !Array.isArray(a.points) || !a.points.length) return '';
    const points=a.points.slice(0,2000).map(xy), start=points[0], end=points.at(-1), b=bounds(points);
    const w=b.right-b.x,h=b.bottom-b.y, ink=color(a.color,'#ef493b'), weight=num(a.thickness,5,1,30);
    const opacity=num(a.opacity,1,.05,1), arrowSize=num(a.arrowSize,22,6,90);
    const dashed=a.lineStyle==='dashed'||a.type==='dashed'||a.type==='coverage';
    const common=`stroke="${ink}" stroke-width="${weight}" stroke-linejoin="round" stroke-linecap="round" fill="none"${dashed?' stroke-dasharray="'+(weight*3)+' '+(weight*2)+'"':''}`;
    const pointsAttr=points.map(p=>p.x+','+p.y).join(' '), line=`<polyline points="${pointsAttr}" ${common}/>`;
    let content='';
    switch(a.type) {
      case 'rectangle': case 'highlight':
        content=`<rect x="${b.x}" y="${b.y}" width="${w}" height="${h}" ${common} ${a.type==='highlight'?'style="fill:'+ink+';fill-opacity:.28"':''}/>`; break;
      case 'ellipse': case 'circle': {
        const side=Math.min(w,h);
        content=`<ellipse cx="${a.type==='circle'?start.x+Math.sign(end.x-start.x)*side/2:b.x+w/2}" cy="${a.type==='circle'?start.y+Math.sign(end.y-start.y)*side/2:b.y+h/2}" rx="${a.type==='circle'?side/2:w/2}" ry="${a.type==='circle'?side/2:h/2}" ${common}/>`; break;
      }
      case 'coverage': case 'polygon': case 'shade':
        content=`<polygon points="${pointsAttr}" ${common} ${a.type==='polygon'?'':'style="fill:'+ink+';fill-opacity:.25"'}/>`; break;
      case 'line': case 'dashed': case 'freehand': content=line; break;
      case 'arrow': case 'doubleArrow': case 'dimension': case 'leader':
        content=line+arrowHead(end,points.at(-2)||start,arrowSize,ink);
        if(['doubleArrow','dimension'].includes(a.type)) content+=arrowHead(start,points[1]||end,arrowSize,ink);
        if(a.type==='dimension') content+=badge(measurement(a),{x:(start.x+end.x)/2,y:(start.y+end.y)/2},a,g);
        if(a.type==='leader' && a.text) content+=badge(a.text,start,a,g);
        break;
      case 'callout': content=badge(String(calloutNo),start,a,g); break;
      case 'text': case 'reference': case 'beforeAfter': content=badge(a.text||toolNames[a.type],start,a,g); break;
      default: return '';
    }
    return `<g data-annotation="${esc(a.id)}" opacity="${opacity}">${content}</g>`;
  }
  function layers(photo,g) {
    let callout=0;
    return (Array.isArray(photo.annotations)?photo.annotations:[]).map(a=>annotationSVG(a,g,a?.type==='callout'&&a.visible!==false?++callout:0)).join('');
  }
  function figureSVG(photo, options={}) {
    const g=geometry(photo), src=options.src??photo.src;
    const image=validSource(src) ? `<image x="0" y="0" width="${g.width}" height="${g.height}" href="${esc(src)}" preserveAspectRatio="none"/>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.viewW} ${g.viewH}" role="img" aria-label="${esc(photo.caption||photo.name||'Evidence photograph')}"><g data-photo-plane="" transform="${g.transform}">${image}<g data-ink="">${layers(photo,g)}</g><g data-handles=""></g></g></svg>`;
  }
  function legend(photo) {
    let callout=0, coverage=false;
    const items=[];
    for(const a of photo.annotations||[]) {
      if(!a||a.visible===false) continue;
      if(a.type==='callout') items.push('Callout '+(++callout)+(a.text?' — '+a.text:''));
      if(a.type==='dimension') items.push(label(provenance,a.provenance,provenance.reported)+' · '+measurement(a)+(a.text?' — '+a.text:''));
      if(['text','leader','reference','beforeAfter'].includes(a.type)&&a.text) items.push(String(a.text));
      if(a.type==='coverage') coverage=true;
    }
    return (items.length?'<ul class="dv-legend">'+items.map(i=>'<li>'+esc(i)+'</li>').join('')+'</ul>':'')+
      (coverage?'<small>Conceptual coverage boundary drawn by the author. Manufacturer-tested discharge characteristics require a qualified source.</small>':'');
  }
  function renderBlock(block,startNumber=1,options={}) {
    const layout=Object.hasOwn(layouts,block.layout)?block.layout:'single';
    const labels={beforeAfter:['Before','After'],existingProposed:['Existing condition','Proposed correction'],diagram:['Photograph','Reference diagram']};
    const photos=block.photos||[],paired=new Set();
    if(layout==='auto'){
      const portrait=photos.map(p=>{const g=geometry(p);return g.viewH>g.viewW;});
      for(let i=0;i+1<photos.length;i++){
        if(portrait[i]&&portrait[i+1]){paired.add(i);paired.add(++i);}
      }
    }
    return `<div class="dv-figures dv-${layout}">`+photos.map((photo,i)=>{
      const kind=labels[layout]?.[i],src=options.resolveSrc?.(photo)??photo.src;
      const span=layout==='auto'&&!paired.has(i)?' dv-full':'';
      return `<figure class="dv-figure${span}">${figureSVG(photo,{src})}<figcaption><strong>Figure ${Number(startNumber)+i}${kind?' · '+kind:''}</strong> · ${esc(photo.caption||photo.name||'Photograph')}</figcaption>${legend(photo)}</figure>`;
    }).join('')+'</div>';
  }

export {renderBlock,figureSVG,printCSS};

const randomUUID=()=>crypto.randomUUID();

function reportFinding(id,findingId,obs,style){
  const blocks=[],push=(type,key,fields)=>blocks.push({id:randomUUID(),type,inspectionBlock:key,...fields});
  if(obs.description)push('observation','observation',{text:obs.description});
  for(const [i,component] of (obs.components||[]).entries()){
    const nozzleText=component.nozzles.map((n,j)=>[n.type&&'Type '+n.type,n.height&&'Recorded height '+n.height,n.aim&&'Aim '+n.aim,n.position&&'Position '+n.position].filter(Boolean).join(', ')).filter(Boolean);
    if(nozzleText.length)push('custom','component-'+(component.assetId||i),{title:component.label||component.type||'Inspection component',text:nozzleText.join('\n')});
  }
  for(const [i,m] of obs.measurements.entries())push('measurement','measurement-'+i,m);
  if(obs.photos.length)push('photo','photos',{layout:'auto',photos:obs.photos});
  const narrative=[obs.title,obs.description,obs.correctiveAction].join(' ');
  const separateMethods=/\bhood\b/i.test(narrative)&&/\b(?:overhang|end[ -]?panel)\b/i.test(narrative)&&/\b(?:nozzle|suppression|coverage)\b/i.test(narrative);
  if(obs.correctiveAction)push(separateMethods?'custom':'alternative','recommended',{title:'Inspection corrective recommendation',text:obs.correctiveAction});
  if(separateMethods){
    push('explanation','technical-review',{title:'Proposed explanation for review',text:'Evaluate the hood edge and the suppression coverage boundary separately. Confirm the installed configuration and field measurements against the applicable manuals and approved design.'});
    push('alternative','reposition',{title:'Equipment repositioning and verification',text:'Evaluate repositioning the cooking equipment. Confirm the resulting hood overhang and the protection of each appliance.',owner:'Confirm the party responsible for moving the equipment.',testing:'Verify the final equipment positions and suppression coverage.'});
    push('alternative','panel',{title:'Factory end panel and suppression review',text:'Confirm the hood manufacturer permits the panel on this model and verify mounting clearance. Have the suppression contractor evaluate the resulting hazard boundary and any required system changes.',dependencies:'Factory panel compatibility, installed system design, field dimensions and any required permit.',owner:'Confirm hood supplier, mechanical contractor and suppression contractor responsibilities.'});
  }
  if(obs.serviceDisposition)push('disposition','disposition',{text:obs.serviceDisposition});
  return {id:findingId,lifecycleId:id,title:obs.title||obs.description.split('\n')[0].slice(0,150)||'Inspection finding',category:obs.classification,
    layout:style,location:obs.location,equipment:obs.equipment,person:obs.technician,observedDate:obs.inspectionDate,
    equipmentIdentity:{manufacturer:obs.manufacturer,model:obs.model,manualRevision:obs.manualRevision},equipmentOrigin:'inspection',blocks};
}

export {reportFinding};

// Browser record keys are local fixture references. No database lookup accepts them.

const stableId=key=>String(key);

function initialQuote(row,companyInfo){
  const observed=row.observed||{},doc=row.document_body||{},finding=doc.deficiencies?.find(f=>f.id===(row.document_finding_key||row.finding_id));
  const blocks=finding?.blocks||[],outcome=blocks.filter(b=>b.type==='outcome').map(b=>b.text).filter(Boolean).join('\n'),methods=blocks.filter(b=>b.type==='alternative'&&b.text?.trim());
  const options=(methods.length?methods:[{text:outcome||observed.correctiveAction||'',title:'Corrective work'}]).map((m,i)=>({
    id:stableId(row.id+':'+(m.id||'scope')+':'+i),label:m.title||'Alternative '+(i+1),scope:m.text||'',exclusions:m.exclusions||'',responsibilities:m.responsibilities||m.owner||'',dependencies:m.dependencies||'',testing:m.testing||'',tools:m.tools||'',instructions:m.instructions||'',lines:[]
  }));
  // Inspection parts and labor describe an individual proposed method only when the method is unambiguous.
  if(options.length===1){
    const target=options[0];
    (Array.isArray(observed.parts)?observed.parts:[]).slice(0,50).forEach((p,i)=>{
      target.lines.push({id:stableId(row.id+':part:'+i),kind:'material',label:p.description||p.partNumber||'Reported material',quantity:p.quantity??null,unit:p.unit||'',unitPrice:null,priceBasis:'',compatibility:'',manufacturer:p.manufacturer||'',partNumber:p.partNumber||''});
    });
    if(Number(observed.laborMinutes)>0)target.lines.push({id:stableId(row.id+':labor'),kind:'labor',label:'Estimated technician labor',quantity:Math.round(Number(observed.laborMinutes)/60*100)/100,unit:'hour',unitPrice:null,priceBasis:''});
  }
  return {options,terms:'',validUntil:'',taxRate:String(companyInfo.tax_rate??0),currency:companyInfo.currency||'USD',outcome};
}

export {initialQuote};

  const REVIEWER_VIEW_DIRECTIONS=Object.freeze({
    FRONT_RIGHT:"FRONT_RIGHT",
    FRONT_LEFT:"FRONT_LEFT",
    REAR_RIGHT:"REAR_RIGHT",
    REAR_LEFT:"REAR_LEFT",
    CYLINDER_TO_TERMINALS:"CYLINDER_TO_TERMINALS"
  });
  const COS_30=Math.cos(Math.PI/6);

  function finiteNumberOrNull(value){
    if(value===null||value===undefined||value==="")return null;
    const number=Number(value);
    return Number.isFinite(number)?number:null;
  }

function normalizedText(value){return String(value??"").trim();}

function normalizedUpper(value){return normalizedText(value).toUpperCase();}

  function projectPoint30(point,options={}){
    const mirror=Number(options.mirror)===-1?-1:1,x=finiteNumberOrNull(point?.x)??0,y=finiteNumberOrNull(point?.y)??0,z=finiteNumberOrNull(point?.z)??0,requested=normalizedUpper(options.viewDirection).replace(/[ -]+/g,"_"),resolved=normalizedUpper(options.resolvedViewDirection).replace(/[ -]+/g,"_")||requested;
    if(!Object.values(REVIEWER_VIEW_DIRECTIONS).includes(requested))return {x:mirror*(x-y)*COS_30,y:(x+y)*.5-z};
    const viewDirection=resolved===REVIEWER_VIEW_DIRECTIONS.CYLINDER_TO_TERMINALS||!Object.values(REVIEWER_VIEW_DIRECTIONS).includes(resolved)?REVIEWER_VIEW_DIRECTIONS.FRONT_RIGHT:resolved;
    if(viewDirection===REVIEWER_VIEW_DIRECTIONS.FRONT_LEFT)return {x:(x-y)*COS_30,y:(-x-y)*.5-z};
    if(viewDirection===REVIEWER_VIEW_DIRECTIONS.REAR_RIGHT)return {x:(-x+y)*COS_30,y:(x+y)*.5-z};
    if(viewDirection===REVIEWER_VIEW_DIRECTIONS.REAR_LEFT)return {x:(-x-y)*COS_30,y:(-x+y)*.5-z};
    return {x:(x+y)*COS_30,y:(x-y)*.5-z};
  }

  function projectPointUnfolded(point,options={}){
    const x=finiteNumberOrNull(point?.x)??0,y=finiteNumberOrNull(point?.y)??0,z=finiteNumberOrNull(point?.z)??0,rootZ=finiteNumberOrNull(options.rootZ)??0;
    return {x,y:-y-(z-rootZ)};
  }

export {projectPoint30,projectPointUnfolded};

'use strict';

// Decimal inputs stay decimal strings; all calculations use integer minor units.
// Line extensions, discounts and the aggregate taxable amount round half up.
const MAX_CENTS = 999999999999n;
const fail = message => Object.assign(new Error(message), { status: 422 });
function scaled(value, places, label, max = MAX_CENTS) {
  if (!['string', 'number'].includes(typeof value)) throw fail(`${label} must be a decimal value.`);
  const text = String(value).trim();
  const match = new RegExp(`^(0|[1-9]\\d*)(?:\\.(\\d{1,${places}}))?$`).exec(text);
  if (!match) throw fail(`${label} must be nonnegative with no more than ${places} decimal places.`);
  const result = BigInt(match[1]) * (10n ** BigInt(places)) + BigInt((match[2] || '').padEnd(places, '0'));
  if (result > max) throw fail(`${label} is too large.`);
  return result;
}
function decimal(value, places = 2) {
  const number = BigInt(value), sign = number < 0n ? '-' : '', absolute = number < 0n ? -number : number;
  const scale = 10n ** BigInt(places);
  return `${sign}${absolute / scale}.${String(absolute % scale).padStart(places, '0')}`;
}
const round = (numerator, denominator) => (numerator + denominator / 2n) / denominator;
function money(value, label = 'Amount') { return scaled(value, 2, label); }
function calculateInvoice(rawItems, rawTaxRate = '0') {
  if (!Array.isArray(rawItems) || rawItems.length > 250) throw fail('Use no more than 250 invoice lines.');
  const taxRate = scaled(rawTaxRate, 3, 'Tax rate', 100000n);
  let subtotal = 0n, taxableTotal = 0n;
  const lineItems = rawItems.map((raw, index) => {
    const description = typeof raw?.description === 'string' ? raw.description.trim() : '';
    if (!description || description.length > 2000) throw fail(`Line ${index + 1} needs a description of 2,000 characters or fewer.`);
    const quantity = scaled(raw.quantity ?? '1', 2, 'Quantity', 9999999999n);
    if (!quantity) throw fail('Quantity must be greater than zero.');
    const unitPrice = money(raw.unitPrice ?? raw.unit_price ?? '0', 'Unit price');
    const discountType = raw.discountType ?? raw.discount_type ?? 'percent';
    if (!['percent', 'amount'].includes(discountType)) throw fail('Choose a percent or amount discount.');
    const discount = scaled(raw.discountValue ?? raw.discount_value ?? '0', 2, 'Discount', discountType === 'percent' ? 10000n : MAX_CENTS);
    const gross = round(quantity * unitPrice, 100n);
    const discountCents = discountType === 'percent' ? round(gross * discount, 10000n) : discount;
    if (gross > MAX_CENTS || discountCents > gross) throw fail('Line amounts must be within range and discounts cannot exceed the line amount.');
    const total = gross - discountCents;
    const taxable = raw.taxable === true;
    subtotal += total;
    if (taxable) taxableTotal += total;
    return { description, itemType: (raw.itemType ?? raw.item_type) === 'product' ? 'product' : 'service', quantity: decimal(quantity), unitPrice: decimal(unitPrice), discountType, discountValue: decimal(discount), taxable, line_total_cents: String(total) };
  });
  const tax = round(taxableTotal * taxRate, 100000n), total = subtotal + tax;
  if (total > MAX_CENTS) throw fail('Invoice total is too large.');
  return { lineItems, tax_rate: decimal(taxRate, 3), subtotal_cents: String(subtotal), tax_cents: String(tax), total_cents: String(total) };
}
function balance(invoice, entries) {
  const paid = entries.reduce((sum, entry) => sum + BigInt(entry.effect_cents), 0n);
  const total = BigInt(invoice.total_cents), outstanding = invoice.status === 'void' ? 0n : total - paid;
  const activeRefund = entries.some(entry => entry.kind === 'refund' && !entries.some(reversal => reversal.reverses_entry_id === entry.id));
  return { paid_cents: String(paid), balance_cents: String(outstanding), payment_state: total === 0n ? 'not_required' : paid === total ? 'paid' : paid > 0n ? 'partial' : activeRefund ? 'refunded' : 'unpaid' };
}

export {calculateInvoice};
