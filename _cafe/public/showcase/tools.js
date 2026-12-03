import './native/academy-question-order.js';
import {feedback} from './native/academy-feedback.js';
import {projectPoint30,projectPointUnfolded} from './native/projection.js';

const osha='https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.157';
const watermark='ENGINECORE DEMONSTRATION — NOT A VALID INSPECTION OR SERVICE DOCUMENT';
const tag=(name,text)=>{const n=document.createElement(name);n.textContent=text;return n;};
function header(root,product,title,description) {
  root.classList.add('extra-tool');
  const label=tag('span',product);label.className='kicker';
  root.append(label,tag('h2',title),tag('p',description));
}
export function mountExtra(root,ctx) {
  if (ctx.view==='odek') {
    header(root,'ODEK · Saved example','Follow an answer to its source','This example comes from a completed ODEK Field Lab question. Opening it uses no AI allowance.');
    const example=tag('details','');example.open=true;example.append(tag('summary','What is the hydrostatic retest interval for a carbon dioxide extinguisher?'));
    example.append(tag('p','The recorded answer gives a five-year interval and calls for the retest within the calendar year of the specified interval.'));
    example.append(tag('h3','Reference returned by ODEK'),tag('p','NFPA 10, 2022 edition, §8.3.1, Table 8.3.1 and §8.3.1.1. Check the edition and conditions that apply to the actual equipment.'));
    const link=tag('a','Read the public OSHA interval table');link.href=osha+'#1910.157(f)(2)';link.rel='noreferrer noopener';link.target='_blank';example.append(link);root.append(example);
  } else if (ctx.view==='academy') {
    header(root,'EngineCore Academy · Sample practice','Read the inventory record','Practice one equipment-identification decision. Your answer stays in this demo visit.');
    const q=tag('fieldset','');q.append(tag('legend','Which record lets the next technician identify the same extinguisher after it is moved?'));
    const options=window.EngineCoreAcademyQuestionOrder.prepareQuestion({options:[{id:'register',text:'The unit tag and equipment identity in the site inventory'},{id:'memory',text:'The last technician’s recollection of its location'},{id:'address',text:'The street address alone'}]}).options;
    const display=tag('div','');
    const review=id=>{
      const res={correct:id==='register',correctAnswerText:'The unit tag and equipment identity in the site inventory',explanation:'The Café site record links each tagged extinguisher to an area. A location can change while its equipment identity and service history stay together.',sourceIds:[],sourceRefs:[]};
      display.replaceChildren(feedback({catalog:{sources:[]}},res));
      const go=tag('button','Open the Café extinguisher inventory');go.onclick=()=>ctx.navigate('extinguishers');display.querySelector('.sources').append(go);
    };
    for (const item of options) {
      const b=tag('button',item.text);b.type='button';
      b.onclick=async()=>{b.disabled=true;try{await ctx.update({academyAnswer:item.id});review(item.id);}finally{b.disabled=false;}};q.append(b);
    }
    root.append(q,display);if (ctx.state.academyAnswer) review(ctx.state.academyAnswer);
  } else {mountStudio(root,ctx);}
  return ()=>root.classList.remove('extra-tool');
}
async function mountStudio(root,ctx) {
  const panel=tag('section','');root.append(panel);await import('./native/hood-sketch-core.js');if (!panel.isConnected) return;
  header(panel,'Drawing Studio & Pipe Builder','Café drawing study','Explore a fictional equipment elevation and a three-piece pipe route. These are working sketches for review.');
  panel.insertAdjacentHTML('beforeend','<div class="study-controls"><label>Fryer position from left (in)<input id="fryer-x" type="number" min="0" max="48" step="1"></label><label>Pipe run B length (in)<input id="pipe-run" type="number" min="12" max="96" step="1"></label><label>Pipe view<select id="pipe-view"><option value="iso">30° isometric</option><option value="flat">Unfolded</option></select></label><button id="save-drawing" type="button">Save drawing study</button></div><p role="status" id="drawing-status"></p><figure><figcaption>H-1 · Equipment elevation</figcaption><svg id="cafe-elevation" role="img" aria-label="Fryer and griddle beneath the Café hood"></svg></figure><figure><figcaption>P-1 · Illustrative connected pipe route</figcaption><svg id="cafe-pipe" role="img" aria-label="Labeled three-piece pipe route" viewBox="0 0 600 235"></svg></figure><p class="doc-mark"></p><button id="print-drawing" type="button">Print watermarked sheets</button>');
  const find=id=>panel.querySelector('#'+id);
  const fryer=find('fryer-x'),run=find('pipe-run'),view=find('pipe-view');
  fryer.min='60';fryer.max='100';fryer.value=ctx.state.studio?.fryer ?? 72;run.value=ctx.state.studio?.run ?? 42;view.value=ctx.state.studio?.view || 'iso';
  const valid=()=>[fryer,run].every(input=>input.value!=='' && input.checkValidity());
  function render() {
    find('save-drawing').disabled=!valid();find('print-drawing').disabled=!valid();if (!valid()) return;
    const scene={hood:{label:'Hood H-1',length:120,depth:48},equipment:[{id:'F1',label:'Fryer F-1',type:'Fryer',x:+fryer.value,width:18,depth:30,nozzleDisabled:true},{id:'G1',label:'Griddle G-1',type:'Griddle',x:12,width:36,depth:30,nozzleDisabled:true}],ducts:[]};
    const elevation=find('cafe-elevation');elevation.setAttribute('viewBox','0 0 1200 '+globalThis.HoodSketchCore.geometry(scene).canvasHeight);elevation.innerHTML=globalThis.HoodSketchCore.render(scene);
    const project=view.value==='flat'?projectPointUnfolded:projectPoint30;
    const pts=[{x:0,y:0,z:0},{x:36,y:0,z:0},{x:36,y:+run.value,z:0},{x:36,y:+run.value,z:24}].map(p=>project(p));
    const xx=pts.map(p=>p.x),yy=pts.map(p=>p.y),minX=Math.min(...xx),minY=Math.min(...yy);
    const scale=Math.min(430/Math.max(1,Math.max(...xx)-minX),135/Math.max(1,Math.max(...yy)-minY));
    const screen=pts.map(p=>({x:80+(p.x-minX)*scale,y:42+(p.y-minY)*scale}));
    const segments=screen.slice(1).map((p,i)=>{const start=screen[i];return '<line x1="'+start.x+'" y1="'+start.y+'" x2="'+p.x+'" y2="'+p.y+'" stroke="#285669" stroke-width="6"/><text x="'+((p.x+start.x)/2+10)+'" y="'+((p.y+start.y)/2-9)+'">'+['A · 36 in','B · '+run.value+' in','C · 24 in'][i]+'</text>';});
    const marks=screen.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="5" fill="#b65c29"/>');
    find('cafe-pipe').innerHTML=segments.join('')+marks.join('');
  }
  for (const input of [fryer,run,view]) input.oninput=render;
  panel.querySelector('.doc-mark').textContent=watermark;
  find('save-drawing').onclick=async()=>{try{await ctx.update({studio:{fryer:+fryer.value,run:+run.value,view:view.value}});find('drawing-status').textContent='Drawing study saved to this visit.';}catch(error){find('drawing-status').textContent=error.message;}};
  find('print-drawing').onclick=()=>window.print();render();
}
