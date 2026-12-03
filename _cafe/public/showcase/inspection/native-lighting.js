// Public FEInspection fixture fields, manufacturer autocomplete and Field Mode viewport.
export const fixtureFields="<label>Fixture type<select name=\"fixtureType\" required><option value=\"emergency_light\">Emergency light</option><option value=\"exit_sign\">Exit sign</option><option value=\"combined\">Combination light / exit sign</option><option value=\"other\">Other — please specify</option></select></label><label>Location description<input name=\"location\" enterkeyhint=\"next\" maxlength=\"500\" placeholder=\"Example: Main entrance, above the north door\"></label><div class=\"lighting-make-search\" data-make-search><label for=\"lightingMake\">Manufacturer</label><input id=\"lightingMake\" name=\"make\" maxlength=\"160\" role=\"combobox\" aria-autocomplete=\"list\" aria-controls=\"lightingMakeMatches\" aria-expanded=\"false\" autocomplete=\"off\" spellcheck=\"false\" placeholder=\"Type 3 letters or an exact short name\"><ul id=\"lightingMakeMatches\" role=\"listbox\" aria-label=\"Manufacturer choices\" hidden></ul><span role=\"status\" class=\"lighting-make-spoken\"></span></div>";
export const testFields="<div class=\"form-grid three\"><label>Visual result<select name=\"visualResult\"><option value=\"not_tested\">Not tested</option><option value=\"pass\">Pass</option><option value=\"fail\">Fail</option><option value=\"not_applicable\">Not applicable</option></select></label><label>Function result<select name=\"functionResult\"><option value=\"not_tested\">Not tested</option><option value=\"pass\">Pass</option><option value=\"fail\">Fail</option><option value=\"not_applicable\">Not applicable</option></select></label><label>Duration result<select name=\"durationResult\"><option value=\"not_tested\">Not tested</option><option value=\"pass\">Pass</option><option value=\"fail\">Fail</option><option value=\"not_applicable\">Not applicable</option></select></label><label>Duration (seconds)<input name=\"durationSeconds\" type=\"number\" min=\"1\" max=\"86400\" step=\"1\" inputmode=\"numeric\" placeholder=\"Optional\"></label><label class=\"span-two\">Test method<input name=\"measurementMethod\" maxlength=\"160\" placeholder=\"Required only when duration is recorded\"></label></div><label>Test notes<textarea name=\"testNotes\" rows=\"2\" maxlength=\"4000\"></textarea></label><label>Deficiency / follow-up<textarea name=\"deficiency\" rows=\"2\" maxlength=\"4000\"></textarea></label>";
  const unknown='Unknown', unreadable='Identification label missing or unreadable';
  const normalize=value=>String(value??'').normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'');
  const terms=value=>({full:normalize(value),words:String(value).split(/[\s-]+/).map(normalize).filter(Boolean)});
  const isName=value=>typeof value==='string' && value.trim() && value.length<=160 && value!==unknown && value!==unreadable;
  function entry(label,aliases=[],parent='',note=''){
    return {label,name:terms(label),aliases:aliases.map(terms),parent,note,family:normalize(parent)};
  }
  function compile(data){
    return data.brands.map(brand=>entry(brand.label,brand.aliases,brand.parent,brand.note));
  }
  // One insertion, deletion, substitution or adjacent transposition against a word prefix.
  function near(query,target){
    let i=0;
    while(i<query.length && query[i]===target[i])i++;
    if(i===query.length)return true;
    const rest=query.slice(i+1);
    if(target.length>=query.length && target.startsWith(rest,i+1))return true;
    if(target.startsWith(rest,i) || target.startsWith(query.slice(i),i+1))return true;
    return i+1<query.length && query[i]===target[i+1] && query[i+1]===target[i] && target.startsWith(query.slice(i+2),i+2);
  }
  function relevance(row,q){
    if(row.name.full===q)return 0;
    if(row.aliases.some(t=>t.full===q))return 1;
    if(q.length<3)return Infinity;
    if(row.name.full.startsWith(q))return 2;
    if(row.aliases.some(t=>t.full.startsWith(q)))return 3;
    if(row.name.full.includes(q))return 4;
    if(row.aliases.some(t=>t.full.includes(q)))return 5;
    if(row.family.startsWith(q))return 6;
    if(q.length>=4 && [row.name,...row.aliases].some(t=>[t.full,...t.words].some(word=>near(q,word))))return 7;
    return Infinity;
  }
  function historyNames(siteNames=[],recent=[],site=''){
    const local=new Map(),last=new Map(),custom=new Map();
    function remember(name){if(!isName(name))return '';const k=normalize(name);if(k&&!custom.has(k))custom.set(k,name);return k;}
    for(const name of siteNames){const k=remember(name);if(k)local.set(k,(local.get(k)||0)+1);}
    for(const [i,row] of recent.entries()){
      const k=remember(row?.label);if(!k)continue;
      if(row.site===site&&!local.has(k))local.set(k,1);
      if(!last.has(k))last.set(k,i);
    }
    return {local,last,custom};
  }
  function search(index,query,usage=historyNames(),limit=6){
    const q=normalize(query);if(!q||q.length>160)return [];
    const records=new Map(index.map(row=>[row.name.full,row]));
    for(const [key,label] of usage.custom)if(!records.has(key))records.set(key,entry(label));
    return [...records.values()].map(row=>({row,rank:relevance(row,q)})).filter(m=>Number.isFinite(m.rank))
      .sort((a,b)=>a.rank-b.rank || (usage.local.get(b.row.name.full)||0)-(usage.local.get(a.row.name.full)||0) ||
        (usage.last.get(a.row.name.full)??1000)-(usage.last.get(b.row.name.full)??1000) || a.row.label.localeCompare(b.row.label))
      .slice(0,limit).map(({row})=>row);
  }
  function identity(context){
    const c=context?.(),company=c?.user?.company_id,user=c?.user?.id,inspection=c?.inspection;
    if(!company||!user||!inspection?.id)return null;
    return {key:'lighting-make-recent:'+company+':'+user,site:inspection.workspace_site_id||inspection.id,inspection:inspection.id};
  }

