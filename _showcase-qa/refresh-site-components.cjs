/* Regenerate after reviewing a new WorkSpace revision; standalone slices include no production transport. */
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const [repo,rev='129f35bdd2259b65387e745c99a9a079077ca36a',out]=process.argv.slice(2);
if (!repo || !out) throw Error('Usage: node refresh-site-components.cjs WORKSPACE_CHECKOUT VERIFIED_COMMIT SITE_VENDOR_DIRECTORY');
const read=file=>execFileSync('git',['-C',repo,'show',rev+':'+file],{maxBuffer:8_000_000}).toString().replaceAll('\r\n','\n');
function between(source,from,to){
  const start=source.indexOf(from),end=source.indexOf(to,start+from.length);
  if(start<0||end<0)throw Error('Review changed upstream component: '+from);
  return source.slice(start,end).trimEnd();
}
function line(source,start){return between(source,start,'\n');}
const index=read('index.html'), visual=read('deeb-visual.js'), commerce=read('deficiency-commerce-quote.js'), assembly=read('inspection-deficiency-assembly.js'), projection=read('permit-pipe-builder.js');
const drawer={
  title:between(index,'<div class="drawer-kicker">Site Record','<span id="siteGraveyardBadge"')+'</div></div>',
  tabs:between(index,'<div class="drawer-tabs">','<div id="overviewPanel">'),
  reality:between(index,'<div class="drawer-section"><h3>Current Reality','<div id="siteAlerts">'),
  timeline:between(index,'<div id="siteTimelineSection"','<div id="siteRecentWorkSection"'),
  notes:between(index,'<div id="siteRecentNotesSection"','<div id="siteTimelineSection"')
};
const components=[
  '// Generated from Dgull01/WorkSpace '+rev+'. See refresh-site-components.cjs.',
  'export const drawerMarkup='+JSON.stringify(drawer)+';',
  'const currentUser={role:"viewer"};',
  ...['vaultText','systemTypeName','systemLastService','protectedAssetSummary','restrictionSummary','systemCardSummary','contactMarkup'].map(key=>line(index,'function '+key+'(')),
  'export {vaultText,systemLastService,protectedAssetSummary,systemCardSummary,contactMarkup};',
  between(visual,'  const layouts =','  const validSource') + '\nconst validSource = src => typeof src === "string" && /^data:image\\/(?:png|jpeg|webp);base64,[a-z\\d+/=]+$/i.test(src);\n' + between(visual,'  const xy =','  async function uploadFile'),
  'export {renderBlock,figureSVG,printCSS};',
  'const randomUUID=()=>crypto.randomUUID();',
  between(assembly,'function reportFinding(','// Update only fields'), 'export {reportFinding};',
  '// Browser record keys are local fixture references. No database lookup accepts them.',
  'const stableId=key=>String(key);',
  between(commerce,'function initialQuote(','function normalizeQuote('),'export {initialQuote};',
  between(projection,'  const REVIEWER_VIEW_DIRECTIONS','  const COORDINATE_TOLERANCE'),
  between(projection,'  function finiteNumberOrNull','  function nonNegativeNumberOrNull'),
  line(projection,'function normalizedText('),line(projection,'function normalizedUpper('),
  between(projection,'  function projectPoint30','  function reviewerCameraDepth'),
  between(projection,'  function projectPointUnfolded','  function unfoldedProjectionConflicts'),
  'export {projectPoint30,projectPointUnfolded};',
  read('invoicing-money.js').split('const InvoiceMoney =')[0]+'\nexport {calculateInvoice};'
];
const output=components.join('\n\n');
if(/\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(|\/api\//.test(output))throw Error('Unexpected transport in selection.');
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'workspace.js'),output+'\n');
