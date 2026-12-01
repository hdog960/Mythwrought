import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder6FrostdenComposedCandidate} from '../src/building-pool/builder-6/frostden-composed.mjs';
import {getFrostdenDoorSuccessor} from '../src/building-pool/builder-c-bastions/session31-frostden-door.mjs';
import {ALTERNATE_ANCHORS} from '../src/building-pool/builder-c-bastions/session45-early-orientation-successor.mjs';
import {BEARING_PLANS} from '../src/building-pool/builder-c-bastions/session46-early-bearing-versions.mjs';
export function qualifyComposition(bp,base,anchors,plan,assert){
 const key=(x,y,z)=>[x,y,z].join(','),m=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),old=new Map(base.voxels.map(v=>[key(v.x,v.y,v.z),v]));
 assert.equal(bp.id,base.id);assert.equal(m.size,bp.voxels.length);assert.equal(m.size,old.size+plan.addedCells);
 for(const [k,v] of old)assert.deepEqual(m.get(k),anchors[k]===undefined?v:{...v,orientation:anchors[k]});
 for(const {x,z} of plan.piers)for(let y=2;y<=5;y++){const v=m.get(key(x,y,z));assert.equal(v?.material,'pack2:013');assert.equal(v?.kind,'wall');assert.ok(!old.has(key(x,y,z)));}
 for(const x of [35,36])for(let y=2;y<=4;y++)assert.ok(!m.has(key(x,y,31)));
 for(const x of [33,34])for(let y=2;y<=4;y++)assert.equal(m.get(key(x,y,31))?.kind,'wall');
 assert.deepEqual(bp.openings,base.openings);
 const clear=(x,z)=>m.get(key(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!m.has(key(x,y,z)));
 const start=bp.openings.find(o=>o.type==='entrance'),q=[[start.x,start.z]],seen=new Set([start.x+','+start.z]);assert.ok(clear(start.x,start.z));
 for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz,k=a+','+b;if(clear(a,b)&&!seen.has(k)){seen.add(k);q.push([a,b]);}}}
 for(const t of bp.routeTargets)assert.ok(seen.has(t.x+','+t.z),'unreachable '+t.name);
 for(const v of bp.voxels.filter(v=>v.kind==='fixture'||v.kind==='decor'))assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>seen.has((v.x+a)+','+(v.z+b))),'inaccessible fixture '+v.role);
 return {id:bp.id,cells:m.size,unchangedOrExplicitYaw:old.size,pierCells:plan.addedCells,orientations:Object.keys(anchors).length,reachable:seen.size,targets:bp.routeTargets.length,correctedGates:[35,36],oldGatesClosed:[33,34]};
}

test('Frostden corrected doorway composition, source geometry only',()=>{const bp=getBuilder6FrostdenComposedCandidate();qualifyComposition(bp,getFrostdenDoorSuccessor(),ALTERNATE_ANCHORS[bp.id],BEARING_PLANS.find(p=>p.id===bp.id),assert);});
