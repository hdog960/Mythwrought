import {stageSites23} from './staging-twentythree.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
// Local ephemeral staging lifecycle only. No canonical save, renderer or GPU owner.
// Old descriptors remain retained until the replacement is fully accepted.
export function createStageLifecycle24(world,{experimental=false,byteCap=2097152,maxSites=8}={}){
 if(experimental!==true||world?.metadata?.compositionRevision!==11||hasOverlay16(world.metadata)||!Number.isSafeInteger(byteCap)||byteCap<0||byteCap>2097152||!Number.isSafeInteger(maxSites)||maxSites<1||maxSites>8)return null;
 let current=null,revision=0,closed=false;
 const snapshot=()=>Object.freeze({revision,closed,bytes:current?.bytes??0,sites:Object.freeze((current?.selected??[]).map(v=>v.id)),sections:Object.freeze((current?.sections??[]).map(v=>Object.freeze({...v})))});
 const deny=reason=>Object.freeze({ok:false,reason,state:snapshot()});
 function replace(expectedRevision,requests){
 if(closed)return deny('closed');if(expectedRevision!==revision||revision===Number.MAX_SAFE_INTEGER)return deny('revision');
 if(!Array.isArray(requests)||requests.length>maxSites)return deny('request-cap');
 const oldBytes=current?.bytes??0,stage=stageSites23(world,requests,{experimental:true,byteCap:byteCap-oldBytes,maxSites});
 if(!stage)return deny('invalid-plan');if(stage.rejected.length||stage.selected.length!==requests.length)return deny(stage.rejected[0]?.reason??'incomplete');
 if(oldBytes+stage.bytes>byteCap)return deny('byte-cap');
 current=stage;revision++;return Object.freeze({ok:true,peakDescriptorBytes:oldBytes+stage.bytes,state:snapshot()});
 }
 function release(expectedRevision){if(closed)return deny('closed');if(expectedRevision!==revision||revision===Number.MAX_SAFE_INTEGER)return deny('revision');current=null;revision++;return Object.freeze({ok:true,state:snapshot()});}
 function close(expectedRevision){if(closed)return deny('closed');if(expectedRevision!==revision||revision===Number.MAX_SAFE_INTEGER)return deny('revision');current=null;closed=true;revision++;return Object.freeze({ok:true,state:snapshot()});}
 return Object.freeze({snapshot,replace,release,close});
}
