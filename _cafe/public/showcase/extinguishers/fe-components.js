// Generated from FEInspection 1347c8f35cbd17f62dcf6485cbe04559b2933dba. See refresh-extinguisher-components.cjs.
const WORLD=10000,MIN_SPAN=1e-6;
  const FE_SYMBOL=Object.freeze({
    body:'M9 11h10v19a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2zM11 7h5v5h-5zM2 27h4v5H2z',
    hose:'M12 7V4l8-2M16 5l7 2M10 9C3 8 4 21 3 28'
  });

  const finite=value=>typeof value==='number'&&Number.isFinite(value);
  function coordinate(value){if(!finite(value)||Math.abs(value)>WORLD)throw new Error('The layout exceeds the supported drawing area. Use another floor or wing.');return value;}
  function point(value){return{x:coordinate(value.x),y:coordinate(value.y)};}

  function getViewBox(sketch){
    const view=sketch?.viewBox||{minX:0,minY:0,maxX:1,maxY:1};
    for(const key of ['minX','minY','maxX','maxY'])coordinate(view[key]);
    if(view.maxX-view.minX<MIN_SPAN||view.maxY-view.minY<MIN_SPAN)throw new Error('The drawing view must have a positive width and height.');
    return {...view};
  }

  function worldToView(value,sketch){const p=point(value),v=getViewBox(sketch);return{x:(p.x-v.minX)/(v.maxX-v.minX),y:(p.y-v.minY)/(v.maxY-v.minY)};}

  const label=r=>'FE '+r.number,lightLabel=r=>r.light_number==null?'L# pending sync':'L'+r.light_number;
  function build(data){const fe=data.records||[],lights=(data.lighting?.lights||[]).filter(r=>!r.archived),photos=data.lighting?.photos||{},issues=[],parts=[],duplicates=(rows,key)=>{const found=new Set(),dupes=new Set();for(const row of rows){const v=row[key];if(v==null)continue;if(found.has(v))dupes.add(v);found.add(v);}return dupes;};
    for(const row of fe){if(row.needsInspection)issues.push({kind:'fe',id:row.id,label:label(row),message:'Not inspected for this inspection.'});const follow=row.remainingWork||((row.deficiencyOn&&row.deficiencyOnState!=='corrected')?row.deficiencyDetails||row.deficiencyOn:'')||((row.deficiencyOff&&row.deficiencyOffState!=='corrected')?row.deficiencyDetails||row.deficiencyOff:'');if(follow){issues.push({kind:'fe',id:row.id,label:label(row),message:'Recorded follow-up: '+follow+' · Confirm any parts and units needed.'});parts.push({kind:'fe',id:row.id,label:label(row),location:[row.floor,row.location].filter(v=>v&&v!=='-').join(' · '),item:'FE follow-up',quantity:null,partNumber:'',description:follow,supplier:'',photoIds:[],missing:['Part and units needed are not structured in the FE record; confirm with the technician.']});}}
    for(const row of lights){const review=row.repair_review;for(const request of row.repair_requests||[]){const matched=(photos[row.id]||[]).filter(p=>!p.archived&&p.kind===request.kind),item=review?.items?.find(i=>i.kind===request.kind),missing=[];if(!Number.isInteger(request.quantity)||request.quantity<1)missing.push('Units needed');if(!request.partNumber&&!request.partDescription)missing.push('Part number or description');if(!matched.length&&!item?.photoIds?.length)missing.push('Matching '+request.kind+' photo');const entry={kind:'light',id:row.id,label:lightLabel(row),location:[row.floor,row.location].filter(Boolean).join(' · '),item:request.kind,quantity:request.quantity??null,partNumber:request.partNumber||'',description:request.partDescription||'',supplier:request.supplier||'',photoIds:[...new Set([...(item?.photoIds||[]),...matched.map(p=>p.id)])],missing};parts.push(entry);if(missing.length)issues.push({kind:'light',id:row.id,label:lightLabel(row),message:'Repair handoff needs: '+missing.join(', ')+'.'});}}
    for(const id of duplicates(fe,'id'))issues.push({message:'Duplicate FE record identity '+id+'. Review synchronization before leaving.'});for(const id of duplicates(lights,'id'))issues.push({message:'Duplicate lighting record identity '+id+'. Review synchronization before leaving.'});
    for(const n of duplicates(fe,'number'))issues.push({message:'Duplicate FE number '+n+'. Review the original records.'});for(const n of duplicates(lights,'light_number'))issues.push({message:'Duplicate lighting number L'+n+'. Review the original records.'});
    const maps=data.maps||{},fePins=new Set((maps.mapLocations||[]).filter(p=>p.map_id).map(p=>p.extinguisher_id)),lightPins=new Set((data.lighting?.lightLocations||[]).filter(p=>p.map_id).map(p=>p.light_id)),unmapped=data.maps?fe.filter(r=>!fePins.has(r.id)).length+lights.filter(r=>!lightPins.has(r.id)).length:null;
    return{issues,parts,unmapped,optionalUntested:lights.filter(r=>!r.test_recorded_at&&!r._testPending).length,conflicts:(data.conflicts||[]).length,recordCount:fe.length+lights.length};}

export {build as checkBeforeLeaving};
export const equipmentTypes = ["ABC 5#","WET CHEM 6L","ABC 10#","CO2 5#"];
export const inventoryFields = "<label>Row / FE #<input name=\"number\" type=\"number\" min=\"1\" required /></label><label>Type<select name=\"type\" id=\"typeSelect\" required></select></label>";
export const conditionFields = "<label>Observed condition<textarea name=\"conditionFound\" rows=\"2\"></textarea></label><label class=\"span-two\">Remaining Work<textarea name=\"remainingWork\" rows=\"2\"></textarea></label>";
export function mapPin(pin,record,sketch,selectedPin) {
  const map=()=>({sketch}), geometry={FE_SYMBOL,worldToView};
  const svgElement=(name,attributes)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [key,value] of Object.entries(attributes))el.setAttribute(key,value);return el;};
      const button=document.createElement('button'),position=geometry.worldToView({x:Number(pin.x),y:Number(pin.y)},map().sketch);button.type='button';button.className='map-pin'+(pin.extinguisher_id===selectedPin?' selected':'')+(pin.localPending?' pending':'');button.dataset.feId=record.id;button.style.left=(100*position.x)+'%';button.style.top=(100*position.y)+'%';const icon=svgElement('svg',{viewBox:'0 0 26 34','aria-hidden':'true'});
      icon.append(svgElement('path',{d:geometry.FE_SYMBOL.body,fill:'currentColor'}),svgElement('path',{d:geometry.FE_SYMBOL.hose,fill:'none',stroke:'currentColor','stroke-width':2}));
      const badge=document.createElement('span');badge.textContent=String(record.number);button.append(icon,badge);button.setAttribute('aria-label',`FE ${record.number} · ${record.type} · ${record.location||'Location'}${record.needsInspection?' · Not inspected':''}${pin.localPending?' · saved offline':''}`);button.title=button.getAttribute('aria-label');

  return button;
}