// Build only the read-only drawing schedule and requirement derivation from a reviewed WorkSpace checkout.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [workspace,destination]=process.argv.slice(2);
const read=n=>fs.readFileSync(path.join(workspace,n),'utf8').replaceAll('\r\n','\n');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>=0,a);return s.slice(i,j);};
const portal=read('permit-portal.js'),requirements=read('permit-package-requirements.js');
const slice=cut(portal,'function flexBindingValue(', 'function flexCompanyBrandMarkup(');
assert.equal(sha(slice.trim()),'8c620995ae62ab034b0b9176180861a4e0ce3ddabb22f1d955b67f0d8d248915');
assert.equal(sha(requirements),'bbd60a821dbca776c405a73eda79bc42c343972041865577f054017cb8d301ed');
const nativeSchedules=slice.split('\n').filter(l=>['if(type==="system-data")','if(type==="appliance-schedule")','if(type==="hood-schedule")'].some(key=>l.includes(key)));
assert.equal(nativeSchedules.length,3);
const client=[
  '// WorkSpace main. permit-portal.js blob e6bcc8c66968b743f4893033bd1059e29de62bce;',
  '// permit-package-requirements.js blob acfb86f97a2645b98e4b016164ed609f71127bd2.',
  cut(portal,'const escapeHtml=', 'const uid='),
  '// Presentation adapter: read-only cells have no editable bindings or external write paths.',
  'const isReadOnly=()=>true;',
  cut(slice, 'function flexCell(', 'function flexSheetIssueLine(').replaceAll('isIssuedSubmittal()', 'isReadOnly()'),
  'export function schedule(doc,type) { const p=doc.project,block={rowStart:0,rowCount:doc.equipment.length+doc.hoods.length};',
  ...nativeSchedules,'  return "";','}',
  cut(requirements,'  const VERSION=', '  function normalizeFile('),
  cut(requirements,'  function normalizeRequirement(value)', '  function evidenceSuggestionScore(').replace('  function deriveChecklist(', '  export function deriveChecklist(')
];
fs.writeFileSync(path.join(destination,'native-builder.js'),client.join('\n'));
