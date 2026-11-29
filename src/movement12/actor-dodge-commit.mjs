// Movement-owned synchronous actor transaction. The host must be the actual
// movement owner; this module is not installed in main and emits no AV receipt.
import {resolveDodgeDisplacement} from './dodge-displacement.mjs';
import {waterImmersion} from '../physics.mjs';
import {checkGroundAxisSweep,sweptGroundRegionKeys} from './ground-axis-sweep.mjs';
export const GROUND_DODGE_COMMIT='movement12-ground-dodge-commit-v1';
const activeActors=new WeakSet();
const keys=['x','feet','z','vX','vY','vZ','onGround','coyote','jumpBuffer'];
const result=(status,reason,extra={})=>Object.freeze({contract:GROUND_DODGE_COMMIT,status,reason,...extra});
function snapshot(actor){
 if(!actor||Object.getPrototypeOf(actor)!==Object.prototype)return null;
 const fields={};
 for(const k of keys){
  const d=Object.getOwnPropertyDescriptor(actor,k);
  if(!d||!('value' in d)||!d.writable)return null;
  fields[k]=d.value;
 }
 if(keys.some(k=>k==='onGround'?typeof fields[k]!=='boolean':!Number.isFinite(fields[k])))return null;
 return fields;
}
const same=(a,b)=>a&&b&&keys.every(k=>Object.is(a[k],b[k]));
const validRevision=r=>typeof r==='string'&&r.length>0&&r.length<=256||Number.isSafeInteger(r)&&r>=0;
// Created only by the movement host for one action; the caller supplies the
// existing world revision/residency/overlay readers, not fabricated receipts.
export function createGroundDodgeCommit({world,actor,readAuthority,regionReady,geometryReady}={}){
 if(!world||typeof readAuthority!=='function'||typeof regionReady!=='function'||typeof geometryReady!=='function'||!snapshot(actor))
  throw new TypeError('movement host and ordinary writable actor required');
 let used=false;
 return function commit(desired){
  if(used)return result('rejected','already-used');
  used=true;
  if(activeActors.has(actor))return result('rejected','actor-busy');
  activeActors.add(actor);
  try{
   const a=readAuthority(),start=snapshot(actor);
   if(!a||a.world!==world||a.actor!==actor||a.mode!=='walking'||!validRevision(a.revision)||!start)
    return result('rejected','authority-unavailable');
   const revision=a.revision;
   if(!start.onGround||start.vY!==0||waterImmersion(world,start)>=.35||world.stagedNonblockClimb?.(start)===true)
    return result('rejected','not-ground-walking');
   const covered=[];
   const proposal=resolveDodgeDisplacement({world,start,desired,
     regionReady:(a,b)=>{
       const keys=sweptGroundRegionKeys(a,b);
       if(regionReady(a,b,keys)!==true)return false;
       covered.push({a:Object.freeze({...a}),b:Object.freeze({...b}),keys});
       return true;
     },
     geometryReady,segmentCheck:(a,b)=>{
       // Ground-only displacement must not end a subsegment in another
       // movement mode. This does not certify continuous fluid/ladder volume.
       if(waterImmersion(world,b)>=.35||world.stagedNonblockClimb?.(b)===true)return 'unsupported';
       return checkGroundAxisSweep(world,a,b);
     }});
   // A previously visited owner can disappear while later segments are
   // inspected. Recheck the exact coverage before the final revision/pose read.
   // No mutation or success receipt is emitted on uncertain residency.
   if(proposal.status!=='blocked'&&(proposal.displacement.x||proposal.displacement.z)){
     for(const segment of covered){
       if(regionReady(segment.a,segment.b,segment.keys)!==true)
         return result('rejected','region-unverified');
     }
   }
   const b=readAuthority();
   if(!b||b.world!==world||b.actor!==actor||b.mode!=='walking'||!Object.is(b.revision,revision)||!same(start,snapshot(actor)))
    return result('rejected','stale-authority');
   if(proposal.status==='blocked'||!proposal.displacement.x&&!proposal.displacement.z)
    return result('rejected',proposal.reason);
   // Only the owner position fields change, synchronously and without host
   // callbacks between writes. No combat resource, damage, save or velocity edits.
   actor.x=proposal.pose.x;actor.z=proposal.pose.z;
   return result('committed',proposal.reason,{pose:Object.freeze({x:actor.x,feet:actor.feet,z:actor.z}),
     displacement:proposal.displacement,partial:proposal.status==='partial',revision});
  }catch{return result('rejected','authority-error');}
  finally{activeActors.delete(actor);}
 };
}
