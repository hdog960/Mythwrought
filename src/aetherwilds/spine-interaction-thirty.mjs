import {spineOverlay28} from './natural-spine-twentyeight.mjs';
import {spineController29} from './spine-interaction-twentynine.mjs';
import {createSpineSiteFence30} from './spine-site-fence-thirty.mjs';
const fence=createSpineSiteFence30();
export function spineController30(w,p,{experimental=false,revision=0}={}){
 if(experimental!==true||!Number.isSafeInteger(revision)||revision<0||!spineOverlay28(w,p,{experimental:true}))return null;
 return fence.claim(w,p,()=>spineController29(w,p,{experimental:true,revision}));
}
