import {checklist,equipmentMarkup,sheetInfo,sketch,stamp} from './project.js';
const url=name=>new URL(name,import.meta.url).href;
export function mountSubmittal(root,{navigate}) {
  if(!document.head.querySelector('link[data-cafe-submittal]')) {
    const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=url('./builder.css');sheet.dataset.cafeSubmittal='';document.head.append(sheet);
  }
  const host=document.createElement('section');host.className='sb-preview';root.replaceChildren(host);
  host.innerHTML='<header><div><p class="sb-kicker">Submittal Builder · Project preview</p><h2>EngineCore Café</h2><p>Kitchen suppression coordination · ANSUL R-102 · Hood H-1</p></div><a class="sb-primary" download="EngineCore-Cafe-Coordination-Sample.pdf" href="'+url('./cafe-submittal.pdf')+'">Download sample PDF</a></header>'+
    '<section><h3>Project schedules</h3><label>Schedule<select data-schedule><option value="appliance-schedule">Appliances</option><option value="hood-schedule">Hood</option><option value="system-data">System data</option></select></label><div class="sb-table-wrap" tabindex="0" aria-label="Project schedule, horizontally scrollable on small screens" data-table></div><p class="sb-note">The two recorded appliances carry into the sheet set. A dash marks an unverified measurement.</p></section>'+
    '<section><h3>Supporting evidence</h3><p>Open the requirements derived by the Builder for this project.</p><div data-evidence></div></section>'+
    '<section><h3>Sample sheet preview</h3><label>Sheet<select data-sheet>'+sheetInfo.map((s,i)=>'<option value="'+i+'">'+s.code+' · '+s.title+'</option>').join('')+'</select></label><p class="sb-note">Fixed example sheets · Fictional coordination study</p><img data-page alt=""></section>'+
    '<footer><strong>'+stamp+'</strong><button type="button" data-site>Return to site</button></footer>';
  const pick=host.querySelector('[data-schedule]'),table=host.querySelector('[data-table]');
  const renderSchedule=()=>{table.innerHTML=equipmentMarkup(pick.value);};
  pick.onchange=renderSchedule;renderSchedule();
  host.querySelector('[data-evidence]').innerHTML=checklist.map(row=>'<details><summary>'+row.label+'</summary><p>'+row.note+'</p>'+(row.id==='project-source-drawings'?sketch():'')+'</details>').join('');
  const page=host.querySelector('[data-page]'),select=host.querySelector('[data-sheet]');
  const renderPage=()=>{const sheet=sheetInfo[Number(select.value)];page.src=url('./'+sheet.asset);page.alt='Watermarked '+sheet.code+', '+sheet.title+'. The same schedules and review notes are available as text above.';};
  select.onchange=renderPage;renderPage();
  host.querySelector('[data-site]').onclick=()=>navigate('site');
}
