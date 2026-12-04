import '../../native/hood-sketch-core.js';
import {illustrations} from './native-appliances.js';
import {HOOD_LENGTH,visitDevices} from './seed.js';

export const Sketch = globalThis.HoodSketchCore;
export const ducts = [
  {id:'D-1',label:'Duct D-1',shape:'Round',width:12,diameter:12,x:30,ownerHoodId:'H-1'},
  {id:'D-2',label:'Duct D-2',shape:'Round',width:12,diameter:12,x:90,ownerHoodId:'H-1'}
];
const equipment = [
  {id:'G-1',label:'Griddle G-1',catalogId:'griddle',type:'Griddle',x:12,width:36,depth:30,nozzleDisabled:true},
  {id:'F-1',label:'Fryer F-1',catalogId:'fryer',type:'Fryer',x:72,width:18,depth:30,nozzleDisabled:true}
];

export function nativeScene(devices) {
  const scene = {viewMode:'sketch',nozzleDeviceVersion:1,hood:{label:'Hood H-1',length:HOOD_LENGTH,depth:48},
    hoodSegments:[{id:'H-1',label:'Hood H-1',start:0,length:HOOD_LENGTH}],equipment,ducts,nozzleDrops:[],links:[],firestats:[]};
  for (const row of devices) {
    const position = row.x ?? '';
    const base = {id:row.id,ownerHoodId:'H-1',notes:row.notes,diagramPlacement:row.x===null?'unplaced':'placed'};
    if (row.kind==='link') {
      scene.links.push({...base,sketchOffset:position,sketchOffsetSource:'sketch-estimate'});
    } else if (row.kind==='firestat') {
      scene.firestats.push({...base,hoodOffset:position,hoodOffsetSource:'sketch-estimate'});
    } else {
      const duct=ducts.find(item=>item.x===row.x);
      const target=row.preset==='duct-up' && duct?'duct:'+duct.id:row.preset.startsWith('plenum')?'plenum:H-1':row.protects?'equipment:'+row.protects:'';
      scene.nozzleDrops.push(Sketch.applyNozzlePreset({...base,type:row.marking||'',hoodOffset:position,hoodOffsetSource:'sketch-estimate',target},row.preset));
    }
  }
  return scene;
}

export function drawElevation(svg,scene,selected=null,interactive=false) {
  // Keep the recorded device numbering, even while a nozzle has no sketch position.
  const drawing={...scene,nozzleDrops:scene.nozzleDrops.map(n=>n.diagramPlacement==='unplaced'?{...n,active:false}:n)};
  const height=Sketch.geometry(drawing).canvasHeight;
  svg.setAttribute('viewBox','0 0 1200 '+height);
  svg.innerHTML=Sketch.render(drawing,{images:false,illustrations,interactive,selected,system:{systemChoice:'ANSUL R-102'}});
  // The exercise edits device positions; hood sizing and appliance resize handles belong to the full form.
  for (const node of svg.querySelectorAll('[data-sketch-handle],[data-sketch-action="standalone-drop-length"],[data-sketch-action="standalone-aim"]')) node.remove();
}

export function renderSystemPreview(host,state) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label','EngineCore Café System Builder elevation with Hood H-1, its two appliances and positioned devices');
  svg.setAttribute('width','100%');
  svg.style.maxHeight='16rem';
  drawElevation(svg,nativeScene(visitDevices(state)));
  host.replaceChildren(svg);
}
