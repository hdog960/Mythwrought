// Phase 2 — source-exact 6-connected path audits of the DETACHED cave proposal.
// Does not import any production world. A 6-connected voxel path proves geometric
// air continuity, NOT walking grade, collision physics, renderability or gameplay.
import {detachedCalibratedUnderworldAirAt}
 from './depth-calibrated-proposal.mjs';
import {proposedSurfaceAirAt} from './surface-entrance-proposal.mjs';

const coord=v=>v&&[v.x,v.y,v.z].every(Number.isSafeInteger);
const orders=Object.freeze([[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]);
const key=p=>p.join(',');
function testManhattan(a,b,airAt){
 const delta=b.map((x,i)=>x-a[i]);
 if(delta.some(d=>Math.abs(d)>1))return {ok:false,reason:'NONLOCAL_VOXEL_STEP'};
 for(const order of orders){
  const p=[...a];let good=true;
  for(const axis of order)if(delta[axis]){
   p[axis]+=delta[axis];
   if(!airAt(...p)){good=false;break;}
  }
  if(good)return {ok:true,steps:Math.abs(delta[0])+Math.abs(delta[1])+Math.abs(delta[2])};
 }
 return {ok:false,reason:'NO_FACE_CONNECTED_STEP'};
}
export function auditCaveCenterline(a,b,airAt,{samplePitch=.5,maxSamples=2000}={}){
 if(!coord(a)||!coord(b)||typeof airAt!=='function'||
   !Number.isFinite(samplePitch)||samplePitch<=0||samplePitch>1||
   !Number.isSafeInteger(maxSamples)||maxSamples<2||maxSamples>10000)
   throw new TypeError('Invalid detached cave centerline audit');
 const distance=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
 const divisions=Math.max(1,Math.ceil(distance/samplePitch));
 if(divisions+1>maxSamples)return Object.freeze({ok:false,reason:'SAMPLE_BUDGET',divisions});
 let faceSteps=0,uniqueCells=0,last=null;
 for(let i=0;i<=divisions;i++){
  const t=i/divisions;
  const q=[Math.round(a.x+(b.x-a.x)*t),
   Math.round(a.y+(b.y-a.y)*t),Math.round(a.z+(b.z-a.z)*t)];
  if(last&&key(q)===key(last))continue;
  if(!airAt(...q))return Object.freeze({ok:false,reason:'SEALED_CENTERLINE',at:q,index:i,divisions,faceSteps});
  if(last){
   const join=testManhattan(last,q,airAt);
   if(!join.ok)return Object.freeze({ok:false,reason:join.reason,from:last,to:q,faceSteps});
   faceSteps+=join.steps;
  }
  uniqueCells++;last=q;
 }
 return Object.freeze({ok:true,divisions,uniqueCells,faceSteps,
   faceConnectedVoxelRoute:true,playerWalkableNotProven:true});
}
export function auditProposedSurfaceConnection(seed,proposal){
 if(!Number.isSafeInteger(seed)||seed!==(seed|0)||!proposal||proposal.ok!==true||
   proposal.seed!==seed)throw new TypeError('Invalid surface connection audit');
 const airAt=(x,y,z)=>proposedSurfaceAirAt(proposal,x,y,z)||
   (y<=-4&&detachedCalibratedUnderworldAirAt(seed,x,y,z));
 const results=proposal.segments.map(({a,b})=>auditCaveCenterline(a,b,airAt));
 const failures=results.filter(x=>!x.ok);
 return Object.freeze({seed,pass:failures.length===0,segments:results.length,
  physicalVoxelRouteChecks:results.reduce((s,x)=>s+(x.faceSteps??0),0),
  failures:Object.freeze(failures),
  proposedEntranceOnly:true,protectedLiveM7CellsNotChecked:true,
  walkingGradeVerified:false});
}
