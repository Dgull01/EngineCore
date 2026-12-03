import {checkBeforeLeaving, equipmentTypes, inventoryFields, conditionFields, mapPin} from './fe-components.js';

const locations = {
  front:{label:'Front entrance · Dining room',x:.13,y:.66},
  kitchen:{label:'Kitchen exit · Service corridor',x:.68,y:.36},
  rear:{label:'Rear service door',x:.89,y:.19},
  counter:{label:'Service counter · Dining room',x:.42,y:.42}
};
const seed = ['front','kitchen','rear'].map((location,index)=>({
  number:index+1,type:index===1?'WET CHEM 6L':'ABC 5#',location,observed:'',followup:'',inspected:false
}));
export {seed as cafeExtinguishers,locations as cafeExtinguisherLocations};
function element(tag,text,className) {
  const el=document.createElement(tag);
  if(text!==undefined) el.textContent=text;
  if(className) el.className=className;
  return el;
}
function button(text,className,action) {
  const el=element('button',text,className);
  el.type='button';
  el.addEventListener('click',action);
  return el;
}
function productionRows(entries) {
  return entries.map(entry=>({
    id:'cafe-fe-'+entry.number, number:entry.number, type:entry.type,
    floor:'Ground floor',location:locations[entry.location].label,needsInspection:!entry.inspected,
    conditionFound:entry.observed,remainingWork:entry.followup
  }));
}
function mapLocations(entries) {
  // At shared locations spread numbered markers so every record remains selectable.
  return entries.map(entry=>{
    const group=entries.filter(item=>item.location===entry.location);
    const index=group.findIndex(item=>item.number===entry.number);
    const {x,y}=locations[entry.location];
    return {extinguisher_id:'cafe-fe-'+entry.number, map_id:'cafe-ground', x:x+((index%2)-(Math.min(group.length,2)-1)/2)*.115, y:y+Math.floor(index/2)*.22};
  });
}
function inventoryStatus(entry) {
  if(entry.followup) return entry.inspected ? 'Follow-up recorded' : 'Pending inspection · Follow-up';
  return entry.inspected ? 'Inspection recorded' : 'Pending inspection';
}
export function mountExtinguishers(root,{state,update}) {
  if(!document.querySelector('link[data-fe-cafe]')) {
    const css=element('link'); css.rel='stylesheet';css.href=new URL('./extinguishers.css',import.meta.url).href;css.dataset.feCafe='';
    document.head.append(css);
  }
  const panel=element('section',undefined,'fe-cafe');
  let entries=structuredClone(state.feEntries || seed);
  let selected=0, busy=false, active=true;
  panel.innerHTML='<p class="fe-overline">FE Inspection · Ground floor</p><h2>Fire extinguisher inventory</h2><p>Open a numbered extinguisher to review its location and record an observation for this fictional visit.</p><div class="fe-layout"><section class="fe-map-area"><h3>Floor plan</h3><div class="fe-board" role="group" aria-label="Ground-floor plan with extinguisher locations"></div><p class="fe-note">Approximate café locations. Choose a numbered pin or its inventory entry.</p></section><section class="fe-list-area"><h3>Equipment</h3><div class="fe-list"></div><div class="fe-add-slot"></div></section></div><div class="fe-editor"></div><section class="fe-check"><h3>Check before leaving</h3><p class="fe-advice">FE Inspection checks these records for pending inspections and follow-up work.</p><ul></ul></section><p class="fe-message" role="status" aria-live="polite"></p>';
  root.replaceChildren(panel);
  const board=panel.querySelector('.fe-board'), list=panel.querySelector('.fe-list'), editor=panel.querySelector('.fe-editor'), message=panel.querySelector('.fe-message');
  board.style.backgroundImage='url("'+new URL('./plan.svg',import.meta.url).href+'")';
  function select(number, focus) {
    if(busy) return;
    selected=number;
    render();
    if(focus) editor.querySelector('h3')?.focus();
  }
  function render() {
    list.replaceChildren();board.replaceChildren();editor.replaceChildren();
    const rows=productionRows(entries), pins=mapLocations(entries);
    entries.forEach((entry,index)=>{
      const open=button('', 'fe-entry',()=>select(entry.number,true));
      open.setAttribute('aria-pressed',String(selected===entry.number));
      open.append(element('strong','FE '+entry.number+' · '+entry.type),element('span',locations[entry.location].label),element('small',inventoryStatus(entry)));
      list.append(open);
      const pin=mapPin(pins[index],rows[index],{},'cafe-fe-'+selected);
      pin.setAttribute('aria-pressed',String(selected===entry.number));
      pin.addEventListener('click',()=>select(entry.number,true));board.append(pin);
    });
    const addSlot=panel.querySelector('.fe-add-slot');
    addSlot.replaceChildren();
    if(entries.length<4) addSlot.append(button('Add extinguisher','fe-secondary',()=>select(4,true)));
    const check=checkBeforeLeaving({records:rows,maps:{mapLocations:pins}});
    const advisory=panel.querySelector('.fe-check ul');advisory.replaceChildren();
    for(const issue of check.issues) {
      const li=element('li');
      const row=rows.find(item=>item.id===issue.id);
      if(row) li.append(button(issue.label,'fe-text',()=>select(row.number,true)),document.createTextNode(' · '));
      li.append(document.createTextNode(issue.message));advisory.append(li);
    }
    if(!check.issues.length) advisory.append(element('li','No pending inspections or follow-up work in these demo records.'));
    if(!selected) return;
    const current=entries.find(entry=>entry.number===selected);
    const draft=current || {number:4,type:'ABC 5#',location:'counter',observed:'',followup:'',inspected:false};
    const title=element('h3',current?'FE '+selected+' · Extinguisher record':'Add fire extinguisher');
    title.tabIndex=-1;
    const form=element('form');
    form.innerHTML='<div class="fe-fields">'+inventoryFields+'<label>Location<select name="location" required></select></label></div>'+conditionFields+'<label class="fe-confirm"><input type="checkbox" name="confirmed"> Mark this demo unit inspected for the current visit</label><div class="fe-controls"><button type="submit" class="fe-primary">Save extinguisher</button></div><p class="fe-form-message" role="status"></p>';
    const fields=form.elements;
    fields.number.value=String(selected);fields.number.readOnly=true;
    fields.type.setAttribute('aria-label','Extinguisher type');
    fields.location.setAttribute('aria-label','Extinguisher location');
    for(const type of equipmentTypes) fields.type.add(new Option(type,type));
    for(const [key,value] of Object.entries(locations)) fields.location.add(new Option(value.label,key));
    fields.type.value=draft.type;fields.location.value=draft.location;fields.confirmed.checked=draft.inspected;
    fields.conditionFound.maxLength=240;fields.conditionFound.value=draft.observed;
    fields.remainingWork.maxLength=240;fields.remainingWork.value=draft.followup;
    const formMessage=form.querySelector('.fe-form-message');
    form.querySelector('.fe-controls').append(button('Close','fe-secondary',()=>{selected=0;render();list.querySelector('button')?.focus();}));
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(busy) return;
      const observed=fields.conditionFound.value.trim();
      if(fields.confirmed.checked && !observed) {
        formMessage.textContent='Add the observed condition before confirming this demo inspection.';
        fields.conditionFound.focus();return;
      }
      const next=entries.filter(entry=>entry.number!==selected);
      next.push({number:selected,type:fields.type.value,location:fields.location.value,observed,followup:fields.remainingWork.value.trim(),inspected:fields.confirmed.checked});
      next.sort((a,b)=>a.number-b.number);
      const number=selected;
      busy=true;
      for(const control of panel.querySelectorAll('button,input,textarea,select')) control.disabled=true;
      formMessage.textContent='Saving…';
      try {
        const saved=await update({feEntries:next});
        if(!active) return;
        entries=structuredClone(saved?.feEntries || next);render();
        const feedback='FE '+number+' saved to your demo session.';
        editor.querySelector('.fe-form-message').textContent=feedback;
        editor.querySelector('h3').focus({preventScroll:true});
        message.textContent='';
      } catch(error) {
        if(active) {
          for(const control of panel.querySelectorAll('button,input,textarea,select')) control.disabled=false;
          formMessage.textContent=error.message || 'Could not save the record. Try again.';
        }
      } finally { busy=false; }
    });
    editor.append(title,form);
  }
  render();
  return ()=>{active=false;};
}
