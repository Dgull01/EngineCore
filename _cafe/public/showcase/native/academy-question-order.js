(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.EngineCoreAcademyQuestionOrder=api;
})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const choiceReference=/^\s*(?:(?:both|either)\s+)?[a-g]\s*(?:&|and|or|,|\/)\s*[a-g](?:\b|\s)/i;
  const positionalChoice=/\b(?:all|none|both|any)\s+(?:of\s+)?(?:the\s+)?(?:above|below)\b/i;
  const optionText=option=>typeof option==='string'?option:option.text;
  function hasChoiceReferences(question){
    return (question.options||[]).some(option=>choiceReference.test(optionText(option)));
  }
  function shuffleOptions(question,draw=limit=>Math.floor(Math.random()*limit)){
    const options=(question.options||[]).slice();
    if(hasChoiceReferences(question))return options;
    let start=0;
    for(let end=0;end<=options.length;end++){
      if(end<options.length&&!positionalChoice.test(optionText(options[end])))continue;
      for(let index=end-1;index>start;index--){
        const other=start+draw(index-start+1);
        [options[index],options[other]]=[options[other],options[index]];
      }
      start=end+1;
    }
    return options;
  }
  function prepareQuestion(question,draw){
    return {...question,fixedOptionOrder:hasChoiceReferences(question),options:shuffleOptions(question,draw)};
  }
  return Object.freeze({hasChoiceReferences,shuffleOptions,prepareQuestion});
});
