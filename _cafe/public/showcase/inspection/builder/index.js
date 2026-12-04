import './native-placement.js';
import {canvasMarkup,createPlacedDevice,createWorkbenchDock,drawInventory,drawingNavigation,mapNavigation,quickControls,tapOffset} from './native-workbench.js';
import {drawElevation,ducts,nativeScene,Sketch} from './preview.js';
import {HOOD_LENGTH,MAX_DEVICES,visitDevices} from './seed.js';

const names={nozzle:'Nozzle',link:'Fusible link',firestat:'Firestat'};
const presets={'straight-down':'Nozzle','duct-up':'Duct nozzle','plenum-right':'Right plenum nozzle','plenum-left':'Left plenum nozzle'};
const fieldId={nozzle:'N',link:'L',firestat:'F'};
const clone=rows=>rows.map(row=>({...row}));

function loadStyle() {
  if (document.querySelector('link[data-system-builder]')) return;
  const link=document.createElement('link');
  link.rel='stylesheet';
  link.href=new URL('./workbench.css',import.meta.url);
  link.dataset.systemBuilder='';
  document.head.append(link);
}

export function mountSystemBuilder(root,ctx) {
  loadStyle();
  const destination=!ctx.views || ctx.views.includes('inspection')?'inspection':'site';
  const host=document.createElement('section');
  host.id='fieldBuilder';
  host.className='workbench-mode cafe-builder';
  host.setAttribute('aria-labelledby','fieldBuilderTitle');
  host.innerHTML=
    '<header class="field-tool-header"><div><span>EngineCore Café · Semi-Annual Inspection</span><h2 id="fieldBuilderTitle">System Builder</h2></div>'+
    '<div class="field-header-actions"><button type="button" id="fieldHeaderSave">Save</button><button type="button" id="fieldUndo">Undo</button><button type="button" id="fieldRedo">Redo</button></div></header>'+
    '<div class="field-workspace"><div class="field-run-title"><h3>Hood H-1</h3><span>ANSUL R-102 · Connected system layout</span></div>'+
    '<div id="fieldDockMount"></div><div class="field-elevation"><div class="field-drawing-label"><strong>Hood elevation</strong><span>Schematic · front view</span></div>'+
    '<div id="fieldSketchHelp" role="status" aria-live="polite"></div>'+mapNavigation+canvasMarkup+'</div>'+
    '<section id="fieldInspector" aria-labelledby="fieldInspectorTitle" hidden><h3 id="fieldInspectorTitle">Device details</h3>'+
    '<div class="field-edit-fields"><label id="fieldMarkingLabel">Nozzle type / marking<input id="fieldDeviceMarking" type="text" maxlength="32" placeholder="Observed marking"></label>'+
    '<label id="fieldProtectsLabel">Protection assignment<select id="fieldDeviceProtects"><option value="">Unassigned</option><option value="F-1">Fryer F-1</option><option value="G-1">Griddle G-1</option></select></label>'+
    '<label>Sketch offset from left (in)<input type="number" min="0" max="120" step="1" inputmode="numeric" id="fieldDeviceOffset"></label>'+
    '<label>Device notes<input id="fieldDeviceNotes" type="text" maxlength="160" placeholder="Visit observation"></label></div>'+
    '<div class="field-edit-actions"><button type="button" id="fieldMoveSelected">Move on drawing</button><button type="button" id="fieldDeleteSelected">Remove device</button></div></section>'+
    '<footer class="field-footer"><button type="button" id="fieldBuilderClose">Back to '+destination+'</button>'+
    '<button type="button" id="fieldSaveClose">Save &amp; return to '+destination+'</button></footer></div>';
  root.replaceChildren(host);
  const get=id=>host.querySelector('#'+id);
  const svg=get('fieldBuilderSvg');
  svg.setAttribute('tabindex','0');
  svg.setAttribute('role','group');
  svg.setAttribute('aria-label','Hood H-1 drawing. Use arrow keys to choose a position and Enter to place.');
  svg.setAttribute('aria-describedby','fieldSketchHelp');
  const dock=createWorkbenchDock(document);
  get('fieldDockMount').replaceWith(dock);
  get('fieldPanel-place').innerHTML=quickControls;
  get('fieldPanel-hood').innerHTML='<strong>Hood H-1</strong><p>120 in long × 48 in deep · Round ducts D-1 and D-2.</p><p>The hood, ducts and appliance lineup are the recorded layout for this Café visit.</p>';
  get('fieldPanel-appliances').innerHTML='<strong>Recorded appliance lineup</strong><div class="field-inventory"><button type="button" data-equipment="G-1">Griddle G-1</button><button type="button" data-equipment="F-1">Fryer F-1</button></div>';
  get('fieldPanel-placed').innerHTML='<strong>Placed devices</strong><div id="fieldDeviceInventory" class="field-inventory"></div>';
  get('fieldPanel-unplaced').innerHTML='<p class="field-placement-help"></p><div id="fieldUnplacedInventory" class="field-inventory"></div>';
  host.querySelector('[data-workbench-label="hood"]').textContent='Hood H-1';
  let devices=visitDevices(ctx.state);
  const frame=svg.closest('.field-canvas-frame');
  const viewport=drawingNavigation(svg,nativeScene(devices));
  const inspector=get('fieldInspector');
  const stacked=matchMedia('(max-width:680px)');
  function positionInspector() {
    if (stacked.matches) frame.after(inspector);
    else get('fieldWorkbenchContent').append(inspector);
  }
  positionInspector();
  stacked.addEventListener('change',positionInspector);
  let selected=null, pending=null, tab='place', cursor=null, gesture=null, pan=false, busy=false, closed=false;
  const undo=[], redo=[];
  const rowFor=id=>devices.find(row=>row.id===id);
  const current=()=>rowFor(selected?.id);
  const status=message=>{get('fieldSketchHelp').textContent=message;};
  const idLabel=row=>fieldId[row.kind]+(devices.filter(item=>item.kind===row.kind).findIndex(item=>item.id===row.id)+1);
  const hint=()=>pending ? (pending.preset==='duct-up'?'Tap one of the two ducts':'Tap a position on the hood drawing')+
    ' to '+(pending.mode==='move'?'move ':'place ')+(pending.id?idLabel(rowFor(pending.id)):presets[pending.preset]||names[pending.kind])+'.' :
    'Choose a device under Tap to Place, or open Unplaced Devices to position a recorded device.';
  function snapshot() {
    undo.push(clone(devices));
    if (undo.length>40) undo.shift();
    redo.length=0;
  }
  function showTab(key) {
    tab=key;
    for (const button of dock.querySelectorAll('[data-workbench-tab]')) button.setAttribute('aria-expanded',String(button.dataset.workbenchTab===tab));
    for (const panel of dock.querySelectorAll('[data-workbench-panel]')) panel.hidden=panel.dataset.workbenchPanel!==tab;
    get('fieldWorkbenchContent').hidden=!key && !current();
  }
  function draw() {
    const scene=nativeScene(devices);
    drawElevation(svg,scene,selected,true);
    if (cursor!==null && pending) {
      const bounds=Sketch.geometry(scene), x=bounds.left+cursor*bounds.scale;
      const guide=document.createElementNS('http://www.w3.org/2000/svg','line');
      for (const [attr,value] of Object.entries({x1:x,x2:x,y1:bounds.hoodTop-20,y2:bounds.floorY,stroke:'#35614d','stroke-width':3,'stroke-dasharray':'6 5','pointer-events':'none'})) guide.setAttribute(attr,value);
      svg.append(guide);
    }
    drawInventory(document,scene,selected,pending?.id);
    for (const btn of host.querySelectorAll('[data-quick-preset],[data-quick-device]')) {
      const active=pending?.mode==='new' && (btn.dataset.quickPreset===pending.preset || btn.dataset.quickDevice===pending.kind && !pending.preset);
      btn.setAttribute('aria-pressed',String(Boolean(active)));
    }
    const row=current();
    get('fieldInspector').hidden=!row;
    get('fieldWorkbenchContent').hidden=!tab && !row;
    get('fieldWorkbenchContent').classList.toggle('field-has-inspector',Boolean(tab && row));
    get('fieldPan').setAttribute('aria-pressed',String(pan));
    svg.classList.toggle('field-panning',pan);
    if (row) {
      get('fieldInspectorTitle').textContent=idLabel(row)+' · '+(presets[row.preset]||names[row.kind]);
      get('fieldMarkingLabel').hidden=row.kind!=='nozzle';
      get('fieldProtectsLabel').hidden=row.preset!=='straight-down';
      get('fieldDeviceMarking').value=row.marking||'';
      get('fieldDeviceProtects').value=row.protects||'';
      get('fieldDeviceNotes').value=row.notes;
      get('fieldDeviceOffset').value=row.x??'';
      get('fieldDeviceOffset').disabled=row.preset==='duct-up';
      get('fieldMoveSelected').textContent=row.x===null?'Place on drawing':'Move on drawing';
    }
    get('fieldUndo').disabled=!undo.length;
    get('fieldRedo').disabled=!redo.length;
    svg.classList.toggle('field-placing',Boolean(pending));
  }
  function select(row,arm=false) {
    pan=false;
    selected={kind:row.kind,id:row.id};
    pending=arm?{...row,mode:row.x===null?'place':'move'}:null;
    cursor=null;
    draw();
    status(arm?hint():idLabel(row)+' selected. Edit its details or move it on the drawing.');
  }
  function place(offset,duct=null) {
    if (!pending || busy) return;
    const {id,kind,preset}=pending;
    if (preset==='duct-up' && !duct) {status('Tap Duct D-1 or Duct D-2 to place this duct nozzle.');return;}
    if (!id && devices.length>=MAX_DEVICES) {status('The Café visit holds 16 devices. Remove a device to add another.');return;}
    let row=rowFor(id);
    if (!row) {
      const model=createPlacedDevice(nativeScene(devices),kind,offset,preset,duct);
      if (!model) return;
      row={id:model.id,kind,preset,x:kind==='link'?model.sketchOffset:model.hoodOffset,notes:''};
      snapshot();
      devices.push(row);
    } else {
      snapshot();
      row.x=duct?.x??offset;
    }
    select(row);
    status(idLabel(row)+' placed at '+row.x+' in on the sketch. Device details are open.');
  }
  function changeField(input) {
    const row=current();
    if (!row || busy) return;
    const fields={fieldDeviceNotes:'notes',fieldDeviceMarking:'marking',fieldDeviceProtects:'protects',fieldDeviceOffset:'x'};
    const key=fields[input.id];
    if (!key) return;
    let value=input.value;
    if (key==='x') {
      if (!value || !input.validity.valid) {input.value=row.x??'';status('Enter a whole sketch offset from 0 to 120 in.');return;}
      value=Number(value);
    } else value=value.trim();
    if ((row[key]??'')===value) return;
    snapshot();
    if (!value && (key==='marking' || key==='protects')) delete row[key];
    else row[key]=value;
    if (key==='x') {pending=null;cursor=null;}
    draw();
    status(idLabel(row)+' updated.');
  }
  function restore(from,to) {
    if (!from.length) return;
    to.push(clone(devices));
    devices=from.pop();
    if (!current()) selected=null;
    pending=null;cursor=null;
    draw();
    status(hint());
  }
  host.addEventListener('change',event=>changeField(event.target));
  host.addEventListener('click',async event=>{
    const b=event.target.closest('button');
    if (!b || busy) return;
    const {workbenchTab,quickPreset,quickDevice,deviceId,equipment}=b.dataset;
    if (workbenchTab) {
      pending=null;cursor=null;pan=false;
      showTab(tab===workbenchTab?'':workbenchTab);
      draw();
      status(hint());
    } else if (quickPreset || quickDevice) {
      selected=null;cursor=null;pan=false;
      pending={mode:'new',kind:quickDevice||'nozzle',preset:quickPreset||''};
      draw();status(hint());
    } else if (deviceId) {
      const row=rowFor(deviceId);
      if (row) select(row,row.x===null);
    } else if (equipment) {
      selected={kind:'equipment',id:equipment};pending=null;cursor=null;
      draw();status((equipment==='G-1'?'Griddle G-1':'Fryer F-1')+' is part of this visit’s recorded appliance lineup.');
    } else if (b.id==='fieldZoomIn') viewport.adjust(.5);
    else if (b.id==='fieldZoomOut') viewport.adjust(-.5);
    else if (b.id==='fieldZoomFit') viewport.fit();
    else if (b.id==='fieldPan') {
      pan=!pan;pending=null;cursor=null;
      draw();status(pan?'Zoom in, then drag the drawing to pan.':hint());
    } else if (b.id==='fieldMoveEdit') {
      pan=false;pending=null;cursor=null;
      draw();status('Select a placed device to edit its record or drag it along the hood.');
    } else if (b.id==='fieldUndo') restore(undo,redo);
    else if (b.id==='fieldRedo') restore(redo,undo);
    else if (b.id==='fieldMoveSelected' && current()) select(current(),true);
    else if (b.id==='fieldDeleteSelected' && current()) {
      snapshot();
      devices=devices.filter(row=>row.id!==selected.id);
      selected=null;pending=null;cursor=null;
      draw();status('Device removed. Use Undo to restore it.');
    } else if (b.id==='fieldBuilderClose') ctx.navigate(destination);
    else if (b.id==='fieldSaveClose' || b.id==='fieldHeaderSave') {
      busy=true;host.inert=true;host.setAttribute('aria-busy','true');
      try {
        await ctx.update({systemBuilder:{devices:clone(devices)}});
        if (!closed && b.id==='fieldSaveClose') ctx.navigate(destination);
        else if (!closed) status('Hood H-1 layout saved to this Café visit.');
      } catch {
        if (!closed) status('Could not save the layout. Your changes are still here. Try Save again.');
      } finally {
        busy=false;host.inert=false;host.removeAttribute('aria-busy');
      }
    }
  });
  function objectAt(event) {
    const g=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-builder-kind]');
    return g && svg.contains(g)?{kind:g.dataset.builderKind,id:g.dataset.objectId}:null;
  }
  svg.addEventListener('pointerdown',event=>{
    if (busy || !event.isPrimary || event.button!==0) return;
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,object:objectAt(event),left:frame.scrollLeft,top:frame.scrollTop};
    svg.setPointerCapture(event.pointerId);
  });
  svg.addEventListener('pointermove',event=>{
    if (!pan || gesture?.id!==event.pointerId) return;
    frame.scrollLeft=gesture.left+gesture.x-event.clientX;
    frame.scrollTop=gesture.top+gesture.y-event.clientY;
  });
  svg.addEventListener('pointercancel',()=>{gesture=null;});
  svg.addEventListener('pointerup',event=>{
    if (!gesture || gesture.id!==event.pointerId || busy) return;
    const {object,x,y}=gesture;gesture=null;
    if (pan) return;
    const scene=nativeScene(devices);
    const offset=tapOffset(svg,event,scene);
    const target=objectAt(event),duct=target?.kind==='duct'?ducts.find(d=>d.id===target.id):null;
    if (pending) {place(offset,duct);return;}
    const row=rowFor(object?.id);
    if (row) {
      if (Math.hypot(event.clientX-x,event.clientY-y)>5) {select(row,true);place(offset,duct);}
      else select(row);
    } else if (object) {
      selected=object;
      showTab(object.kind==='equipment'?'appliances':'hood');
      draw();status('Viewing '+object.id+' in the recorded Café layout.');
    }
  });
  svg.addEventListener('keydown',event=>{
    if (!pending || busy) return;
    if (event.key==='Escape') {
      event.preventDefault();pending=null;cursor=null;draw();status(hint());return;
    }
    if (!['ArrowLeft','ArrowRight','Enter',' '].includes(event.key)) return;
    event.preventDefault();
    const step=event.shiftKey?10:1;
    cursor??=current()?.x??Math.round(HOOD_LENGTH/2);
    if (pending.preset==='duct-up') {
      if (event.key==='ArrowLeft') cursor=ducts[0].x;
      else if (event.key==='ArrowRight') cursor=ducts[1].x;
      else {const duct=ducts.reduce((a,b)=>Math.abs(a.x-cursor)<=Math.abs(b.x-cursor)?a:b);place(duct.x,duct);return;}
    } else if (event.key==='ArrowLeft') cursor=Math.max(0,cursor-step);
    else if (event.key==='ArrowRight') cursor=Math.min(HOOD_LENGTH,cursor+step);
    else {place(cursor);return;}
    draw();status('Sketch offset '+cursor+' in. Press Enter to place.');
  });
  showTab('place');draw();status(hint());
  const resize=new ResizeObserver(()=>{if (!closed) viewport.resize();});
  resize.observe(frame);
  return ()=>{closed=true;resize.disconnect();stacked.removeEventListener('change',positionInspector);};
}
