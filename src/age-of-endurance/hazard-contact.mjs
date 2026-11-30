// SE6 read-only original Pack 2 water contact. Not a breath meter or hazard simulator.
import {waterImmersion,waterHeadImmersion} from '../physics.mjs';
import {BODY_HEIGHT} from '../voxel.mjs';
import {PHYSICAL_MIN_Y,PHYSICAL_MAX_Y} from '../world-height.mjs';
const unknown=reason=>Object.freeze({known:false,reason});
export function observeSubmersion(world,p,host){
 if(!world||typeof world.getPack2State!=='function'||!p||![p.x,p.feet,p.z].every(Number.isFinite)||!Number.isSafeInteger(Math.floor(p.x))||!Number.isSafeInteger(Math.floor(p.z))||p.feet<PHYSICAL_MIN_Y||p.feet+BODY_HEIGHT>PHYSICAL_MAX_Y+1)return unknown('pose');
 if(host?.bodyPrismResident!==true||typeof host.geometryRevision!=='string'||!host.geometryRevision||host.geometryRevision.length>128)return unknown('unknown-source');
 try{
  const body=waterImmersion(world,p),head=waterHeadImmersion(world,p);
  if(![body,head].every(n=>Number.isFinite(n)&&n>=0&&n<=1))return unknown('invalid-contact');
  return Object.freeze({known:true,geometryRevision:host.geometryRevision,bodyImmersionPermille:Math.floor(body*1000),headImmersionPermille:Math.floor(head*1000),reviewOnly:true});
 }catch{return unknown('query-failed');}
}
