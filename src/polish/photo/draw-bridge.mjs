// Isolated handoff seam: the existing renderer alone confirms a completed draw.
// No frame driver, GL context, camera, recorder or gameplay authority is created.
export function createPhotoDrawBridge({canvas,canConfirm}={}){
  if(!canvas||typeof canConfirm!=='function')throw TypeError('Photo draw host missing');
  let pending=null,disposed=false,delivering=false;
  function afterDraw(callback){
    if(disposed||pending||typeof callback!=='function')throw Error('Photo draw unavailable');
    const request={callback};pending=request;
    return ()=>{if(pending===request)pending=null;};
  }
  function confirmDraw(drawnCanvas){
    if(disposed||delivering||!pending||drawnCanvas!==canvas)return false;
    const request=pending;delivering=true;
    try{
      let eligible=false;
      try{eligible=canConfirm()===true;}catch{return false;}
      if(!eligible||disposed||pending!==request)return false;
      pending=null;request.callback(canvas);return true;
    }finally{delivering=false;}
  }
  function dispose(){disposed=true;pending=null;}
  return Object.freeze({afterDraw,confirmDraw,dispose});
}
