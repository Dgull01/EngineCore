import {escapeHtml as esc} from './native-semiannual.js';
import {bind,fixtureFields,testFields,watchFieldViewport} from './native-lighting.js';

export const cafeFixtures = [
  {tag:'L1',fixtureType:'exit_sign',location:'Lobby entrance',make:'Lithonia Lighting'},
  {tag:'L2',fixtureType:'emergency_light',location:'Kitchen corridor',make:'Dual-Lite'},
  {tag:'L3',fixtureType:'combined',location:'Rear exit',make:'Sure-Lites'}
];
const typeName = {exit_sign:'Exit sign',emergency_light:'Emergency light',combined:'Combination light / exit sign',other:'Other lighting'};
const resultName = {pass:'Pass',fail:'Fail',not_applicable:'Not applicable',not_tested:'Not tested'};
const fields = ['fixtureType','location','make','inspectionType','visualResult','functionResult','durationResult','durationSeconds','measurementMethod','deficiency'];
const newFixture = () => ({fixtureType:'exit_sign',location:'',make:'',inspectionType:'',visualResult:'not_tested',functionResult:'not_tested',durationResult:'not_tested',durationSeconds:'',measurementMethod:'',deficiency:''});
const limit = 8;

export function mountLighting(host,{state,update,navigate}) {
  let rows = (state.lighting?.fixtures || cafeFixtures).map(r=>({...newFixture(),...r}));
  let selected = null, editing = false, pending = false, formAbort;
  const lifetime = new AbortController();
  const context = {user:{company_id:'fictional',id:'visitor'},inspection:{id:'cafe-lighting',workspace_site_id:'cafe'}};
  host.innerHTML = '<div class="lighting-home"></div><dialog class="cafe-lighting-field" aria-label="Lighting Field Mode"></dialog>';
  const home = host.querySelector('.lighting-home'), dialog = host.querySelector('dialog');
  const layer = document.createElement('div');
  layer.className = 'cafe-lighting-layer';
  home.append(layer);
  const viewport = watchFieldViewport(()=>dialog.open,lifetime.signal);
  const fieldButton = () => '<button class="cafe-field-secondary" type="button" data-field-mode aria-pressed="'+dialog.open+'">'+(dialog.open?'Exit Field Mode':'Enter Field Mode')+'</button>';
  function renderInventory(message='') {
    editing = false;
    formAbort?.abort();
    layer.innerHTML = '<header class="cafe-field-heading"><div><p class="cafe-field-label">FE Inspection · EngineCore Café</p><h2>Emergency &amp; exit lighting</h2></div>'+fieldButton()+'</header>'+
      '<div class="cafe-field-actions"><span>'+rows.length+' fixtures · Ground floor</span><button type="button" class="cafe-field-primary" data-add '+(rows.length>=limit?'disabled':'')+'>Add light / exit sign</button></div>'+
      (rows.length>=limit?'<p class="cafe-field-hint">This session holds eight fixtures. You can continue editing the inventory.</p>':'') +
      '<ul class="cafe-fixture-list">'+rows.map((r,index)=>'<li><button type="button" data-row="'+index+'"><span class="cafe-fixture-id">'+esc(r.tag)+'</span><span><strong>'+esc(r.location)+'</strong><small>'+esc(typeName[r.fixtureType] || 'Lighting fixture')+' · '+esc(r.make || 'Manufacturer unrecorded')+'</small></span><span class="cafe-fixture-result">'+(r.inspectionType?esc(resultName[r.functionResult]) : 'Open fixture')+' ›</span></button></li>').join('')+'</ul>'+
      '<p role="status" class="cafe-field-status"></p><button type="button" class="cafe-field-secondary" data-site>Return to site</button>';
    layer.querySelector('[role=status]').textContent=message;
  }
  function renderForm(index,message='') {
    formAbort?.abort();
    formAbort = new AbortController();
    selected = index; editing = true;
    const row = rows[index] || {...newFixture(),tag:'L'+(rows.length+1)};
    layer.innerHTML = '<header class="cafe-field-heading"><div><p class="cafe-field-label">Lighting record · '+esc(row.tag)+'</p><h2>'+(index<rows.length?'Edit lighting fixture':'Add emergency / exit light')+'</h2></div>'+fieldButton()+'</header>'+
      '<form class="cafe-field-form cafe-field-panel" data-lighting-form><div class="cafe-fixture-fields">'+fixtureFields+'</div>'+
      '<details class="cafe-lighting-tests" '+(row.inspectionType?'open':'')+'><summary>Visit test results</summary><label>Inspection type<select name="inspectionType"><option value="">Inventory entry only</option><option value="recurring">Recurring monthly</option><option value="annual">Annual battery test</option></select></label><div data-results hidden>'+testFields+'</div></details>'+
      '<div class="cafe-field-actions"><button type="button" class="cafe-field-secondary" data-inventory>Back to inventory</button><button class="cafe-field-secondary" type="submit" value="next" '+(rows.length>=limit && index===rows.length-1?'hidden':'')+'>'+(index+1<rows.length?'Save &amp; next fixture':'Save &amp; add similar')+'</button><button class="cafe-field-primary" type="submit" value="save">Save fixture</button></div><p role="status" class="cafe-field-status"></p></form>';
    const form = layer.querySelector('form');
    // The public subset captures physical label and location; private serials and files are excluded.
    form.elements.fixtureType.querySelector('option[value=other]')?.remove();
    for (const name of fields) form.elements[name].value = row[name] || '';
    const unusedNotes = form.elements.testNotes;
    unusedNotes?.closest('label').remove();
    form.elements.location.maxLength=100;
    form.elements.location.required=true;
    form.elements.make.maxLength=100;
    form.elements.deficiency.maxLength=300;
    form.elements.measurementMethod.maxLength=100;
    const setTest = () => {
      const active = Boolean(form.elements.inspectionType.value);
      const resultPanel = form.querySelector('[data-results]');
      resultPanel.hidden = !active;
      for (const child of resultPanel.querySelectorAll('input,textarea,select')) child.disabled = !active;
      form.elements.measurementMethod.required = active && Boolean(form.elements.durationSeconds.value);
    };
    form.elements.inspectionType.onchange = setTest;
    form.elements.durationSeconds.oninput = setTest;
    setTest();
    form.querySelector('[role=status]').textContent = message;
    bind(form.elements.make,{context:()=>context,siteMakes:()=>rows.map(r=>r.make),signal:formAbort.signal});
    form.onsubmit=async event => {
      event.preventDefault();
      if (pending || !form.reportValidity()) return;
      pending = true;
      const indexAtSave = selected, isNext = event.submitter?.value==='next';
      const next = {...newFixture(),tag:row.tag};
      for (const name of fields) if (!form.elements[name].disabled) next[name] = form.elements[name].value.trim();
      if (!next.location) { pending=false;form.elements.location.focus();return; }
      const revised = rows.slice();
      revised[indexAtSave] = next;
      for (const control of form.querySelectorAll('button')) control.disabled = true;
      try {
        await update({lighting:{fixtures:revised}});
        rows = revised;
        const notice=next.tag+' saved to the Café inventory.';
        if (isNext && indexAtSave+1<rows.length) {
          renderForm(indexAtSave+1,notice);
          layer.querySelector('[name=location]').focus();
        } else if (isNext && rows.length<limit) {
          renderForm(rows.length,notice);
          const blank = layer.querySelector('form');
          blank.elements.fixtureType.value = next.fixtureType;
          blank.elements.make.value = next.make;
          blank.elements.location.focus();
        } else {
          renderInventory(notice);
          layer.querySelector('[data-row="'+indexAtSave+'"]')?.focus();
        }
      } catch {
        form.querySelector('[role=status]').textContent='The fixture could not be saved. Try again.';
        for (const control of form.querySelectorAll('button')) control.disabled = false;
      } finally { pending=false; }
    };
  }
  function fieldMode(enabled) {
    if (enabled) {
      dialog.append(layer);
      dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
      home.append(layer);
    }
    viewport();
    const button=layer.querySelector('[data-field-mode]');
    if (button) {
      button.textContent = enabled?'Exit Field Mode':'Enter Field Mode';
      button.setAttribute('aria-pressed',String(enabled));
      button.focus({preventScroll:true});
    }
  }
  dialog.addEventListener('cancel',event=>{event.preventDefault();fieldMode(false);});
  layer.addEventListener('click',event=>{
    const button = event.target.closest('button');
    if(!button || pending) return;
    if (button.hasAttribute('data-field-mode')) fieldMode(!dialog.open);
    if (button.hasAttribute('data-site')) {if (dialog.open)fieldMode(false);navigate('site');}
    if (button.hasAttribute('data-inventory') && editing) {
      renderInventory();
      (layer.querySelector('[data-row="'+selected+'"]') || layer.querySelector('[data-add]'))?.focus();
    }
    if (button.hasAttribute('data-add') && rows.length<limit) renderForm(rows.length);
    if (button.hasAttribute('data-row')) renderForm(Number(button.dataset.row));
  });
  renderInventory();
  return () => {
    formAbort?.abort();
    lifetime.abort();
    if(dialog.open) dialog.close();
    viewport();
  };
}
