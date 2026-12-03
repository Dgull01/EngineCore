// Refresh only after reviewing and qualifying the FEInspection release.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const [source, destination] = process.argv.slice(2);
assert(source && destination, 'Usage: node refresh-extinguisher-components.cjs FE_PROTOTYPE OUTPUT');
const fingerprints = {
  'map-geometry.js':'1f5e5c288caff33a80508c3f3cb929252066df798f24c0bb790fd6d65b0aad1d',
  'inspection-checks.js':'c1970640652b7b318618b5b3a8fc2d842e93fa5af2383c1125b3f882540fa867',
  'reference-data.js':'4243cef665de47079b40ad6553a91e2c9c0b954e105878563800998a64f20e36',
  'index.html':'6d0893073302698aaf19e7bd57e30189bfff47fc30d45ed752ca627a01d76447',
  'floor-maps.js':'c93116bae7dd90b7a2a0d32bccd15135866d8413c1709d85fd0f42df29f36a8c'
};
function read(name) {
  const content = fs.readFileSync(path.join(source,name),'utf8').replaceAll('\r\n','\n');
  assert.equal(crypto.createHash('sha256').update(content).digest('hex'),fingerprints[name],name);
  return content;
}
function section(text,start,end) {
  const from=text.indexOf(start), to=text.indexOf(end,from+start.length);
  assert(from>=0 && to>from, start);
  return text.slice(from,to);
}
const geometry=read('map-geometry.js'), checks=read('inspection-checks.js'), html=read('index.html');
const sourceTypes=vm.runInNewContext(read('reference-data.js')+'\nreferenceData.extinguisherTypes');
const types=['ABC 5#','WET CHEM 6L','ABC 10#','CO2 5#'];
assert(types.every(type=>sourceTypes.includes(type)));
const labels = [
  '<label>Row / FE #', '<label>Type<select name="type"', '<label>Observed condition',
  '<label class="span-two">Remaining Work'
].map(start=>section(html,start,'</label>')+'</label>');
const pin = section(read('floor-maps.js'),"      const button=document.createElement('button'),position=geometry.worldToView",'      container.append(button);');
const code = [
  '// Generated from FEInspection 1347c8f35cbd17f62dcf6485cbe04559b2933dba. See refresh-extinguisher-components.cjs.',
  'const WORLD=10000,MIN_SPAN=1e-6;',
  section(geometry,'  const FE_SYMBOL=', '  const clone='),
  section(geometry,'  const finite=', '  function length('),
  section(geometry,'  function getViewBox(', '  function migrateSketch('),
  section(geometry,'  function worldToView(', '  function viewToWorld('),
  section(checks, '  const label=', '  function csvCell('),
  'export {build as checkBeforeLeaving};',
  'export const equipmentTypes = '+JSON.stringify(types)+';',
  'export const inventoryFields = '+JSON.stringify(labels.slice(0,2).join(''))+';',
  'export const conditionFields = '+JSON.stringify(labels.slice(2).join(''))+';',
  'export function mapPin(pin,record,sketch,selectedPin) {',
  '  const map=()=>({sketch}), geometry={FE_SYMBOL,worldToView};',
  "  const svgElement=(name,attributes)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [key,value] of Object.entries(attributes))el.setAttribute(key,value);return el;};",
  pin, '  return button;', '}'
];
fs.writeFileSync(path.join(destination,'fe-components.js'),code.join('\n'));
