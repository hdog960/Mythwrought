// SE3/SE5 read-only adapter for released collision and water physics.
import {collides,BODY_HEIGHT} from '../voxel.mjs';
import {waterImmersion} from '../physics.mjs';
import {PHYSICAL_MIN_Y,PHYSICAL_MAX_Y} from '../world-height.mjs';
const unknown=reason=>Object.freeze({known:false,reason,safeRest:false});
// Host must establish resident geometry, hazard status and authoritative revision.
// No generated/unloaded cell is considered evidence of safe rest by itself.
export function observeRestGeometry(world,p,host){
 if(!world||typeof world.get!=='function'||typeof world.getPack2State!=='function'||!p||![p.x,p.feet,p.z].every(Number.isFinite)||!Number.isSafeInteger(Math.floor(p.x))||!Number.isSafeInteger(Math.floor(p.z))||p.feet<PHYSICAL_MIN_Y||p.feet>PHYSICAL_MAX_Y+1-BODY_HEIGHT)return unknown('invalid-world-or-pose');
 if(host?.resident!==true||host.hazardKnown!==true||typeof host.hazardContact!=='boolean'||typeof host.geometryRevision!=='string'||!host.geometryRevision||host.geometryRevision.length>128)return unknown('unknown-source-or-hazard');
 try{
  const blocked=collides(world,p.x,p.feet,p.z);
  const grounded=p.feet-.065>=PHYSICAL_MIN_Y&&collides(world,p.x,p.feet-.065,p.z);
  const immersion=waterImmersion(world,p);
  if(!Number.isFinite(immersion)||immersion<0||immersion>1)return unknown('unknown-liquid');
  return Object.freeze({known:true,geometryRevision:host.geometryRevision,blocked,grounded,immersion,hazardContact:host.hazardContact,safeRest:!blocked&&grounded&&p.onGround===true&&immersion===0&&!host.hazardContact});
 }catch{return unknown('source-query-failed');}
}
