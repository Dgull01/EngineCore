import {escapeHtml, findingFields, itemMarkup, sections, sourceRecord, title} from './native-semiannual.js';
import {mountLighting} from './lighting.js';
import {builderSummary} from './builder/seed.js';

const record = Object.freeze({
  site: 'EngineCore Café', customer: 'Ember Table Hospitality',
  address: '42 Ember Lane, Hearthfield, IL', system: 'ANSUL R-102',
  location: 'Commercial kitchen · Hood H-1', component: 'Fryer F-1'
});
const condition = 'Fryer F-1 sits to the right of the position recorded on the Café equipment layout.';
const correction = 'Compare the current appliance position with the approved system design and document the coverage review.';
const items = new Map(sections.flatMap(section => section.items.map(item => [item.id,item])));
const html = escapeHtml;
const fixedPhoto = '/showcase/site/kitchen.webp';
const styles = new URL('./field.css',import.meta.url).href;

function loadStyles() {
  if (document.head.querySelector('link[data-cafe-field]')) return;
  const sheet = document.createElement('link');
  sheet.rel = 'stylesheet';
  sheet.href = styles;
  sheet.dataset.cafeField = '';
  document.head.append(sheet);
}
function header(heading, small) {
  return '<header class="cafe-field-heading"><div><p class="cafe-field-label">Semi-Annual Inspection</p><h2>' +
    html(heading) + '</h2></div><span>' + html(small) + '</span></header>';
}
function siteStrip() {
  return '<dl class="cafe-field-identity">' +
    [['Customer & site',record.site,record.customer],['Service address',record.address,'Fictional location'],['Installed system',record.system,record.location]]
      .map(([label,value,extra])=>'<div><dt>'+html(label)+'</dt><dd>'+html(value)+'<small>'+html(extra)+'</small></dd></div>').join('') + '</dl>';
}

export function mountInspection(root, context) {
  loadStyles();
  const host = document.createElement('section');
  host.className = 'cafe-field-module';
  root.replaceChildren(host);
  if (context.view === 'lighting') return mountLighting(host,context);
  if (context.view === 'finding') return mountFinding(host,context);
  return mountChecklist(host, context);
}

function builderEntry(state) {
  const {placed,unplaced} = builderSummary(state);
  return '<section class="inspection-builder" aria-labelledby="inspection-builder-title"><div>' +
    '<h3 id="inspection-builder-title">System Builder</h3><p>Choose a nozzle, fusible link or firestat and tap its position on the hood drawing.</p>' +
    '<button class="cafe-field-primary" type="button" data-open-system-builder>Open System Builder</button></div>' +
    '<figure><div data-builder-preview></div><figcaption>Hood H-1 · ' +
    placed+' placed · '+unplaced+' awaiting placement</figcaption></figure></section>';
}

