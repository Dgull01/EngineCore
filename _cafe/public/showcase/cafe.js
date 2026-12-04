const $ = id => document.getElementById(id);
const sections = [
  ['WorkSpace',[['site','Site overview'],['history','Service history'],['package','Document package']]],
  ['Field tools',[['inspection','Semi-Annual Inspection'],['system-builder','System Builder'],['finding','Inspection finding'],['extinguishers','Fire extinguishers'],['lighting','Exit & emergency lights']]],
  ['Office tools',[['evidence','Deficiency evidence'],['quote','Repair quotation'],['drawing','Site drawing'],['studio','Drawing & pipe layouts'],['submittal','Submittal Builder']]],
  ['Technician learning',[['odek','ODEK reference'],['academy','Academy practice']]]
];
const steps = [
  ['site','Open the site record','Locate Hood H-1 and the kitchen service history. This site stays with the customer across visits.','Start inspection'],
  ['inspection','Inspect the installed system','Open System Builder to place a device on Hood H-1. Back in the inspection, choose a checklist result and continue to the finding.',''],
  ['finding','Record what changed','Enter your observation or use the Café example. Attach the site photograph and save the finding.',''],
  ['evidence','Prepare the supporting evidence','Open the drawing reference, position a callout or edit the review note. Your finding travels with the document.','Review repair quote'],
  ['quote','Review the proposed scope','Compare the illustrative options and adjust the labor allowance. A reviewer still needs to confirm the scope.','Review package'],
  ['package','Read the complete package','Review or download the watermarked sample built from this visit.','Return to site history'],
  ['history','Return to the site','Find this visit beside the earlier corrective work. The new observation stays open for review.','Finish guided visit']
];
let session=null, current='site', guided=false, teardown, timer, queue=Promise.resolve(), renderId=0;
const params=new URLSearchParams(location.search);
const requested=params.get('view');
function notice(text='') {$('status').textContent=text;}
function loseSession(message) {
  session=null;renderId++;clearTimeout(timer);teardown?.();teardown=null;$('record').replaceChildren();
  delete document.body.dataset.activeView;
  for (const id of ['workbench','guide-panel','guide','reset']) $(id).hidden=true;
  if ($('confirm-reset').open) $('confirm-reset').close();
  $('restart').hidden=false;notice(message);
}
async function request(url,method,data,token) {
  const response=await fetch(url,{method,credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});
  const result=await response.json();
  if (!response.ok) {
    if (response.status===401 && token===session?.token) loseSession(result.error);
    throw new Error(result.error || 'The demo could not save this change.');
  }
  return result;
}
function change(url,method,patch) {
  const active=session;
  const write=async()=>{
    if (!active || active!==session) throw new Error('Start a fresh demo session.');
    const result=await request(url,method,{revision:active.revision,...patch},active.token);
    if (session!==active) throw new Error('The demo session ended.');
    active.state=result.state;active.revision=result.revision;
    return active.state;
  };
  const result=queue.then(write);queue=result.catch(error=>{notice(error.message);});return result;
}
const update=patch=>change('/api/session','PATCH',{patch});
const routeName=v=>v==='documents'?'package':v;
function controls() {
  for (const button of $('routes').querySelectorAll('button')) {
    if (button.dataset.view===current) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  }
  $('mobile-route').value=current;
  const inBuilder=current==='system-builder';
  const index=steps.findIndex(s=>s[0]===(inBuilder?'inspection':current));
  const canGuide=session.config.guided && steps.every(s=>session.config.views.includes(s[0]));
  $('guide').hidden=guided || !canGuide;$('guide-panel').hidden=!guided;
  if (guided && index<0) {
    $('step-count').textContent='Guided visit · Supporting record';
    $('step-title').textContent='Review the site drawing';
    $('step-copy').textContent='Compare the recorded equipment arrangement with the inspection observation.';
    $('step-next').textContent='Return to evidence';$('step-next').hidden=false;
  }
  if (guided && index>=0) {
    $('step-count').textContent='Guided visit · '+(index+1)+' of '+steps.length;
    $('step-title').textContent=inBuilder?'Place a device on Hood H-1':steps[index][1];
    $('step-copy').textContent=inBuilder?'Choose a device, tap its position on the hood, then save the layout to return to the inspection.':steps[index][2];
    if (current==='inspection' && !session.config.views.includes('system-builder')) $('step-copy').textContent='Choose a checklist result for the appliance layout and continue to the finding.';
    $('step-next').textContent=steps[index][3];$('step-next').hidden=!steps[index][3];
  }
}
function menu() {
  $('routes').replaceChildren();$('mobile-route').replaceChildren();
  for (const [label,entries] of sections) {
    const allowed=entries.filter(([v])=>session.config.views.includes(v));if (!allowed.length) continue;
    const heading=document.createElement('span');heading.className='aside-label';heading.textContent=label;$('routes').append(heading);
    const group=document.createElement('optgroup');group.label=label;
    for (const [v,text] of allowed) {
      const b=document.createElement('button');b.type='button';b.textContent=text;b.dataset.view=v;b.onclick=()=>{guided=false;navigate(v);};
      $('routes').append(b);group.append(new Option(text,v));
    }
    $('mobile-route').append(group);
  }
}
async function show(name,focus=true) {
  if (!session) return;
  const view=routeName(name);
  if (!session.config.views.includes(view)) {notice('That tool is currently closed in the public demo.');return;}
  const ticket=++renderId;
  teardown?.();teardown=null;current=view;document.body.dataset.activeView=view;
  if (!steps.some(s=>s[0]===view) && !['drawing','studio','system-builder'].includes(view)) guided=false;
  controls();notice();
  try {
    let mount;
    if (['inspection','finding','lighting'].includes(view)) ({mountInspection:mount}=await import('./inspection/inspection.js'));
    else if (view==='system-builder') ({mountSystemBuilder:mount}=await import('./inspection/builder/index.js'));
    else if (view==='extinguishers') ({mountExtinguishers:mount}=await import('./extinguishers/index.js'));
    else if (view==='submittal') ({mountSubmittal:mount}=await import('./submittal/index.js'));
    else if (['academy','odek','studio'].includes(view)) ({mountExtra:mount}=await import('./tools.js'));
    else ({mountSite:mount}=await import('./site/index.js'));
    if (ticket!==renderId || !session) return;
    const record=$('record');
    record.replaceChildren();
    const cleanup=mount(record,{view,state:session.state,views:session.config.views,update,navigate});
    if (typeof cleanup==='function') teardown=cleanup;
    if (focus) {
      record.focus({preventScroll:true});
      (guided && view!=='system-builder'?$('guide-panel'):record).scrollIntoView({block:'start',behavior:'instant'});
    }
  } catch {if (ticket===renderId) {notice('This view could not open. Choose another tool or reload the demo.');$('record').replaceChildren();}}
}
function navigate(name,focus=true,replace=false) {
  const view=routeName(name);
  if (!session?.config.views.includes(view)) {notice('That tool is currently closed in the public demo.');return;}
  const url=new URL(location.href);url.search='';url.searchParams.set('view',view);if (guided) url.searchParams.set('guide','1');
  history[replace?'replaceState':'pushState'](null,'',url);return show(view,focus);
}
function enableGuide() {guided=true;navigate('site',false);$('guide-panel').scrollIntoView({block:'start'});}
$('mobile-route').onchange=e=>{guided=false;navigate(e.target.value);};
$('guide').onclick=enableGuide;
$('leave-guide').onclick=()=>{guided=false;navigate(current,false,true);};
$('step-next').onclick=()=>{
  const index=steps.findIndex(s=>s[0]===current);
  if (index<0) navigate('evidence');
  else if (index<steps.length-1) navigate(steps[index+1][0]);
  else {guided=false;navigate('history',false,true);notice('Guided visit complete. Explore another tool or request company access.');}
};
$('reset').onclick=()=>{$('confirm-reset').showModal();$('keep').focus();};
$('keep').onclick=()=>$('confirm-reset').close();
$('confirm').onclick=async()=>{
  $('confirm').disabled=true;
  try {await change('/api/reset','POST',{});$('confirm-reset').close();guided=false;await navigate('site',false,true);notice('Demo reset. The original site records are ready.');}
  catch(error) {if ($('confirm-reset').open) $('confirm-reset').close();notice(error.message);}
  finally {$('confirm').disabled=false;}
};
window.onpopstate=()=>{
  if (!session) return;const params=new URLSearchParams(location.search);
  guided=params.get('guide')==='1' && session.config.guided;
  show(session.config.views.includes(routeName(params.get('view')))?routeName(params.get('view')):'site');
};
async function start(first=false) {
  $('restart').hidden=true;notice('Opening your private demo session…');
  try {
    session=await request('/api/session','POST',{});
    menu();$('reset').hidden=false;$('workbench').hidden=false;
    $('session-info').textContent='This visit lasts '+Math.ceil(session.remainingMs/60000)+' minutes. Refreshing starts a new visit. Use fictional details.';
    timer=setTimeout(()=>loseSession('Your temporary visit ended and its edits have expired.'),session.remainingMs);
    const view=first && session.config.views.includes(routeName(requested))?routeName(requested):'site';
    guided=Boolean(first && params.get('guide')==='1' && session.config.guided && steps.every(s=>session.config.views.includes(s[0])));
    await navigate(view,false,true);
  } catch(error) {loseSession(error.message || 'The demo is temporarily unavailable.');}
}
$('restart').onclick=()=>start();
start(true);
