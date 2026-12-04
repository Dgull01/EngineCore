// Generated from pinned Semi-Annual browser components.
export function createWorkbenchDock(document) {
    const icons={hood:'<path d="M3 17V8h26v9H3Zm0-9 3 3h20l3-3M9 8V3h6v5m6 0V3h5v5"/>',place:'<path d="M8 3v12h12m-4-4 4 4-4 4M4 23h24"/>',appliances:'<path d="M4 5h24v20H4zM4 12h24M9 8h2m5 0h2m5 0h1M9 17h14v5H9z"/>',placed:'<path d="m6 13 5 5L26 4M4 25h24"/>',unplaced:'<circle cx="16" cy="12" r="8"/><path d="M16 8v5m0 3v1M5 26h22"/>'};
    const names={hood:"Hood 1",place:"Tap to Place",appliances:"Appliances",placed:"Placed Devices",unplaced:"Unplaced Devices"};
    const dock=document.createElement("div");dock.id="fieldWorkbench";
    dock.innerHTML=`<nav id="fieldWorkTabs" aria-label="Drawing work areas">${Object.keys(names).map(key=>`<button type="button" class="field-workbench-tab" data-workbench-tab="${key}" aria-expanded="false" aria-controls="fieldPanel-${key}"><svg viewBox="0 0 32 28" aria-hidden="true">${icons[key]}</svg><strong data-workbench-label="${key}">${names[key]}</strong><span data-workbench-hint="${key}">Tap/click to open</span></button>`).join("")}</nav><div id="fieldWorkbenchContent" hidden><div id="fieldWorkPanels">${Object.keys(names).map(key=>`<section data-workbench-panel="${key}" id="fieldPanel-${key}" aria-label="${names[key]}" hidden></section>`).join("")}</div></div>`;
return dock;
}
export const quickControls="<div id=\"fieldQuickDevices\"><strong>Tap to place</strong><button type=\"button\" data-quick-preset=\"straight-down\">Nozzle ↓</button><button type=\"button\" data-quick-preset=\"duct-up\">Duct nozzle ↑</button><button type=\"button\" data-quick-preset=\"plenum-right\">Plenum →</button><button type=\"button\" data-quick-preset=\"plenum-left\">Plenum ←</button><button type=\"button\" data-quick-device=\"firestat\">Firestat</button><button type=\"button\" data-quick-device=\"link\">Fusible link</button></div>";
export const canvasMarkup="<div class=\"field-canvas-frame\"><svg id=\"fieldBuilderSvg\" viewBox=\"0 0 1200 660\" role=\"img\" aria-label=\"Scaled hood and protected equipment layout\"></svg></div>";
export const mapNavigation="<div class=\"field-map-navigation\"><div><button type=\"button\" id=\"fieldZoomOut\" aria-label=\"Zoom out\">−</button><output id=\"fieldZoomValue\" aria-live=\"polite\">100%</output><button type=\"button\" id=\"fieldZoomIn\" aria-label=\"Zoom in\">+</button><button type=\"button\" id=\"fieldZoomFit\">Fit</button><button type=\"button\" id=\"fieldPan\" aria-pressed=\"false\">Pan</button></div><button type=\"button\" id=\"fieldMoveEdit\">Move / edit</button></div>";
export function drawingNavigation(svg,scene) {
const HoodSketchCore=globalThis.HoodSketchCore,sketchEnabled=()=>true;let canvasZoom=1,canvasFitMode=true;
  function setCanvasZoom(next,{automatic=false}={}) {
    const frame=svg.closest(".field-canvas-frame"),previous=canvasZoom;
    if(!automatic)canvasFitMode=false;
    canvasZoom=Math.max(automatic ? .01 : .25,Math.min(4,Number(next)||1));
    const centerX=(frame.scrollLeft+frame.clientWidth/2)/previous,centerY=(frame.scrollTop+frame.clientHeight/2)/previous;
    svg.style.width=`${canvasZoom*100}%`;svg.style.height="auto";
    svg.style.marginInline=canvasZoom<1?"auto":"0";
    document.querySelector("#fieldZoomValue").textContent=`${Math.round(canvasZoom*100)}%`;
    document.querySelector("#fieldZoomOut").disabled=canvasZoom<=.25;document.querySelector("#fieldZoomIn").disabled=canvasZoom>=4;
    document.querySelector("#fieldZoomFit").setAttribute("aria-pressed",String(canvasFitMode));
    frame.scrollLeft=centerX*canvasZoom-frame.clientWidth/2;frame.scrollTop=centerY*canvasZoom-frame.clientHeight/2;
  }

  function fitCanvas() {
    const frame=svg.closest(".field-canvas-frame"),height=sketchEnabled()?HoodSketchCore.geometry(scene).canvasHeight||660:660;
    canvasFitMode=true;
    setCanvasZoom(Math.min(1,Math.max(1,frame.clientHeight-4)/Math.max(1,frame.clientWidth*height/1200)),{automatic:true});
    frame.scrollLeft=0;frame.scrollTop=0;
  }
return {adjust:by=>setCanvasZoom(canvasZoom+by),fit:fitCanvas,resize:()=>{if(canvasFitMode)fitCanvas();}};
}
export function tapOffset(svg,event,scene) {
  function svgPoint(event) {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  }
const point=svgPoint(event),bounds=globalThis.HoodSketchCore.geometry(scene);
const offset = Math.max(0, Math.min(scene.hood.length || 120, Math.round((point.x - bounds.left) / bounds.scale)));
return offset;
}
export function createPlacedDevice(scene,kind,offset,placementPreset,duct=null) {
const Core={uid:()=>crypto.randomUUID()},HoodSketchCore=globalThis.HoodSketchCore,activeSystemId="H-1";let selected;
  function ownerAt(offset) {
    const segments=scene.hoodSegments || [];
    return segments.find(segment=>offset>=segment.start && offset<segment.start+segment.length)?.id || segments.at(-1)?.id || activeSystemId;
  }
  function placeDevice(kind,offset,duct=null) {
    if(kind==="nozzle"&&placementPreset.startsWith("duct")&&!duct)return null;
    let object=kind==="nozzle"?{id:Core.uid("nozzle"),type:"",hoodOffset:offset,hoodOffsetSource:"sketch-estimate",dropLength:"",extensionLength:"",aimAngle:"",target:"",active:true,notes:""}:kind==="firestat"?{id:Core.uid("firestat"),type:"",rating:"",hoodOffset:offset,hoodOffsetSource:"sketch-estimate",target:"",notes:""}:{id:Core.uid("link"),temperature:"",date:"",type:"",target:"",position:"",offset:"",sketchOffset:offset,sketchOffsetSource:"sketch-estimate",notes:""};
    object.ownerHoodId=duct?.ownerHoodId||ownerAt(offset);
    if(kind==="nozzle"){
      object=HoodSketchCore.applyNozzlePreset(object,placementPreset);
      if(duct){object.target=`duct:${duct.id}`;object.hoodOffset=duct.x;}
      else if(placementPreset.startsWith("plenum"))object.target=`plenum:${object.ownerHoodId}`;
    }
    (kind==="nozzle"?scene.nozzleDrops:kind==="firestat"?scene.firestats:scene.links).push(object);selected={kind,id:object.id};return object;
  }
return placeDevice(kind,offset,duct);
}
export function drawInventory(document,scene,selected,pendingPlacement) {
  const html = value => String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const Core={fusibleLinkLabel:link=>link.type||"Link"};
  function renderDeviceInventory() {
    const inventory=globalThis.FieldDevicePlacement.inventory(scene);
    const deviceButton=({kind,id,item,index})=>{
      const active=selected?.kind===kind&&String(selected.id)===id;
      const label=kind==="link"?Core.fusibleLinkLabel(item)||"Link":item.type||item.rating||(kind==="nozzle"?"Nozzle":"Firestat");
      return `<button type="button" class="secondary${active?" active":""}" data-device-kind="${kind}" data-device-id="${html(id)}" aria-pressed="${active}">${kind==="nozzle"?"N":kind==="link"?"L":"F"}${index+1} · ${html(label)}${item.active===false?" · inactive":""}</button>`;
    };
    for(const [bucket,id,empty] of [["placed","fieldDeviceInventory","No recorded devices have a drawing position yet."],["unplaced","fieldUnplacedInventory","All recorded devices have drawing positions."]]){
      const target=document.getElementById(id);if(!target)continue;
      const markup=inventory[bucket].map(deviceButton).join("")||`<span>${empty}</span>`;
      if(target.dataset.markup!==markup){target.innerHTML=markup;target.dataset.markup=markup;}
      const hint=document.querySelector(`[data-workbench-hint="${bucket}"]`);
      if(hint)hint.textContent=`${inventory[bucket].length} ${inventory[bucket].length===1?"device":"devices"} · Tap/click to open`;
    }
    const help=document.querySelector("#fieldPanel-unplaced .field-placement-help");
    if(help)help.textContent=pendingPlacement?"Tap the hood to place the selected recorded device. This positions the same device without adding another.":"Select a recorded device, then tap its position on the hood. Protection assignment is separate.";
  }
renderDeviceInventory();
}
