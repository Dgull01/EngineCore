  const REVIEWER_VIEW_DIRECTIONS=Object.freeze({
    FRONT_RIGHT:"FRONT_RIGHT",
    FRONT_LEFT:"FRONT_LEFT",
    REAR_RIGHT:"REAR_RIGHT",
    REAR_LEFT:"REAR_LEFT",
    CYLINDER_TO_TERMINALS:"CYLINDER_TO_TERMINALS"
  });
  const COS_30=Math.cos(Math.PI/6);
  function finiteNumberOrNull(value){
    if(value===null||value===undefined||value==="")return null;
    const number=Number(value);
    return Number.isFinite(number)?number:null;
  }
  function normalizedText(value){return String(value??"").trim();}
  function normalizedUpper(value){return normalizedText(value).toUpperCase();}
  function projectPoint30(point,options={}){
    const mirror=Number(options.mirror)===-1?-1:1,x=finiteNumberOrNull(point?.x)??0,y=finiteNumberOrNull(point?.y)??0,z=finiteNumberOrNull(point?.z)??0,requested=normalizedUpper(options.viewDirection).replace(/[ -]+/g,"_"),resolved=normalizedUpper(options.resolvedViewDirection).replace(/[ -]+/g,"_")||requested;
    if(!Object.values(REVIEWER_VIEW_DIRECTIONS).includes(requested))return {x:mirror*(x-y)*COS_30,y:(x+y)*.5-z};
    const viewDirection=resolved===REVIEWER_VIEW_DIRECTIONS.CYLINDER_TO_TERMINALS||!Object.values(REVIEWER_VIEW_DIRECTIONS).includes(resolved)?REVIEWER_VIEW_DIRECTIONS.FRONT_RIGHT:resolved;
    if(viewDirection===REVIEWER_VIEW_DIRECTIONS.FRONT_LEFT)return {x:(x-y)*COS_30,y:(-x-y)*.5-z};
    if(viewDirection===REVIEWER_VIEW_DIRECTIONS.REAR_RIGHT)return {x:(-x+y)*COS_30,y:(x+y)*.5-z};
    if(viewDirection===REVIEWER_VIEW_DIRECTIONS.REAR_LEFT)return {x:(-x-y)*COS_30,y:(-x+y)*.5-z};
    return {x:(x+y)*COS_30,y:(x-y)*.5-z};
  }
  function projectPointUnfolded(point,options={}){
    const x=finiteNumberOrNull(point?.x)??0,y=finiteNumberOrNull(point?.y)??0,z=finiteNumberOrNull(point?.z)??0,rootZ=finiteNumberOrNull(options.rootZ)??0;
    return {x,y:-y-(z-rootZ)};
  }
export {projectPoint30,projectPointUnfolded};
