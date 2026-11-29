import {createPhotoSession} from './session.mjs';
import {createPhotoDrawBridge} from './draw-bridge.mjs';
import {withCameraSuspension} from './camera-lease.mjs';
import {createPhotoExport} from './export.mjs';
import {mountPhotoControls} from './controls.mjs';

// Fixed released projection: no alteration of terrain, mob, sky or targeting matrices.
export function createFixedPhotoLease({canEnter,worldToken,recorderState,afterDraw}={}){
 if([canEnter,worldToken,recorderState,afterDraw].some(f=>typeof f!=='function'))throw TypeError('photo authority required');
 let held=false,token;
 function valid(){return held&&canEnter()===true&&recorderState()==='idle'&&worldToken()===token;}
 function acquire(){
  if(held||canEnter()!==true||recorderState()!=='idle')return null;
  token=worldToken();if(token===undefined||token===null)return null;held=true;
  let released=false;
  return Object.freeze({originalFov:72,setFov(value){return !released&&valid()&&value===72;},release(){if(released)return;released=true;held=false;token=undefined;}});
 }
 return Object.freeze({acquire,afterDraw,active:()=>held,valid});
}
export function mountFixedPhoto({canvas,root,camera,canEnter,worldToken,recorderState,urls,doc=root?.ownerDocument,win=doc?.defaultView,nav=win?.navigator}={}){
 let lease;
 const bridge=createPhotoDrawBridge({canvas,canConfirm:()=>lease?.valid()===true});
 lease=createFixedPhotoLease({canEnter,worldToken,recorderState,afterDraw:bridge.afterDraw});
 const session=createPhotoSession({host:withCameraSuspension(lease,camera),urls});
 const exporter=createPhotoExport({session,document:doc,navigator:nav,File:win?.File});
 const controls=mountPhotoControls({root,session,exporter,canvas,doc,win,fixedFov:72});
 function interrupt(reason){if(lease.active())controls.interrupt(reason);}
 function confirm(){if(lease.active()&&!lease.valid()){interrupt('Photo mode closed: game state changed.');return false;}return bridge.confirmDraw(canvas);}
 function dispose(){try{controls.dispose();}finally{bridge.dispose();}}
 return Object.freeze({active:lease.active,confirm,interrupt,dispose});
}
