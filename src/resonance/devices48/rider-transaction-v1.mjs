// Creator-authorized Resonance-owned rider transaction. Uses the original
// player body dimensions and signed world bounds, not the ground dodge API.
// The isolated host must supply a real revision/actor lease and complete
// cell clearance. This module does not mount production movement callbacks.
import {BODY_RADIUS,BODY_HEIGHT} from '../../voxel.mjs';
import {PHYSICAL_MIN_Y,PHYSICAL_MAX_Y} from '../../world-height.mjs';
const EPS=1e-8,CONTACT=.002;
const keys=['x','feet','z','vX','vY','vZ','onGround','coyote','jumpBuffer'];
function readActor(a){
 if(!a||Object.getPrototypeOf(a)!==Object.prototype)throw Error('ordinary actor required');
 const out={};
 for(const k of keys){const d=Object.getOwnPropertyDescriptor(a,k);if(!d||!('value'in d)||!d.writable)throw Error('unwritable actor');out[k]=d.value;}
 if(keys.some(k=>k==='onGround'?typeof out[k]!=='boolean':!Number.isFinite(out[k])))throw Error('invalid actor pose');
 return out;
}
const same=(a,b)=>keys.every(k=>Object.is(a[k],b[k]));
const bodyOf=p=>[p.x-BODY_RADIUS,p.feet,p.z-BODY_RADIUS,p.x+BODY_RADIUS,p.feet+BODY_HEIGHT,p.z+BODY_RADIUS];
const validRev=v=>typeof v==='string'&&v.length>0&&v.length<=256||Number.isSafeInteger(v)&&v>=0;
const shift=(b,axis,d)=>b.map((v,i)=>v+(i%3===axis?d:0));
const union=(a,b)=>a.map((v,i)=>i<3?Math.min(v,b[i]):Math.max(v,b[i]));
const intersects=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]-EPS&&b[i]<a[i+3]-EPS);
const contains=(b,body)=>body[0]>=b[0]-EPS&&body[3]<=b[3]+EPS&&body[2]>=b[2]-EPS&&body[5]<=b[5]+EPS&&body[1]>=b[4]-EPS&&body[1]<=b[4]+CONTACT;
export function createRiderTransaction({world,actor,readAuthority,mechanisms,clearCell,otherClear,supportClear,automatic=false}={}){
 if(!world||typeof readAuthority!=='function'||typeof clearCell!=='function'||typeof otherClear!=='function'||typeof supportClear!=='function'||typeof automatic!=='boolean'||!Array.isArray(mechanisms))throw Error('rider host required');
 const authority=readAuthority(),start=readActor(actor),body=bodyOf(start);
 if(!authority||authority.world!==world||authority.actor!==actor||authority.mode!=='walking'||!validRev(authority.revision)||(!automatic&&(!start.onGround||start.vY!==0)))throw Error('rider authority unavailable');
 const revision=authority.revision;
 const supports=start.onGround&&start.vY===0?mechanisms.filter(m=>['lift','bridge','platform'].includes(m.kind)&&m.boxes.some(b=>contains(b,body))):[];
 if(supports.length>1||(!automatic&&supports.length!==1))throw Error('unique supported rider required');
 const verifyAuthority=()=>{const current=readAuthority();if(!current||current.world!==world||current.actor!==actor||current.mode!=='walking'||!Object.is(current.revision,revision)||!same(start,readActor(actor)))throw Error('stale rider authority');};
 // Automatic mode has no retained attachment: airborne, walked-off or
 // partial-footprint actors are observed for obstruction but never carried.
 if(!supports.length)return Object.freeze({supportId:null,body:Object.freeze(body),guard:()=>true,commit:verifyAuthority});
 const support=supports[0];
 if(support.boxes.some(b=>intersects(body,b)))throw Error('rider embedded in support');
 const supportId=support.id;
 function plan(m){
   const delta=m.position-support.position;
   if(!Number.isFinite(delta)||Math.abs(delta)>.50000001||![0,1,2].includes(support.axis))return null;
   const destination=shift(body,support.axis,delta),swept=union(body,destination);
   if(swept[1]<PHYSICAL_MIN_Y||swept[4]>PHYSICAL_MAX_Y+1+EPS||supportClear(supportId)!==true||!otherClear(supportId,swept))return null;
   let count=0;
   for(let x=Math.floor(swept[0]+EPS);x<=Math.floor(swept[3]-EPS);x++)
    for(let y=Math.floor(swept[1]+EPS);y<=Math.floor(swept[4]-EPS);y++)
     for(let z=Math.floor(swept[2]+EPS);z<=Math.floor(swept[5]-EPS);z++)
      if(++count>64||clearCell([x,y,z])!==true)return null;
   return {delta};
 }
 return Object.freeze({supportId,body:Object.freeze(body),
   guard(m){return m.id!==supportId||m.position===support.position||plan(m)!==null;},
   commit(frame){
     const m=frame.motions.find(v=>v.id===supportId);
     if(!m)throw Error('support vanished');
     const delta=m.position-support.position;
     // Recheck actual swept clearance and host revision immediately before
     // the synchronous position writes; no callback follows these writes.
     if(delta!==0&&!plan(m))throw Error('rider sweep changed');
     verifyAuthority();
     if(delta!==0){
       const motionEnergy=frame.motionEnergy.find(v=>v.id===supportId);
       if(!motionEnergy||motionEnergy.actuating<=0||Math.abs(motionEnergy.displacement-Math.abs(delta))>EPS)throw Error('missing actuating energy');
       if(support.axis===0)actor.x=start.x+delta;
       else if(support.axis===1)actor.feet=start.feet+delta;
       else actor.z=start.z+delta;
     }
   }
 });
}
