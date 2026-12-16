// The broker keeps a maximum of three application instances in this visit.
// One MessagePort per opaque frame. No child receives a token, storage handle,
// parent DOM, transferable URL, customer data or any way to make requests.
const el=id=>document.getElementById(id);
const keyFor={site:'ws',extinguishers:'fe',inventory:'fe',lighting:'fe',inspection:'sa','system-builder':'sa'};
const titles={ws:'WorkSpace · Sites',fe:'Fire Extinguisher & Emergency Lighting Inspection',sa:'Semi-Annual Inspection'};
const labels={site:'WorkSpace · Sites',extinguishers:'FE floor map',inventory:'FE inspection form',lighting:'Emergency lighting',inspection:'Semi-Annual Inspection','system-builder':'System Builder'};
const frames=new Map(),records=new Map(),drafts=new Map();
let showView,visit=null,selected=null,navId=0;
function hide(){
  navId++;selected=null;el('apps').hidden=true;document.body.classList.remove('in-app');
  if(el('app-options').open)el('app-options').close();
  for(const item of frames.values()){item.frame.hidden=true;item.port?.postMessage({kind:'hidden'});}
}
function resetApps(){
 hide();visit=null;records.clear();drafts.clear();
 for(const item of frames.values()){clearTimeout(item.timer);item.port?.close();item.frame.remove();}
 frames.clear();
}
function canOpen(view,s){
 const key=keyFor[view];return !!(key && s?.config.clients?.includes(key) && s.config.views.includes(view==='inventory'?'extinguishers':view));
}
const node=(tag,copy)=>{const n=document.createElement(tag);n.textContent=copy;return n};
const button=(label,fn)=>{const b=node('button',label);b.type='button';b.onclick=fn;return b};
function displayDialog(title,description){
 el('app-heading').textContent=title;el('app-disclosure').textContent=description;
 const host=el('app-choices');host.replaceChildren();
 if(!el('app-options').open)el('app-options').showModal();
 return host;
}
function go(view,extra){
 if(!visit)return;
 if(el('app-options').open)el('app-options').close();
 showView(view,extra);
}
function showMore(){
 const host=displayDialog('More in the Café','Practice at one fictional site. Refreshing, resetting or ending your 30-minute visit clears your changes. Live AI, uploads, signatures, filing and the separate piping workspace are off.');
 for(const [key,name] of Object.entries(labels))if(canOpen(key,visit))host.append(button(name,()=>go(key)));
 host.append(node('h3','Short guided examples'));
 host.append(node('p','These smaller exercises use their own sample fields, separate from your inspection drafts.'));
 for (const [key,name] of [['guide','Seven-step service visit'],['evidence','Deficiency evidence'],['quote','Repair quote'],['package','Example report package'],['submittal','Submittal Builder'],['odek','ODEK reference'],['academy','Academy practice'],['studio','Drawing & pipe layouts']])
 if(key==='guide'?visit.config.guided:visit.config.views.includes(key))host.append(button(name,()=>go(key)));
 const link=node('a','Hosting & services ↗');link.href='https://enginecore.org/costs.html';link.target='_blank';link.rel='noopener noreferrer';host.append(link);
}
function remember(key,input,updated=false){
 if(!input||typeof input.title!=='string'||!Array.isArray(input.rows)||!Array.isArray(input.counts))return;
 const safe=x=>String(x??'').slice(0,320);
 const prior=drafts.get(input.id)?.record;
 records.set(key,{id:safe(input.id),scope:safe(input.scope),title:safe(input.title),job:safe(input.job),updated:updated||prior?.updated||false,
  counts:input.counts.slice(0,6).map(safe),rows:input.rows.slice(0,160).filter(Array.isArray).map(([a,b])=>[safe(a),safe(b)])});
 if(key!=='ws'&&input.id&&records.get(key).updated&&drafts.size<25)drafts.set(input.id,{key,record:records.get(key)});
 const ws=frames.get('ws');
 if(key!=='ws'&&ws?.port)ws.port.postMessage({kind:'history',key,record:records.get(key)});
}
function review(which){
 const host=displayDialog(which?'Demo draft review':'This visit','Fictional site · Temporary draft summary. No records are filed or sent. Refreshing or resetting clears the visit.');
 const order=which?[which]:['fe','sa','ws'];
 for(const key of order){
  const rec=records.get(key),view=key==='fe'?'inventory':key==='sa'?'inspection':'site';
  if(!canOpen(view,visit))continue;
  const part=node('section','');part.className='app-summary';
  part.append(node('h3',titles[key]));
  if(rec){
   part.append(node('p',[rec.job,rec.updated?'Edited in this visit':'Sample data',...rec.counts].filter(Boolean).join(' · ')));
   if(rec.rows.length){
    const list=node('dl','');for(const [k,v] of rec.rows){list.append(node('dt',k),node('dd',v||'—'));}
    part.append(list);
   }
  }else part.append(node('p','Ready to explore'));
  const target=rec?.scope==='lighting'?'lighting':view;
  part.append(button('Open '+labels[target],()=>go(target)));
  if(key!=='ws'){
   const link=node('a','View sample PDF ↗');
   link.href='/showcase/samples/example-'+key+'.pdf';link.target='_blank';link.rel='noopener noreferrer';part.append(link);
   part.append(node('p','The sample PDF shows the original Café example. Edits from this visit appear only in the draft above.'));
  }
  host.append(part);
 }
}
function onEvent(key,item,data){
 if(visit!==item.session||frames.get(key)!==item||!data)return;
 const visible=selected===key;
 if(['saved','review','initialized'].includes(data.kind))remember(key,data.summary,data.kind==='saved');
 if(data.kind==='ready')clearTimeout(item.timer);
 if(!visible)return;
 if(data.kind==='open'&&(Object.hasOwn(labels,data.view)?canOpen(data.view,visit):['evidence','odek','submittal'].includes(data.view)&&visit.config.views.includes(data.view)))go(data.view,data.extra);
 if(data.kind==='initialized')item.frame.dataset.ready='true';
 if(data.kind==='saved')el('visit-context').textContent='Draft updated · In this tab only';
 if(data.kind==='review')review(key);
}
async function openForm(view,session,request,navigate,extra){
 const key=keyFor[view],ticket=++navId;
 selected=key;visit=session;showView=navigate;
 el('apps').hidden=false;document.body.classList.add('in-app');
 for(const b of document.querySelectorAll('[data-go]')){
  b.hidden=!canOpen(b.dataset.go,session);
  b.setAttribute('aria-pressed',String(b.dataset.go===view));
 }
 for(const old of frames.values())old.frame.hidden=true;
 el('visit-context').textContent=key==='ws'?'Sites only · Fictional records':'Fictional draft · No signing or filing';
 const opening=el('app-opening');opening.hidden=false;opening.textContent='Opening '+titles[key]+'…';
 try{
  let item=frames.get(key);
  const activate=()=>({kind:'cafe:open',view,extra,drafts:[...drafts.values()]});
  if(!item){
   const {html}=await request('/api/forms/'+key,'GET',undefined,session.token);
   if(ticket!==navId||visit!==session)return;
   const frame=node('iframe','');frame.title=titles[key]+' · fictional practice data';
   frame.setAttribute('sandbox','allow-scripts allow-forms allow-modals');frame.referrerPolicy='no-referrer';
   const channel=new MessageChannel();item={frame,session,port:channel.port1};frames.set(key,item);
   item.port.onmessage=e=>onEvent(key,item,e.data);
   frame.addEventListener('load',()=>{
     if(visit===session&&frames.get(key)===item){
      frame.contentWindow.postMessage(activate(),'*',[channel.port2]);
      if(selected===key)opening.hidden=true;
     }
   },{once:true});
   item.timer=setTimeout(()=>{
     if(frames.get(key)!==item||session!==visit)return;
     frames.delete(key);item.port.close();item.frame.remove();
     if(key===selected){
      opening.hidden=false;
      opening.replaceChildren(node('span','This screen could not finish opening.'),button('Try again',()=>go(view)));
     }
   },16000);
   frame.srcdoc=html;
   el('app-pages').append(frame);
  }else{
   item.frame.hidden=false;opening.hidden=true;item.port.postMessage(activate());
  }
  window.scrollTo(0,0);
 }catch(error){
   if(ticket!==navId||visit!==session)return;
   opening.replaceChildren(node('span',error.message||'This practice form is temporarily unavailable.'),button('Try again',()=>go(view)));
 }
}
for(const button of document.querySelectorAll('#app-head [data-go]'))button.onclick=()=>go(button.dataset.go);
el('app-activity').onclick=()=>review();
el('app-menu').onclick=showMore;
el('app-reset').onclick=()=>{el('confirm-reset').showModal();el('keep').focus()};
export {openForm,resetApps,canOpen,hide};