const index = compile({brands:[{"label":"Philips Bodine","source":"philipsBodine","note":"Historical label"},{"label":"Hubbell Lighting","source":"hubbell","aliases":["Hubbell"],"note":"Historical portfolio"},{"label":"Cooper Lighting","source":"cooper","aliases":["Cooper Lighting LLC"],"note":"Historical label"},{"label":"Lightolier","source":"lightolier","parent":"Signify"},{"label":"SATCO","source":"satco","aliases":["Satco Products"]},{"label":"NUVO","source":"satco","parent":"SATCO","aliases":["Nuvo Lighting"]},{"label":"ABB","source":"abb"},{"label":"Thomas & Betts","source":"abb","parent":"ABB","aliases":["T&B","Thomas and Betts"],"note":"Historical name"},{"label":"Emergi-Lite","source":"abb","parent":"ABB","aliases":["Emergi Lite","EmergiLite"]},{"label":"LightAlarms","source":"abb","parent":"ABB","aliases":["Light Alarms"]},{"label":"Ready-Lite","source":"abb","parent":"ABB","aliases":["Ready Lite"]},{"label":"Lumacell","source":"abb","parent":"ABB"},{"label":"Kaufel","source":"abb","parent":"ABB","aliases":["Kaufel Lighting"]},{"label":"Stanilite","source":"abb","parent":"ABB"},{"label":"VanLien","source":"abb","parent":"ABB","aliases":["Van Lien"]},{"label":"Existalite","source":"thomas","note":"Historical portfolio"},{"label":"Acuity Brands Lighting","source":"acuity","aliases":["Acuity Brands","ABL"]},{"label":"Lithonia Lighting","source":"acuity","parent":"Acuity Brands Lighting","aliases":["Lithonia"]},{"label":"Holophane","source":"acuity","parent":"Acuity Brands Lighting"},{"label":"IOTA","source":"acuity","parent":"Acuity Brands Lighting","aliases":["IOTA Engineering"]},{"label":"Power Sentry","source":"powerSentry","parent":"Acuity Brands Lighting","aliases":["PowerSentry"]},{"label":"Bodine","source":"bodine","parent":"Signify","aliases":["Bodine Emergency Lighting"]},{"label":"The Bodine Company","source":"bodineHistory","aliases":["Bodine Company"],"note":"Historical name"},{"label":"Chloride","source":"chloride","parent":"Signify","aliases":["Chloride Systems"]},{"label":"Cooper Lighting Solutions","source":"sureLites"},{"label":"Sure-Lites","source":"sureLites","parent":"Cooper Lighting Solutions","aliases":["Sure Lites","Surelites"]},{"label":"AtLite","source":"atLite","parent":"Cooper Lighting Solutions","aliases":["At Lite"]},{"label":"Dual-Lite","source":"current","parent":"Current","aliases":["Dual Lite","Dualite"]},{"label":"Compass","source":"current","parent":"Current","aliases":["Compass Lighting"]},{"label":"Lumination","source":"lumination","parent":"Current"},{"label":"Exitronix","source":"barron","parent":"Barron Lighting Group"},{"label":"Barron Lighting Group","source":"barron","aliases":["Barron Lighting"]},{"label":"Eaton","source":"eaton"},{"label":"Eaton CEAG","source":"eaton","parent":"Eaton","aliases":["CEAG"]},{"label":"Eaton Crompton","source":"eaton","parent":"Eaton","aliases":["Crompton"]},{"label":"Eaton JSB","source":"eaton","parent":"Eaton","aliases":["JSB"]},{"label":"Eaton Luminox","source":"eaton","parent":"Eaton","aliases":["Luminox"]},{"label":"Beghelli","source":"beghelli","parent":"GEWISS","aliases":["Beghelli USA"]},{"label":"Big Beam","source":"bigBeam","aliases":["Big Beam Emergency Systems"]},{"label":"Isolite","source":"isolite","aliases":["Iso Lite"]},{"label":"Evenlite","source":"evenlite","aliases":["Even Lite"]},{"label":"Mule Lighting","source":"mule","aliases":["Mule"]},{"label":"Astralite","source":"astralite","aliases":["Astra Lite"]},{"label":"Concealite","source":"concealite","aliases":["Concealite Life Safety Products"]},{"label":"Signtex Lighting","source":"signtex","aliases":["Signtex"]},{"label":"Myers EPS","source":"myers","aliases":["Myers Emergency Power Systems","Myers Emergency & Power Systems"],"note":"Historical name"},{"label":"Myers Critical Power Solutions","source":"myers"},{"label":"LVS Controls","source":"myers","parent":"Myers Critical Power Solutions","aliases":["LVS"]},{"label":"Keystone Technologies","source":"keystone","aliases":["Keystone Tech"]},{"label":"Fulham","source":"fulham"},{"label":"ELCO Lighting","source":"elco","aliases":["ELCO"]},{"label":"NICOR Lighting","source":"nicor","aliases":["NICOR"]},{"label":"Nora Lighting","source":"nora","aliases":["Nora"]},{"label":"RAB Lighting","source":"rab","aliases":["RAB"]},{"label":"MaxLite","source":"maxlite","aliases":["Max Lite"]},{"label":"LEDVANCE","source":"ledvance"},{"label":"Litetronics","source":"litetronics"},{"label":"Emergency Lighting Products","source":"elp","aliases":["ELP"]},{"label":"American PERMALIGHT","source":"permalight","aliases":["Permalight"]},{"label":"GE","source":"ge","aliases":["GE Lighting"],"note":"Backup lamps"}]});
const loadIndex = async () => true;
export function bind(input,{context,siteMakes,signal}){
    if(!input)return;
    const wrapper=input.closest('[data-make-search]'),list=wrapper.querySelector('[role=listbox]'),status=wrapper.querySelector('[role=status]');
    let active=-1,choices=[],session=0,manual=false,picking=false,open=false,usage=historyNames(),owner=null;
    const normalHint=input.placeholder;
    function scopeIsSame(at){const now=identity(context);return Boolean(at&&now&&now.key===at.key&&now.inspection===at.inspection);}
    function close(){
      session++;open=false;active=-1;choices=[];list.replaceChildren();list.hidden=true;status.textContent='';
      input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');
    }
    function reset(){close();manual=false;owner=null;usage=historyNames();input.placeholder=normalHint;}
    function select(choice){
      if(!choice||!scopeIsSame(owner)){close();return;}
      if(choice.manual){
        if([unknown,unreadable].includes(input.value)){input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));}
        manual=true;input.placeholder='Type the name printed on the label';close();input.focus();input.select();return;
      }
      close();input.value=choice.label;picking=true;
      try{input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}finally{picking=false;}
    }
    function render(){
      if(manual||!open||!scopeIsSame(owner)){close();return;}
      const matches=search(index,input.value,usage);
      const next=[...matches.map(r=>({label:r.label,detail:[r.parent,r.note].filter(Boolean).join(' · ')})),
        {label:'Other — please specify',manual:true},{label:unknown},{label:unreadable}];
      if(next.length!==choices.length||next.some((c,i)=>c.label!==choices[i].label||c.detail!==choices[i].detail)){
        choices=next;active=-1;input.removeAttribute('aria-activedescendant');list.replaceChildren();
        for(const [i,choice] of choices.entries()){
          const li=document.createElement('li');li.id=list.id+'-'+i;li.setAttribute('role','option');li.setAttribute('aria-selected','false');
          li.append(document.createTextNode(choice.label));
          if(choice.detail){const detail=document.createElement('small');detail.textContent=choice.detail;li.append(detail);}
          li.onpointerdown=e=>{if(e.pointerType==='mouse')e.preventDefault();};
          li.onclick=()=>select(choice);list.append(li);
        }
      }
      list.hidden=false;input.setAttribute('aria-expanded','true');
      status.textContent=matches.length?matches.length+' matching manufacturer'+(matches.length===1?'':'s'):normalize(input.value).length>=3?'No matching manufacturer. You can enter the label as printed.':'';
    }
    function start(){
      owner=identity(context);if(!owner||manual)return;
      const serial=++session,scope=owner;open=true;usage=historyNames(siteMakes?.()||[]);
      render();void loadIndex().then(()=>{if(open&&serial===session&&scopeIsSame(scope))render();});
    }
    input.addEventListener('focus',start);
    input.addEventListener('click',()=>{if(!open&&!manual)start();});
    input.addEventListener('input',()=>{if(picking||document.activeElement!==input||manual)return;if(!open)start();else render();});
    // Touch options stay reachable when the virtual keyboard relinquishes focus before click.
    wrapper.addEventListener('focusout',e=>{if(e.relatedTarget&&!wrapper.contains(e.relatedTarget))reset();});
    document.addEventListener('pointerdown',e=>{if((open||manual)&&!wrapper.contains(e.target))reset();},{capture:true,signal});
    input.addEventListener('keydown',e=>{
      if(e.isComposing)return;
      if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();close();return;}
      if(e.key==='Tab'){close();return;}
      if(['ArrowDown','ArrowUp'].includes(e.key)){
        if(manual)return;if(!open)start();if(!choices.length)return;e.preventDefault();
        const down=e.key==='ArrowDown';active=active<0?(down?0:choices.length-1):(active+(down?1:-1)+choices.length)%choices.length;
        [...list.children].forEach((el,i)=>el.setAttribute('aria-selected',String(active===i)));
        input.setAttribute('aria-activedescendant',list.children[active].id);list.children[active].scrollIntoView({block:'nearest'});return;
      }
      if(e.key==='Enter'&&open){e.preventDefault();if(active>=0)select(choices[active]);else close();}
    });

  }
export function watchFieldViewport(isActive,signal) {
  function viewportChanged() {
    const style = document.documentElement.style, viewport = window.visualViewport;
    if (isActive() && viewport && Math.abs(viewport.scale - 1) < .02) {
      style.setProperty('--lighting-viewport-height', viewport.height + 'px');
      style.setProperty('--lighting-viewport-top', viewport.offsetTop + 'px');
    } else {
      style.removeProperty('--lighting-viewport-height');
      style.removeProperty('--lighting-viewport-top');
    }
  }
  for (const name of ['resize','scroll']) window.visualViewport?.addEventListener(name,viewportChanged,{signal});
  window.addEventListener('pageshow',viewportChanged,{signal});
  return viewportChanged;
}
