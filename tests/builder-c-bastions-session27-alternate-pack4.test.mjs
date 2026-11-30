import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession22Commerce,SPECS} from '../src/building-pool/builder-c-bastions/session22-commerce.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {planBuilderCExteriorDoorOverlay} from '../src/building-pool/builder-c-bastions/session6-exterior-doors.mjs';
import {planInteriorPairs} from '../src/building-pool/builder-c-bastions/session7-interior-doors.mjs';
const overlap=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+1e-7&&a[i]<b[i+3]-1e-7),shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
export function checkS22AlternatePack4(assert){return getBuilderCSession22Commerce().map((bp,i)=>{
const fixedSupportCells=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)).map(v=>[v.x,v.y,v.z]);
const e=planBuilderCExteriorDoorOverlay(bp,p2),inr=planInteriorPairs(bp,SPECS[i],p2);assert.ok(e.openClear&&e.closedBlocks);assert.equal(inr.unresolved.length,0);
const boxes=[...e.leaves.flatMap(l=>[false,true].flatMap(open=>p2.resolvePack2BuilderAsset(l.symbol,l.rotation,{open}).shape.boxes.map(b=>shift(b,l.at)))),...inr.pairs.flatMap(p=>[...p.opened,...p.closed])],sweeps=[e.sweep,...inr.pairs.map(p=>p.sweep)];
const candidates=bp.voxels.filter(v=>v.material.startsWith('pack4:')&&v.orientation===undefined);let comparisons=0;const rows=[];
for(const yaw of [1,2,3]){const placements=candidates.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:yaw,orientationProvenance:'candidate-only'}));const q=resolvePack4BuilderBlueprint({id:bp.id,placements},{fixedSupportCells,requireSupport:false});assert.equal(q.placements.length,candidates.length);
for(const v of q.placements){let hits=0;for(const a of v.physical.collision.map(b=>shift(b,v.at)))for(const b of [...boxes,...sweeps]){comparisons++;if(overlap(a,b))hits++;}rows.push({at:v.at,asset:v.asset,yaw,supported:v.supportVerified,hits});}}
return {id:bp.id,candidates:rows.length,comparisons,clearSupported:rows.filter(r=>r.supported&&r.hits===0).length,unsupported:rows.filter(r=>!r.supported),overlapping:rows.filter(r=>r.hits>0)};});}
test('S22 alternate Pack4 mount and door sweep candidates',()=>assert.deepEqual(checkS22AlternatePack4(assert),[{"id":"r2:jeweler:enchanted-forest:small:04","candidates":33,"comparisons":105000,"clearSupported":33,"unsupported":[],"overlapping":[]},{"id":"r2:tailor:snow:large:03","candidates":57,"comparisons":265500,"clearSupported":57,"unsupported":[],"overlapping":[]}]));
