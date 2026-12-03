import {deriveChecklist,schedule} from './native-builder.js';

export const stamp='ENGINECORE DEMONSTRATION — NOT A VALID INSPECTION OR SERVICE DOCUMENT';
export const project={
  siteId:'cafe',manufacturer:'ANSUL',project:{siteName:'EngineCore Café',address:'42 Ember Lane, Hearthfield, IL',systemLine:'ANSUL R-102'},
  package:{designMode:'Existing system · field review',manualRevision:''},controls:{},
  hoods:[{label:'H-1',hoodInches:'Unmeasured',zoneInches:'Unverified',notes:'Existing hood. Protected dimensions and nozzle schedule require source verification.'}],
  equipment:[{label:'G-1 / H-1',type:'Griddle',fuel:'Unrecorded'},{label:'F-1 / H-1',type:'Fryer',fuel:'Unrecorded'}].map(e=>({
    ...e,manufacturer:'Unrecorded',model:'',width:'—',depth:'—',height:'—',hazardWidth:'—',hazardDepth:'—',nozzleType:'Review required',nozzleHeight:'',nozzleAim:''
  }))
};
const sourceNotes={
  'project-source-drawings':'E-01 documents the earlier appliance order. Obtain the approved suppression drawings and verify revisions.',
  'building-plan':'A scaled kitchen background and verified field dimensions are outstanding.',
  'manufacturer-manual':'Confirm the controlling R-102 manual revision and applicable figures with the authorized reviewer.',
  'parts-material-list':'Determine the necessary parts after the scope and design review.',
  'manual-actuation':'Confirm the installed device identity and supporting product data.'
};
export const checklist=deriveChecklist(project,{siteId:'cafe'}).requirements.map(row=>({
  id:row.id,label:row.label,note:sourceNotes[row.id]||'Review the applicable project evidence.'
}));
export const sheetInfo=[
  {code:'S-01',title:'System & equipment schedules',asset:'schedule.webp'},
  {code:'S-02',title:'Drawing & evidence review',asset:'evidence.webp'}
];
export function equipmentMarkup(type='appliance-schedule') {return schedule(project,type);}
export function sketch() {
  return '<div class="sb-sketch" role="img" aria-label="Fictional recorded lineup, Hood H-1 above griddle G-1 and fryer F-1. Not to scale."><div class="sb-hood">H-1 · Commercial exhaust hood</div><div class="sb-lineup"><div><b>G-1</b><span>Griddle</span></div><div><b>F-1</b><span>Fryer</span></div></div></div>';
}
export function printPage(number) {
  const info=sheetInfo[number];
  const header='<header class="sb-sheet-head"><div><small>EngineCore · Submittal Builder</small><h1>'+info.title+'</h1></div><div><strong>EngineCore Café</strong><span>42 Ember Lane, Hearthfield, IL</span></div></header>';
  const section=(name,content)=>'<section class="sb-block"><h2>'+name+'</h2>'+content+'</section>';
  const first=section('Project scope','<p>Coordinate the recorded cook line and the open equipment-position finding for Ember Table Hospitality. This fictional example uses two appliances beneath one existing hood.</p>')+
    section('System data',equipmentMarkup('system-data'))+section('Hood schedule',equipmentMarkup('hood-schedule'))+section('Appliance schedule',equipmentMarkup())+
    '<p class="sb-note">A dash indicates a field measurement or design value still to be verified. The existing R-102 identity alone does not establish appliance coverage.</p>';
  const second='<div class="sb-columns">'+section('Equipment sketch E-01 · Revision A',sketch()+'<p>Earlier site record, diagrammatic and unscaled. The site manager recorded that F-1 moved during cleaning. Compare its present position with the approved system design.</p>')+
    section('Supporting-document checklist','<dl>'+checklist.map(row=>'<dt>'+row.label+'</dt><dd>'+row.note+'</dd>').join('')+'</dl>')+'</div>';
  return '<article class="sb-print-sheet"><div class="sb-stamp">'+stamp+'</div>'+header+(number===0?first:second)+
    '<footer><b>Fictional coordination study · No permit or installation authority</b><span>Example A · '+info.code+' · '+(number+1)+' / 2</span></footer></article>';
}
