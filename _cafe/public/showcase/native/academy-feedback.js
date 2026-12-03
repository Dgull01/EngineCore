 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 function sources(ctx,ids,refs=[]){
  const n=el('div',undefined,'sources');n.append(el('h3','Find it in the reference'));
  for(const ref of refs){
   const source=ctx.catalog.sources.find(s=>s.id===ref.sourceId);if(!source)continue;
   const a=el('a',source.title+' · '+(ref.sectionId?'§'+ref.sectionId:ref.clause||ref.section));
   if(ref.sectionId){
    a.href='#reference/'+encodeURIComponent(ref.sourceId)+'/'+encodeURIComponent(ref.sectionId);
   }else{
    a.href=/^https:\/\//i.test(ref.url||'')?ref.url:source.url;a.target='_blank';a.rel='noopener';
   }
   const line=el('p');line.append(a);n.append(line);
  }
  if(!refs.length)for(const id of ids||[]){const source=ctx.catalog.sources.find(s=>s.id===id);if(source){const a=el('a',source.title);a.href=source.url;a.target='_blank';a.rel='noopener';const line=el('p');line.append(a);n.append(line);}}
  return n;
 }
 function feedback(ctx,result){const n=el('div',undefined,'answer-feedback '+(result.correct?'':'incorrect'));n.setAttribute('role','status');n.append(el('strong',result.correct?'✓ Correct. Keep building.':'A useful learning moment.'),el('p','Correct answer: '+result.correctAnswerText),el('p',result.explanation));const extra=(result.optionExplanation||'').replace(/^Compare this choice with the source conditions:\s*/,'').replace(/^This choice misses the cited requirement\.\s*/,'');if(!result.correct&&extra&&extra.trim()!==result.explanation.trim())n.append(el('p',result.optionExplanation));n.append(sources(ctx,result.sourceIds,result.sourceRefs));return n;}
export {feedback};