function mountChecklist(host, {state,views,update,navigate}) {
  const hasBuilder=!views || views.includes('system-builder');
  const answers = {...state.inspection?.answers};
  const savedItems = () => [...items.keys()].filter(id => answers[id]).length;
  host.innerHTML = header('Kitchen suppression inspection','Field record · Café H-1') + siteStrip() +
    (hasBuilder?builderEntry(state):'') +
    '<section class="cafe-field-panel"><h3>'+html(title)+'</h3>' +
    '<p class="cafe-field-hint">Choose a result on the technician’s checklist. The Café’s prior layout places fryer F-1 under Hood H-1. On this visit the fryer has moved to the right.</p>' +
    '<div class="cafe-field-checks"></div><p class="cafe-field-source">Checklist reference · '+html(sourceRecord.manufacturer)+' '+html(sourceRecord.document)+' · Rev. '+html(sourceRecord.revision)+'</p></section>' +
    '<div class="cafe-field-actions"><span aria-live="polite" data-count></span><button class="cafe-field-primary" type="button" data-next>Continue to finding</button></div><p role="status" class="cafe-field-status"></p>';
  const checks = host.querySelector('.cafe-field-checks');
  const preview = host.querySelector('[data-builder-preview]');
  if (preview) {
    import('./builder/preview.js').then(({renderSystemPreview})=>{
      if (preview.isConnected) renderSystemPreview(preview,state);
    }).catch(()=>{preview.textContent='Open System Builder to view the hood drawing.';});
  }
  checks.innerHTML = sections.map(section=>'<details '+(section.id==='configuration'?'open':'')+'><summary>'+html(section.title)+'</summary>'+
    section.items.map(item=>itemMarkup(item,{status:answers[item.id]},Boolean(state.finding?.observedCondition))).join('')+'</details>').join('');
  const count = host.querySelector('[data-count]');
  const refreshCount = () => { count.textContent = savedItems() + ' of ' + items.size + ' results entered'; };
  refreshCount();
  let saving = false;
  host.addEventListener('click', async event=>{
    const row = event.target.closest('[data-oim-item]');
    const button = event.target.closest('button');
    if (!button || saving) return;
    if (row && button.hasAttribute('data-oim-status')) {
      const id = row.dataset.oimItem;
      answers[id] = button.dataset.oimStatus;
      const template = document.createElement('template');
      template.innerHTML = itemMarkup(items.get(id),{status:answers[id]},Boolean(state.finding?.observedCondition));
      const revised = template.content.firstElementChild;
      row.replaceWith(revised);
      revised.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      refreshCount();
    }
    if (button.matches('[data-next],[data-oim-create-finding],[data-open-system-builder]')) {
      saving = true;
      button.disabled = true;
      try {
        const openingBuilder=button.hasAttribute('data-open-system-builder');
        if (!openingBuilder || itemsChanged()) await update({inspection:{answers,saved:true}});
        navigate(openingBuilder?'system-builder':'finding');
      } catch {
        host.querySelector('[role=status]').textContent = 'The checklist could not be saved. Try again.';
      } finally {saving = false;button.disabled = false;}
    }
  });
  function itemsChanged() {
    return [...items.keys()].some(id=>answers[id]!==state.inspection?.answers?.[id]);
  }
}

function mountFinding(host, {state,update,navigate}) {
  const draft = state.finding || {};
  host.innerHTML = header('Document the finding',record.system + ' · Hood H-1') +
    '<div class="cafe-field-finding"><section class="cafe-field-panel"><p class="cafe-field-label">Field observation</p><h3>Fryer F-1 · Appliance position</h3>' +
    '<p class="cafe-field-hint">The previous site layout and the current equipment position differ. Record what changed so the office can review the design.</p>' +
    '<button class="cafe-field-secondary" type="button" data-sample>Use the Café observation</button>' +
    '<form class="cafe-field-form">'+findingFields(draft)+
    '<label>Field measurement <small>optional</small><input name="measurement" maxlength="100" placeholder="e.g. 4 in right of the recorded position"></label>' +
    '<div class="cafe-field-actions"><button class="cafe-field-secondary" type="button" data-checklist>Back to checklist</button><button class="cafe-field-primary" type="submit">Save finding &amp; open evidence</button></div><p role="status" class="cafe-field-status"></p></form></section>' +
    '<figure class="cafe-field-media"><img src="'+fixedPhoto+'" alt="Illustrative Café fryer beneath the commercial kitchen hood"><figcaption><strong>Café kitchen</strong><span>Fictional site photograph · H-1 / F-1</span><label><input type="checkbox" data-photo> Attach this photo to the finding</label></figcaption></figure></div>';
  const form = host.querySelector('form');
  const observed = form.querySelector('[data-finding-field="observedCondition"]');
  const recommended = form.querySelector('[data-finding-field="correctiveAction"]');
  const measurement = form.elements.measurement;
  const photo = host.querySelector('[data-photo]');
  observed.required = true;
  observed.maxLength = recommended.maxLength = 600;
  measurement.value = String(draft.measurement || '');
  photo.checked = draft.photo === true;
  host.querySelector('[data-checklist]').onclick = () => navigate('inspection');
  host.querySelector('[data-sample]').onclick = () => {
    if (!observed.value.trim()) observed.value = condition;
    if (!recommended.value.trim()) recommended.value = correction;
    observed.focus();
  };
  form.onsubmit = async event => {
    event.preventDefault();
    const normalized = observed.value.trim();
    if (!normalized) { observed.focus(); return; }
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    try {
      await update({inspection:{answers:{...state.inspection?.answers},saved:true},finding:{
        observedCondition:normalized, measurement:measurement.value.trim(),
        component:record.component, location:record.location,
        classification:'Deficiency', correctiveAction:recommended.value.trim(), photo:photo.checked, status:'Open'
      }});
      navigate('evidence');
    } catch {
      form.querySelector('[role=status]').textContent = 'Your finding could not be saved. Try again.';
    } finally { button.disabled = false; }
  };
}
