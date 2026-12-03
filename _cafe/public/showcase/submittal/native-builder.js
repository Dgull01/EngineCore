// WorkSpace main. permit-portal.js blob e6bcc8c66968b743f4893033bd1059e29de62bce;
// permit-package-requirements.js blob acfb86f97a2645b98e4b016164ed609f71127bd2.
const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));

// Presentation adapter: read-only cells have no editable bindings or external write paths.
const isReadOnly=()=>true;
function flexCell(value,binding=""){return '<td class="flex-cell" '+(binding&&!isReadOnly()?'contenteditable="plaintext-only" data-flex-binding="'+escapeHtml(binding)+'"':'')+'>'+escapeHtml(value??"")+'</td>';}
function flexInline(value,binding){return '<span class="flex-cell" '+(!isReadOnly()?'contenteditable="plaintext-only" data-flex-binding="'+escapeHtml(binding)+'"':'')+'>'+escapeHtml(value??'')+'</span>';}
function flexTable(headers,rows){return '<table class="flex-overlay-table"><thead><tr>'+headers.map(x=>'<th>'+escapeHtml(x)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.join("")+'</tr>').join("")+'</tbody></table>';}

export function schedule(doc,type) { const p=doc.project,block={rowStart:0,rowCount:doc.equipment.length+doc.hoods.length};
  if(type==="system-data")return flexTable(["System","Hoods","Appliances","Design basis"],[[flexCell(p.systemLine),flexCell(doc.hoods.length),flexCell(doc.equipment.length),flexCell(doc.package.designMode)]]);
  if(type==="appliance-schedule")return flexTable(["ID / Hood","Manufacturer / Model","Energy","W × D × H (in.)","Hazard surface (in.)","Nozzle / Height / Aim","Equipment"],doc.equipment.map((e,i)=>{const binding='/equipment/'+i+'/';return [flexCell(e.label,binding+'label'),'<td>'+flexInline(e.manufacturer,binding+'manufacturer')+'<br>'+flexInline(e.model,binding+'model')+'</td>',flexCell(e.fuel||e.powerSource||'',binding+'fuel'),'<td>'+['width','depth','height'].map(key=>flexInline(e[key],binding+key)).join(' × ')+'</td>','<td>'+['hazardWidth','hazardDepth'].map(key=>flexInline(e[key],binding+key)).join(' × ')+'</td>','<td>'+flexInline(e.nozzleType,binding+'nozzleType')+'<br>'+flexInline(e.nozzleHeight,binding+'nozzleHeight')+'<br>'+flexInline(e.nozzleAim,binding+'nozzleAim')+'</td>',flexCell(e.type,binding+'type')];}).slice(block.rowStart,block.rowStart+block.rowCount));
  if(type==="hood-schedule")return flexTable(["Hood","Hood length / Zone length (in.)","Nozzle / Hazard basis"],doc.hoods.map((h,i)=>[flexCell(h.label,'/hoods/'+i+'/label'),flexCell([h.hoodInches,h.zoneInches].filter(x=>x!==undefined).join(' / ')),flexCell(h.notes||h.model||"Review hood and nozzle records in Design")]).slice(block.rowStart,block.rowStart+block.rowCount));
  return "";
}
  const VERSION="supporting-documents-v2";
  const list=value=>Array.isArray(value)?value:[];
  const obj=value=>value&&typeof value==="object"&&!Array.isArray(value)?value:{};
  const text=value=>typeof value==="string"||typeof value==="number"?String(value).trim():"";
  const token=value=>text(value).toLowerCase().replace(/[_\s]+/g,"-");
  const unique=values=>[...new Set(values)].sort();
  function stable(value){
    if(Array.isArray(value))return "["+value.map(stable).join(",")+"]";
    if(value&&typeof value==="object")return "{"+Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>JSON.stringify(k)+":"+stable(value[k])).join(",")+"}";
    return JSON.stringify(value===undefined?null:value);
  }
  // This exact canonical serialization binds review state; content integrity is
  // independently checked against trusted server-provided SHA-256 file records.
  const fingerprint=value=>VERSION+":"+stable(value);
  const aliases={project_source_drawings:"project-source-drawings",building_plan:"building-plan",kitchen_plan:"building-plan",manufacturer_oim:"manufacturer-manual",manufacturer_manual:"manufacturer-manual",parts_material_list:"parts-material-list",manual_actuation:"manual-actuation",mad:"manual-actuation",class_k:"class-k-extinguisher",gas_valve:"gas-valve-strainer",gas_valve_strainer:"gas-valve-strainer",nfpa_17a_2021:"nfpa-17a-2021",adopted_code:"adopted-code"};
  function normalizeRequirementId(value){const raw=text(value).toLowerCase();if(['source-drawing','source_drawing','source-drawings','source_drawings'].includes(raw))return 'project-source-drawings';return aliases[raw]||aliases[raw.replace(/-/g,"_")]||token(raw);}
  function isPermitApplicationRequirement(value){
    const compact=text(value).toLowerCase().replace(/[^a-z0-9]/g,"");
    return /transmittal/.test(compact)||/^(?:(?:completed|signed|building|fire|fireprotection|firesuppression|mechanical|ahj))?(?:permitapplications?|applications?for(?:a)?permit)(?:form|document|pdf)?$/.test(compact);
  }
  function normalizeMappings(value){return unique((Array.isArray(value)?value:[value]).map(item=>normalizeRequirementId(typeof item==="object"?item?.requirementId||item?.id:item)).filter(Boolean));}
  function applianceId(manufacturer,model){return "appliance:"+encodeURIComponent(text(manufacturer).toLowerCase())+":"+encodeURIComponent(text(model).toLowerCase());}

  function normalizeRequirement(value){
    const v=obj(value);return {id:normalizeRequirementId(v.id||v.requirementId),label:text(v.label||v.title||v.requirement),source:text(v.source)||"Saved package checklist",required:v.required!==false,conditional:v.conditional===true,expected:{manufacturer:text(v.expected?.manufacturer),model:text(v.expected?.model),revision:text(v.expected?.revision),edition:text(v.expected?.edition)},origin:"profile",order:1000};
  }
  export function deriveChecklist(documentData={},options={}){
    const doc=obj(documentData),pkg=obj(doc.package),profile=obj(options.profile||pkg.supportingChecklistProfile||doc.supportingChecklistProfile),requirements=new Map(),setupIssues=[];
    function add(id,label,order,expected={},conditional=false,origin="baseline"){
      const normalized=normalizeRequirementId(id);if(requirements.has(normalized))return;
      requirements.set(normalized,{id:normalized,label,source:origin==="baseline"?"Submittal supporting-document baseline":origin==="dynamic"?"Project equipment and system selection":"Saved package checklist",required:true,conditional,expected:{manufacturer:"",model:"",revision:"",edition:"",...expected},origin,order});
    }
    add("project-source-drawings","Project source drawing set",10);
    add("building-plan","Kitchen / construction plan",20);
    add("manufacturer-manual","Controlling manufacturer OIM",30,{manufacturer:text(doc.manufacturer),revision:text(pkg.manualRevision)});
    const components=list(doc.piping?.network?.components),bom=list(doc.piping?.bom||doc.parts);
    add("parts-material-list","Project parts / material list",40,{},!(components.length||bom.length),"dynamic");
    add("manual-actuation","Manual actuation device product data",60,{manufacturer:text(doc.controls?.manualActuationManufacturer),model:text(doc.controls?.manualActuationModel)});
    const saved=list(profile.requirements).concat(list(profile.additionalRequirements),list(pkg.additionalSupportingRequirements),list(doc.additionalSupportingRequirements));
    const requested=normalizeMappings(list(profile.requiredDocumentIds).concat(saved.filter(r=>r.required!==false).map(r=>r.id||r.requirementId)));
    if(profile.requireNfpa17a2021===true||requested.includes("nfpa-17a-2021"))add("nfpa-17a-2021","NFPA 17A-2021 applicable excerpts",90,{edition:"2021"},false,"profile");
    if(profile.requireAdoptedCode===true||requested.includes("adopted-code"))add("adopted-code","Adopted code / AHJ supporting evidence",100,{},false,"profile");
    for(const id of requested){if(!requirements.has(id))add(id,id.replace(/-/g," "),1000,{},false,"profile");}
    for(const item of saved){const r=normalizeRequirement(item);if(!r.id)continue;const prior=requirements.get(r.id);if(prior){if(prior.origin==="profile"&&!["nfpa-17a-2021","adopted-code"].includes(r.id))requirements.set(r.id,{...r,required:prior.required||r.required});continue;}requirements.set(r.id,r);}
    // Saved snapshots retain additional requirements if a later client omits their
    // editable profile rows. Baseline/dynamic rows are always freshly derived.
    for(const item of list(pkg.supportingChecklistSnapshot?.requirements)){const r=normalizeRequirement(item);if(r.id&&item.origin==="profile"&&!requirements.has(r.id))requirements.set(r.id,r);}
    // Applications belong to the separate permit workflow. Apply this final
    // boundary after every profile/addition/snapshot merge so historical aliases
    // cannot restore one, and excluded rows never affect the checklist fingerprint.
    const rows=[...requirements.values()].filter(r=>!isPermitApplicationRequirement(r.id)&&!isPermitApplicationRequirement(r.label)).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
    const result={engineVersion:VERSION,profileId:text(profile.id)||"submittal-core",profileVersion:text(profile.version)||"1",templateId:text(pkg.templateId||pkg.templateRevision||doc.templateId)||"legacy",siteId:text(options.siteId||doc.siteId||doc.project?.siteId),requirements:rows,setupIssues};
    result.fingerprint=fingerprint(result);return result;
  }
