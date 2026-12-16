import {openForm,resetApps,canOpen,hide} from './forms.js';
let openingExtra=null;
const $ = id => document.getElementById(id);
const sections = [
  ['WorkSpace',[['site','Site overview'],['history','Service history'],['package','Document package']]],
  ['Field tools',[['inspection','Semi-Annual Inspection'],['system-builder','System Builder'],['finding','Inspection finding'],['extinguishers','Fire extinguishers'],['lighting','Exit & emergency lights']]],
  ['Office tools',[['evidence','Deficiency evidence'],['quote','Repair quotation'],['drawing','Site drawing'],['studio','Drawing & pipe layouts'],['submittal','Submittal Builder']]],
  ['Technician learning',[['odek','ODEK reference'],['academy','Academy practice']]]
];
const steps = [
  ['site','Find the kitchen under Systems','The manager says the fryer moved during cleaning. Check the service notes and find Hood H-1 before opening the inspection.','Start inspection'],
  ['inspection','Inspect the installed system','Open System Builder to place a device on Hood H-1. Back in the inspection, choose a checklist result and continue to the finding.',''],
  ['finding','Record what changed','Enter your observation or use the Café example. Attach the site photograph and save the finding.',''],
  ['evidence','Check the evidence','Compare the observation with sketch E-01. Position a callout and save the review note before continuing. The sketch alone cannot establish coverage.','Review repair quote'],
  ['quote','Review the proposed scope','Compare the options and save your labor allowance before opening the package. All amounts here are fictional.','Review package'],
  ['package','Read the complete package','Review or download the watermarked sample built from this visit.','Return to site history'],
  ['history','Return to the site','Find this visit beside the earlier corrective work. The new observation stays open for review.','Finish guided visit']
];
let session=null, current='site', guided=false, teardown, timer, queue=Promise.resolve(), renderId=0;
let saveBeforeNext=null;
const params=new URLSearchParams(location.search);
const requested=params.get('view');
let tableView=requested==='extinguishers' && params.get('tab')==='form';
function notice(text='') {$('status').textContent=text;}
function loseSession(message) {
  resetApps();
  session=null;saveBeforeNext=null;renderId++;clearTimeout(timer);teardown?.();teardown=null;$('record').replaceChildren();
  delete document.body.dataset.activeView;
  for (const id of ['workbench','guide-panel','guide','reset']) $(id).hidden=true;
  if ($('confirm-reset').open) $('confirm-reset').close();
  $('session-info').textContent='Use fictional details. Demo edits are temporary.';
  $('record').removeAttribute('aria-busy');
  $('restart').hidden=false;notice(message);
}
async function request(url,method,data,token) {
  const response=await fetch(url,{method,credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});
  const result=await response.json().catch(()=>{throw new Error('The Café is temporarily unavailable. Please try again.');});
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
function nextLabel() {
  if (saveBeforeNext) return current==='quote'?'Save & review package':'Save & review quote';
  return steps.find(s=>s[0]===current)?.[3]||'';
}
function controls() {
  for (const button of $('routes').querySelectorAll('button')) {
    if (button.dataset.view===current) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  }
  $('mobile-route').value=current;
  const inBuilder=current==='system-builder';
  const index=steps.findIndex(s=>s[0]===(inBuilder?'inspection':current));
  const canGuide=session.config.guided && steps.every(s=>session.config.views.includes(s[0]));
  $('guide').textContent=index>0?'Guide from here':'Start short example';
  if(session.config.clients?.length)$('session-info').textContent=guided?'Short example with separate sample records. Open full tools to use the inspection forms.':'Fictional practice visit. Full inspection forms are in the tool menu. Refresh starts over.';
  $('guide').hidden=guided || !canGuide;$('guide-panel').hidden=!guided;
  const position=index<0?steps.findIndex(s=>s[0]==='evidence'):index;
  $('guide-panel').querySelectorAll('.visit-track li').forEach((li,n)=>li.classList.toggle('current',position===n));
  if (guided && index<0) {
    $('step-count').textContent='Guided visit · Supporting record';
    $('step-title').textContent='Review the site drawing';
    $('step-copy').textContent='Compare the recorded equipment arrangement with the inspection observation.';
    $('step-next').textContent='Return to evidence';$('step-next').hidden=false;
  }
  if (guided && index>=0) {
    $('step-count').textContent='Short example · '+(index+1)+' of '+steps.length;
    $('step-title').textContent=inBuilder?'Place a device on Hood H-1':steps[index][1];
    $('step-copy').textContent=inBuilder?'Choose a device, tap its position on the hood, then save the layout to return to the inspection.':steps[index][2];
    if (current==='inspection' && !session.config.views.includes('system-builder')) $('step-copy').textContent='Choose a checklist result for the appliance layout and continue to the finding.';
    $('step-next').textContent=nextLabel();$('step-next').hidden=!steps[index][3];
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
// Load a tool's controls and its scoped styles together. The data attributes
// let the standalone renderers reuse the sheet instead of requesting it again.
const styles=new Map();
function loadStyle(key,file) {
  if (styles.has(key)) return styles.get(key);
  const pending=new Promise((resolve,reject)=>{
    const link=document.createElement('link');
    link.rel='stylesheet';
    link.href=new URL(file,import.meta.url).href;
    link.dataset[key]='';
    link.onload=()=>resolve();
    link.onerror=()=>{
      link.remove();
      styles.delete(key);
      reject(new Error('Unable to load this tool’s styles.'));
    };
    document.head.append(link);
  });
  styles.set(key,pending);
  return pending;
}
async function styled(module,entry,key,css) {
  const [tool]=await Promise.all([module,loadStyle(key,css)]);
  return tool[entry];
}
async function show(name,focus=true) {
  if (!session) return;
  const view=routeName(name);
  if (!session.config.views.includes(view)) {notice('That tool is currently closed in the public demo.');return;}
  const ticket=++renderId;
  teardown?.();teardown=null;saveBeforeNext=null;current=view;document.body.dataset.activeView=view;
  if (!steps.some(s=>s[0]===view) && !['drawing','studio','system-builder'].includes(view)) guided=false;
  controls();notice();
  const nativeView=view==='extinguishers'&&tableView?'inventory':view;
  const extra=openingExtra;openingExtra=null;
  if (!guided && canOpen(nativeView,session)) {
    $('record').replaceChildren();
    return openForm(nativeView,session,request,(target,options)=>{
      guided=target==='guide';
      tableView=target==='inventory';
      openingExtra=options||null;
      return navigate(guided?'site':tableView?'extinguishers':target);
    },extra);
  }
  hide();
  const record=$('record');
  record.setAttribute('aria-busy','true');
  record.textContent='Opening '+$('mobile-route').selectedOptions[0].textContent+'…';
  try {
    let mount;
    if (['inspection','finding','lighting'].includes(view)) {
      mount=await styled(import('./inspection/inspection.js'),'mountInspection','cafeField','./inspection/field.css');
    }
    else if (view==='system-builder') ({mountSystemBuilder:mount}=await import('./inspection/builder/index.js'));
    else if (view==='extinguishers') {record.textContent='The full FE form is unavailable in this build.';return;}
    else if (view==='submittal') {
      mount=await styled(import('./submittal/index.js'),'mountSubmittal','cafeSubmittal','./submittal/builder.css');
    }
    else if (['academy','odek','studio'].includes(view)) ({mountExtra:mount}=await import('./tools.js'));
    else mount=await styled(import('./site/index.js'),'mountSite','cafeSiteStyle','./site/site.css');
    if (ticket!==renderId || !session) return;
    record.replaceChildren();
    const setAdvance=handler=>{
      if(ticket!==renderId || !session) return;
      saveBeforeNext=handler;
      $('step-next').textContent=nextLabel();
    };
    const cleanup=mount(record,{view,state:session.state,views:session.config.views,update,navigate,setAdvance});
    if (typeof cleanup==='function') teardown=cleanup;
    if (focus) {
      record.focus({preventScroll:true});
      (guided && view!=='system-builder'?$('guide-panel'):record).scrollIntoView({block:'start',behavior:'instant'});
    }
  } catch {
    if (ticket===renderId) {
      const retry=document.createElement('button');
      retry.type='button';retry.textContent='Retry this tool';
      retry.onclick=()=>show(view);
      record.replaceChildren('This view could not open. ',retry);
      notice('Retry this view or choose another tool. Your saved entries are still in this visit.');
    }
  } finally {
    if(ticket===renderId) record.removeAttribute('aria-busy');
  }
}
function navigate(name,focus=true,replace=false) {
  const view=routeName(name);
  if (!session?.config.views.includes(view)) {notice('That tool is currently closed in the public demo.');return;}
  const url=new URL(location.href);url.search='';url.searchParams.set('view',view);if(view==='extinguishers'&&tableView)url.searchParams.set('tab','form');if (guided) url.searchParams.set('guide','1');
  history[replace?'replaceState':'pushState'](null,'',url);return show(view,focus);
}
// Toggling guidance on the current record must not rebuild its form or lose edits.
function toggleGuide(enabled) {
  if (!session) return;
  guided=enabled;
  if(canOpen(current,session)){navigate(current);return;}
  const inVisit=current==='system-builder'||steps.some(([name])=>name===current);
  if (enabled && !inVisit) {
    navigate('site',false);
  } else {
    const url=new URL(location.href);
    if (enabled) url.searchParams.set('guide','1');
    else url.searchParams.delete('guide');
    history.replaceState(null,'',url);
    controls();
  }
  if (enabled) {
    $('guide-panel').focus({preventScroll:true});
    $('guide-panel').scrollIntoView({block:'start'});
  } else $('guide').focus({preventScroll:true});
}
$('mobile-route').onchange=e=>{guided=false;navigate(e.target.value);};
$('guide').onclick=()=>toggleGuide(true);
$('leave-guide').onclick=()=>{
  if(session?.config.clients?.length){guided=false;return navigate(canOpen(current,session)?current:'site');}
  toggleGuide(false);
};
$('step-next').onclick=()=>{
  const index=steps.findIndex(s=>s[0]===current);
  if (index<0) navigate('evidence');
  else if (index<steps.length-1) (saveBeforeNext || navigate)(steps[index+1][0]);
  else {guided=false;navigate('history',false,true);notice('Guided visit complete. Explore another tool or request company access.');}
};
$('reset').onclick=()=>{$('confirm-reset').showModal();$('keep').focus();};
$('keep').onclick=()=>$('confirm-reset').close();
$('confirm').onclick=async()=>{
  $('confirm').disabled=true;
  try {await change('/api/reset','POST',{});$('confirm-reset').close();resetApps();guided=false;tableView=false;await navigate('site',false,true);notice('Demo reset. The original site records are ready.');}
  catch(error) {if ($('confirm-reset').open) $('confirm-reset').close();notice(error.message);}
  finally {$('confirm').disabled=false;}
};
window.onpopstate=()=>{
  if (!session) return;const params=new URLSearchParams(location.search);
  tableView=params.get('tab')==='form';
  guided=params.get('guide')==='1' && session.config.guided;
  show(session.config.views.includes(routeName(params.get('view')))?routeName(params.get('view')):'site');
};
async function start(first=false) {
  $('restart').hidden=true;notice('Opening your private demo session…');
  try {
    session=await request('/api/session','POST',{});
    menu();$('reset').hidden=false;$('workbench').hidden=false;
    $('session-info').textContent=Math.ceil(session.remainingMs/60000)+'-minute visit. Use fictional details. Refresh starts over.';
    timer=setTimeout(()=>loseSession('Your temporary visit ended and its edits have expired.'),session.remainingMs);
    const view=first && session.config.views.includes(routeName(requested))?routeName(requested):'site';
    guided=Boolean(first && params.get('guide')==='1' && session.config.guided && steps.every(s=>session.config.views.includes(s[0])));
    await navigate(view,false,true);
  } catch(error) {loseSession(error.message || 'The demo is temporarily unavailable.');}
}
$('restart').onclick=()=>start();
start(true);
