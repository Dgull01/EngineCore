import {PDFDocument, StandardFonts, rgb} from './vendor/pdf-lib.esm.min.js';
import {figureSVG} from './vendor/workspace.js';
import {records,photoRecord,site,reference,watermark,dollars} from './records.js';

const colors={ink:rgb(.10,.18,.24),muted:rgb(.27,.35,.40),brand:rgb(.07,.29,.38),stamp:rgb(.49,.19,.08)};
const width=612,height=792,margin=44,column=524;
const canvas=document.createElement('canvas');
const metrics=canvas.getContext('2d');
function linesFor(text, maxWidth, measure) {
  const lines=[];
  for(const para of String(text).split(/\r?\n/)){
    let line='';
    for(const word of para.split(/\s+/)){
      const next=line?line+' '+word:word;
      if(measure(next)<=maxWidth){line=next;continue;}
      if(line)lines.push(line);
      line='';
      for(const letter of word){if(line&&measure(line+letter)>maxWidth){lines.push(line);line='';}line+=letter;}
    }
    lines.push(line);
  }
  return lines;
}
async function pngText(text,size,bold){
  const c=document.createElement('canvas'),font=(bold?'bold ':'')+size+'px Arial, sans-serif';
  metrics.font=font;const w=Math.ceil(metrics.measureText(text).width)+2;
  c.width=Math.max(2,w*2);c.height=Math.ceil(size*3.4);
  const g=c.getContext('2d');g.scale(2,2);g.fillStyle='#203546';g.font=font;g.fillText(text,0,size*1.08);
  return {data:c.toDataURL('image/png'),w,h:c.height/2};
}
async function figureJpeg(photo){
  const img=new Image(),markup=figureSVG(photo).replace('<svg ','<svg width="1080" height="720" ');
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup);await img.decode();
  const c=document.createElement('canvas');c.width=810;c.height=540;
  c.getContext('2d').drawImage(img,0,0,810,540);return c.toDataURL('image/jpeg',.85);
}
export async function createPackage(state,getPhoto){
  const data=records(state),pdf=await PDFDocument.create();
  pdf.setTitle('EngineCore Café — Watermarked demonstration package');pdf.setAuthor('EngineCore Demonstration');
  const regular=await pdf.embedFont(StandardFonts.Helvetica),strong=await pdf.embedFont(StandardFonts.HelveticaBold);
  let page,y,subject='';
  function newPage(title){
    subject=title;page=pdf.addPage([width,height]);y=height-125;
    page.drawText('ENGINECORE  /  CAFÉ DEMONSTRATION',{x:margin,y:height-38,size:11,font:strong,color:colors.brand});
    page.drawText(watermark,{x:margin,y:height-62,size:9.4,font:strong,color:colors.stamp});
    page.drawLine({start:{x:margin,y:height-73},end:{x:width-margin,y:height-73},thickness:1,color:colors.stamp});
    page.drawText(title,{x:margin,y:height-103,size:19,font:strong,color:colors.ink});
    page.drawText(watermark,{x:margin,y:35,font:regular,size:8.1,color:colors.stamp});
    page.drawText(String(pdf.getPageCount()),{x:560,y:35,font:strong,size:9,color:colors.muted});
  }
  function room(space){if(y-space<62)newPage(subject);}
  async function text(value,{size=11,bold=false,space=8}={}){
    const font=bold?strong:regular,t=String(value||'');metrics.font=(bold?'bold ':'')+size+'px Arial, sans-serif';
    const measure=s=>{try{return font.widthOfTextAtSize(s,size);}catch{return metrics.measureText(s).width;}};
    for(const line of linesFor(t,column,measure)){
      room(size+5);
      try{page.drawText(line,{x:margin,y,font,size,color:colors.ink});}
      catch{const image=await pngText(line,size,bold);page.drawImage(await pdf.embedPng(image.data),{x:margin,y:y-(image.h-size*1.08),width:image.w,height:image.h});}
      y-=size+5;
    }
    y-=space;
  }
  const field=async(label,value)=>{await text(label,{size:10,bold:true,space:0});await text(value,{space:8});};
  newPage('Inspection record');
  await text(data.current?'Session inspection · CFE-F01':'Seeded example · CFE-F01',{bold:true});
  await field('Site and customer',site.name+' · '+site.customer+' · '+site.address);
  await field('Installed system','Hood H-1 · ANSUL R-102');
  await field('Visit observation',data.finding.observedCondition);await field('Equipment & location',data.observed.equipment+' · '+data.observed.location);
  await field('Reported measurement',data.finding.measurement||'Not recorded');
  const answers=Object.entries(state.inspection?.answers||{});
  if(answers.length){await text('Selected technician checks',{bold:true});for(const [id,status] of answers)await text(id+' · '+status);}
  await field('Review status','Technical review remains open. The Café visit is fictional.');
  newPage('Deficiency explanation & field evidence');
  await text(data.finding.observedCondition);await field('Reviewer note',data.evidenceNote);
  if(data.finding.photo){
    const photo=photoRecord(state,data.finding,await getPhoto());
    const graphic=await pdf.embedJpg(await figureJpeg(photo));room(245);
    page.drawImage(graphic,{x:margin,y:y-213,width:320,height:213});y-=229;
    await text('Figure 1 · Synthetic Café kitchen. Annotation is illustrative.',{size:9});
  }else await field('Photograph','No photograph attached in the session inspection.');
  await field('Site evidence',reference);
  await text('The sketch identifies the recorded appliance positions. Manufacturer criteria, installed coverage and jurisdictional requirements still need qualified review.');
  newPage('Repair quotation draft');
  await text('Illustrative estimate · USD',{bold:true});await field('Inherited scope',data.scope);
  await field('Proposed method',data.quoteOption==='survey'?'Survey the layout and update the sketch':'Verify placement and renew position labels');
  for(const line of data.estimate.lineItems)await field(line.description,line.quantity+' × '+dollars(Number(line.unitPrice)*100)+' = '+dollars(line.line_total_cents));
  await text('Draft total   '+dollars(data.estimate.total_cents),{size:15,bold:true});
  await field('Outstanding review','Confirm access and the applicable design before release. Any system alteration requires separate review and pricing.');
  await text('No customer response, approval, signature or work order is issued by this demonstration.');
  return pdf.save();
}
