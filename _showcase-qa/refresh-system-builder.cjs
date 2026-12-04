// Regenerate reviewed browser-only pieces from the same Semi-Annual revision as the public form.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = process.argv[2];
if (!source) throw Error('Supply the qualified Semi-Annual checkout.');
const dest = path.join(__dirname,'../_cafe/public/showcase/inspection/builder');
fs.mkdirSync(dest,{recursive:true});
const hashes = {
  'field-builder.js':'53c0084da048ac3652d88137fadb5757115d56e5ff673ea0ec44ab48b63e8e98',
  'field-device-placement.js':'77f9a40965614bfd273dc0acc82adc2a3709985c5f9a67c41bb7401495f4bf35',
  'equipment-illustrations.js':'cd4306aceaff16653b44ba2ba217c376f10b73fc6e87ca4b9ff583ff716172ab',
  'hood-sketch.css':'fae0e82f864f3f3f0aaa7a0089e257cb2c2c4813af3f2eb80ddbba64c9956430',
  'hood-sketch-core.js':'8093987f23151d4e1d832295168eb888879ba45aca325cef960442504ac3f3cd'
};
function check(file) {
  const text=fs.readFileSync(path.join(source,file),'utf8').replaceAll('\r\n','\n');
  assert.equal(crypto.createHash('sha256').update(text).digest('hex'),hashes[file],'Review changed '+file);
  return text;
}
function between(text,a,b) {
  const start=text.indexOf(a),end=text.indexOf(b,start+a.length);
  assert(start>=0&&end>start,'Missing native component '+a);
  return text.slice(start,end).trimEnd();
}
const field=check('field-builder.js'),css=check('hood-sketch.css');
const write=(name,text)=>fs.writeFileSync(path.join(dest,name),text.trimEnd()+'\n');
const existing=path.resolve(dest,'../../native/hood-sketch-core.js');
assert.equal(fs.readFileSync(existing,'utf8').replaceAll('\r\n','\n'),check('hood-sketch-core.js'));
write('native-placement.js',check('field-device-placement.js'));
const templates=between(field,'    const icons={hood:', '    canvas.prepend(dock);');
const quick=between(field,'<div id="fieldQuickDevices">','\n').replace(/<button type="button" id="fieldRepeatToggle".*?<\/div>/,'</div>');
const svg=between(field,'<div class="field-canvas-frame">','\n');
const navigator=between(field,'<div class="field-map-navigation">','\n');
const zoom=between(field,'  function setCanvasZoom(next,','\n  function gestureNozzleAngle');
const escapeHtml=between(field,'  const html = value','\n');
const point=between(field,'  function svgPoint(event)', '\n  function startDrag');
const place=between(field,'  function placeDevice(kind,offset,duct=null)', '\n  function addRepeatedDrops');
const offset=field.match(/const offset = Math\.max\(0, Math\.min\(scene\.hood\.length \|\| 120, Math\.round\(\(point\.x - bounds\.left\) \/ bounds\.scale\)\)\);/)[0];
const owner=between(field,'  function ownerAt(offset)', '\n  function addPlenumPair');
const inventory=between(field,'  function renderDeviceInventory()', '\n  function selectInventoryDevice');
write('native-workbench.js','// Generated from pinned Semi-Annual browser components.\n'+
  'export function createWorkbenchDock(document) {\n'+templates+'\nreturn dock;\n}\n'+
  'export const quickControls='+JSON.stringify(quick)+';\nexport const canvasMarkup='+JSON.stringify(svg)+';\nexport const mapNavigation='+JSON.stringify(navigator)+';\n'+
  'export function drawingNavigation(svg,scene) {\nconst HoodSketchCore=globalThis.HoodSketchCore,sketchEnabled=()=>true;let canvasZoom=1,canvasFitMode=true;\n'+zoom+
  '\nreturn {adjust:by=>setCanvasZoom(canvasZoom+by),fit:fitCanvas,resize:()=>{if(canvasFitMode)fitCanvas();}};\n}\n'+
  'export function tapOffset(svg,event,scene) {\n'+point+'\nconst point=svgPoint(event),bounds=globalThis.HoodSketchCore.geometry(scene);\n'+offset+'\nreturn offset;\n}\n'+
  'export function createPlacedDevice(scene,kind,offset,placementPreset,duct=null) {\nconst Core={uid:()=>crypto.randomUUID()},HoodSketchCore=globalThis.HoodSketchCore,activeSystemId="H-1";let selected;\n'+owner+'\n'+place+'\nreturn placeDevice(kind,offset,duct);\n}\n'+
  'export function drawInventory(document,scene,selected,pendingPlacement) {\n'+escapeHtml+'\nconst Core={fusibleLinkLabel:link=>link.type||"Link"};\n'+inventory+'\nrenderDeviceInventory();\n}');
write('native-tabs.css',between(css,'#fieldBuilder.workbench-mode #fieldWorkTabs {','#fieldBuilder.workbench-mode #fieldWorkbenchContent {'));
// Only the two fictional appliances' native visual profiles and vector marks ship publicly.
const context=vm.createContext({});
vm.runInContext(check('equipment-illustrations.js'),context);
const art=context.FieldEquipmentIllustrations, records={};
for(const id of ['fryer','griddle','range']) {
  const options={fitFrontBounds:true,systemChoice:'ANSUL R-102',countertop:id==='griddle',overheadRenderedSeparately:true};
  records[id]={profile:art.frontProfile(id,options),markup:id==='range'?'':art.render(id,{x:0,y:0,width:100,height:64},options)};
}
write('native-appliances.js','// Original production front-elevation art, rendered from the reviewed equipment library.\nconst records='+JSON.stringify(records)+';\n'+
  'export const illustrations={frontProfile:id=>records[id]?.profile,render:(id,box)=>records[id] ? `<g transform="translate(${box.x} ${box.y}) scale(${box.width/100} ${box.height/64})">${records[id].markup}</g>` : ""};');
