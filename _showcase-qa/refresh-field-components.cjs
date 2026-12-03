// Run with a directory containing the reviewed production browser assets and an output directory.
// A changed fingerprint requires source review and a new showcase qualification.
'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const [source, destination] = process.argv.slice(2);
assert(source && destination, 'Usage: node refresh-field-components.cjs SOURCE OUTPUT');
const sha = {
  'review-v2.js': '9f1c8daa472762ccb4b1e00f35f51e9c6a1d2831f3d51dfca2a7873818af6c9e',
  'field-record-v2.js': '392427257ce8f0571c9e8f113da53194b92994335f53fdd6ffb57c325f1002cc',
  'oim-catalog-v2.js': '33eb17a222724f88c39ff589b182a5ffcda8481d60fe24589da82cc13f8bf5d9',
  'index.html': '6d0893073302698aaf19e7bd57e30189bfff47fc30d45ed752ca627a01d76447',
  'lighting-manufacturers.js': 'db14f166630240b7e7f2ff66355db50f710e9dbfd1fb5e4e169318d88b7cdafd',
  'lighting-manufacturers.json': '03a519635f4861a1379ddc3b8f47364f6603853dc4d63fb9425c8f917d168b23',
  'lighting-manufacturers.css': '516ffce261751027b14237686a467533099a51096af2b8871418efafbc720bb6',
  'lighting-field-mode.js': '97c23d5e9a576ac11916bb477d2cd50a16e7d5f0015398fa8b4031a98eff1e02',
  'review-v2.css': '96d5fc68cb9f26bb79211e45f85bee995f36abd2a9f2b4cfcbcf3fcbd6857aaf'
};
function read(name) {
  const content = fs.readFileSync(path.join(source, name), 'utf8').replaceAll('\r\n', '\n');
  assert.equal(crypto.createHash('sha256').update(content).digest('hex'), sha[name], name);
  return content;
}
function between(text, begin, end) {
  const start = text.indexOf(begin), stop = text.indexOf(end, start + begin.length);
  assert(start >= 0 && stop >= 0, begin);
  return text.slice(start, stop);
}
const write = (name, content) => fs.writeFileSync(path.join(destination, name), content);
const review = read('review-v2.js'), record = read('field-record-v2.js');
const catalog = {};
vm.runInNewContext(read('oim-catalog-v2.js'), catalog);
const profile = catalog.OIM_REVIEW_CATALOG['Ansul R-102'];
const ids = ['approved-layout','changes-since-service','nozzle-position','appliance-lineup'];
const sections = profile.sections.map(s => ({id:s.id, title:s.title, items:s.items.filter(item => ids.includes(item.id))})).filter(s => s.items.length);
assert.equal(sections.flatMap(s=>s.items).length, ids.length);
const recordHtml = between(record, '<label class="span-two">Observed condition', '<label class="span-two">Finding status');
const reviewRenderer = between(review, '  function renderItem(', '  function elementIdentity(')
  .replace(/const value = item\.sourceField[^\n]+/, 'const value = answer.value;');
const checklist = [
  '// Selected browser components from the qualified Semi-Annual Inspection application.',
  'export const title = ' + JSON.stringify(profile.title) + ';',
  'export const sections = ' + JSON.stringify(sections, null, 2) + ';',
  'export const sourceRecord = ' + JSON.stringify(catalog.OIM_SOURCE_REGISTER.r102Checklist) + ';',
  between(review, '  const STATUS = ', '  const sourceLabel = '),
  "const slug = value => String(value).toLowerCase().replace(/[^a-z]+/g,'-').replace(/(^-|-$)/g,'');",
  'export function escapeHtml(value) { return String(value ?? "").replace(/[&<>"\']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",\'"\':"&quot;","\'":"&#39;"})[c]); }',
  'const esc = escapeHtml, html = escapeHtml;',
  between(review, '  function statusButtons(', '  const savedManualRevision'),
  'export function itemMarkup(item, answer, linked = false) {',
  '  const hasFinding = () => linked;',
  // The four allowlisted items have no recordLabel, sourceField, or manual-revision editor.
  '  const unrecordedValue = value => !value;',
  reviewRenderer,
  '  return renderItem(item, answer, [], {});',
  '}',
  'export function findingFields(finding) { return `' + recordHtml.trim() + '`; }'
];
write('native-semiannual.js', checklist.join('\n'));
const index = read('index.html'), makes = read('lighting-manufacturers.js');
const makeNames = JSON.parse(read('lighting-manufacturers.json')).brands;
const types = between(index,'<label>Fixture type<select', '</select></label>') + '</select></label>';
const location = between(index,'<label>Location description<input name="location" list="lightingLocationChoices"', '<div class="lighting-make-search"').replace(' list="lightingLocationChoices"', '');
const combobox = between(index,'<div class="lighting-make-search" data-make-search>', '<details class="lighting-details" id="lightingFixtureDetails">');
const tests = between(index,'<div class="form-grid three"><label>Visual result', '<p class="subtle">Recorded under your account when synchronized.');
// Keep the qualified public search and keyboard/touch control. Strip signed-in usage/storage
// and source the reviewed name index locally. Scope listeners to the mounted form's lifetime.
let binding = between(makes,'  function bind(input,','  root.FeLightingManufacturers=')
  .replace('{context,siteMakes}', '{context,siteMakes,signal}')
  .replace('if(!input||current?.input===input)return;', 'if(!input)return;')
  .replace(/\s*void root\.offlineStore\?\.getState[\s\S]*?\.catch\(\(\)=>\{\}\);/, '')
  .replace(/    function remember\(label\)\{[\s\S]*?    input\.addEventListener\('focus',start\);/, "    input.addEventListener('focus',start);")
  .replace("reset();},true);", "reset();},{capture:true,signal});")
  .replace('current={input,reset,remember};void loadIndex();', '')
  .replace(/,writes=Promise\.resolve\(\)/,'');
const field = read('lighting-field-mode.js');
const viewport = between(field,'  function viewportChanged()', '  function render()');
write('native-lighting.js',[
  '// Public FEInspection fixture fields, manufacturer autocomplete and Field Mode viewport.',
  'export const fixtureFields=' + JSON.stringify(types+location+combobox) + ';',
  'export const testFields=' + JSON.stringify(tests) + ';',
  between(makes,'  const unknown=', '  let current=null,loading=null,index=[];'),
  'const index = compile({brands:' + JSON.stringify(makeNames) + '});',
  'const loadIndex = async () => true;',
  'export ' + binding.trim()
].join('\n') + '\nexport function watchFieldViewport(isActive,signal) {\n' +
  viewport.replace('(active || mapFull)', 'isActive()') +
  "  for (const name of ['resize','scroll']) window.visualViewport?.addEventListener(name,viewportChanged,{signal});\n  window.addEventListener('pageshow',viewportChanged,{signal});\n  return viewportChanged;\n}\n");
write('native-controls.css', between(read('review-v2.css'),'.oim-item-v2{','.oim-record-value,') +
  '\n@media(max-width:760px){.oim-item-v2{grid-template-columns:1fr;padding:10px}.oim-status-buttons{grid-template-columns:repeat(2,1fr)}}\n' +
  read('lighting-manufacturers.css'));
