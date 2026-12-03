import {reportFinding, initialQuote, calculateInvoice} from './vendor/workspace.js';

export const site = Object.freeze({
  name: 'EngineCore Café', customer: 'Ember Table Hospitality', address: '42 Ember Lane, Hearthfield, IL',
  building: 'One story, 2,400 ft² · Dining room and commercial kitchen',
  photo: new URL('./kitchen.webp', import.meta.url).href,
  systems: [
    {system_type:'Kitchen Suppression',label:'Hood H-1',manufacturer:'ANSUL',notes:'R-102 wet chemical system',status:'Active'},
    {system_type:'Fire Extinguishers',label:'Portable extinguisher inventory',fe_count:3,floor_count:1,status:'Active'},
    {system_type:'Emergency & Exit Lighting',label:'Three fixtures',manufacturer:'Mixed',system_size:'1 floor',status:'Active'}
  ],
  contacts: [
    {name:'Morgan Vale',title:'Site manager',email:'morgan@example.invalid',phone:'(312) 555-0146',primary_contact:true},
    {name:'Avery Linden',title:'Facilities coordinator',email:'avery@example.invalid',phone:'(312) 555-0118'}
  ]
});
export const watermark = 'ENGINECORE DEMONSTRATION — NOT A VALID INSPECTION OR SERVICE DOCUMENT';
export const priorFinding = {
  observedCondition:'Fryer F-1 appears offset from the position recorded on Café equipment sketch E-01.',
  component:'Fryer F-1',location:'Kitchen · Hood H-1',measurement:'4 in',classification:'Observation for review',
  correctiveAction:'Compare the present cooking line with the recorded layout and verify the applicable system design before specifying any changes.',
  photo:true,status:'Review required'
};
export const reference = 'Café equipment sketch E-01, rev. A, sheet 1 · Fictional site record';
const currency = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
export const dollars = cents => currency.format(Number(cents)/100);
export function records(state) {
  const current = Boolean(state.finding?.observedCondition);
  const finding = current ? state.finding : priorFinding;
  const observed = {
    title:'Cooking-line position review', description:finding.observedCondition, classification:finding.classification || 'Under review',
    manufacturer:'ANSUL',model:'R-102', location:finding.location || 'Kitchen · Hood H-1', equipment:finding.component || 'Fryer F-1',
    correctiveAction:finding.correctiveAction || 'Compare the appliance position with the site drawing and obtain a design review.',
    measurements:finding.measurement ? [{value:String(finding.measurement), provenance:'Reported field observation',text:'Distance recorded by technician'}] : [],
    photos:finding.photo ? [{id:'cafe-photo-01',name:'Fryer F-1 under Hood H-1'}] : [],
    components:[],parts:[{description:'Replacement equipment-position label set',quantity:1,unit:'set'}],laborMinutes:60,
    serviceDisposition:'Technical review pending',inspectionDate:'2026-12-03',technician:'Casey Reed'
  };
  const documentFinding = reportFinding('CFE-F01','finding-1',observed,'detailed');
  const quote = initialQuote({id:'CFE-F01',observed,document_body:{deficiencies:[documentFinding]},document_finding_key:documentFinding.id},{currency:'USD',tax_rate:'0'});
  const survey = state.quoteOption==='survey';
  const labor = Number(state.laborHours)||1;
  const hours = Math.min(8,Math.max(.25,Math.round(labor*4)/4));
  // Inherit the documented corrective scope before applying the bounded, fictional estimate.
  const inherited = quote.options[0];
  const scope = inherited?.scope || observed.correctiveAction;
  const lines = [
    {description:'Technician field verification',itemType:'service',quantity:hours,unitPrice:'85.00',taxable:false},
    survey ? {description:'Updated appliance field sketch',itemType:'service',quantity:1,unitPrice:'30.00'}
           : {description:'Replacement equipment-position label set',itemType:'product',quantity:1,unitPrice:'12.00'}
  ];
  return {current,finding,observed,documentFinding,scope,hours,lines,quoteOption:survey?'survey':'review',
    estimate:calculateInvoice(lines,'0'),evidenceNote:state.evidenceNote||'Confirm the original equipment schedule and the installed system design with the reviewer.'};
}
export function photoRecord(state,finding,src) {
  const px=Math.min(100,Math.max(0,Number(state.annotationX??62)))*10;
  const py=Math.min(100,Math.max(0,Number(state.annotationY??49)))*6.667;
  const type=['arrow','dimension','highlight'].includes(state.annotation)?state.annotation:'arrow';
  const points=type==='arrow'?[{x:Math.max(15,px-140),y:Math.max(15,py-100)},{x:px,y:py}]:
    type==='highlight'?[{x:Math.max(0,px-75),y:Math.max(0,py-55)},{x:Math.min(1000,px+75),y:Math.min(666.67,py+55)}]:
    [{x:Math.max(0,px-70),y:py},{x:Math.min(1000,px+70),y:py}];
  return {name:'Café field photograph',caption:'Synthetic kitchen photograph · Fryer F-1 and griddle G-1 under Hood H-1.',
    width:1080,height:720,src,annotations:[{id:'mark-1',type,points,color:'#ffb52e',thickness:7,value:String(finding.measurement||''),unit:'',provenance:'illustrative',text:'Illustrative markup; the photograph is not a measuring scale.'}]};
}
