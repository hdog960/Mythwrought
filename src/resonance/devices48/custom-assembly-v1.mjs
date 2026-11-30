// Owned, fixture-only rigid assembly configuration; no arbitrary terrain capture.
import {validateAssembly} from './assembly-v1.mjs';
const key=p=>p.join(',');
export function describeCustomAssembly(input,seed){
 if(!input||input.kind!=='assembly'||![0,1,2].includes(input.axis)||!Number.isFinite(input.travel)||input.travel<=0||input.travel>4||!Array.isArray(input.parts)||input.parts.length<1||input.parts.length>16)throw Error('invalid custom assembly');
 // The existing validator enforces IDs, offset and span limits and accepts only
 // explicitly fixture-owned approved parts. It grants no game collision authority.
 const plan=validateAssembly({seed,parts:input.parts,energyPerTick:2+input.parts.length,travel:input.travel,clearance:true});
 const offsets=new Map(plan.parts.map(p=>[key(p.offset),p.offset]));
 if(offsets.size!==plan.parts.length||!offsets.has('0,0,0'))throw Error('duplicate or missing assembly origin');
 // Require a face-connected rigid object, not unrelated floating blocks.
 const queue=[offsets.get('0,0,0')],seen=new Set(['0,0,0']);
 for(let i=0;i<queue.length;i++)for(let axis=0;axis<3;axis++)for(const d of [-1,1]){
   const next=[...queue[i]];next[axis]+=d;const k=key(next);
   if(offsets.has(k)&&!seen.has(k)){seen.add(k);queue.push(offsets.get(k));}
 }
 if(seen.size!==offsets.size)throw Error('disconnected assembly parts');
 const shapes=Object.freeze(plan.parts.map(p=>Object.freeze([p.offset[0]+.04,p.offset[1]+.04,p.offset[2]+.04,p.offset[0]+.96,p.offset[1]+.96,p.offset[2]+.96])));
 return Object.freeze({axis:input.axis,travel:plan.travel,parts:plan.parts,partCount:plan.parts.length,energyPerTick:plan.energyPerTick,shapes});
}
