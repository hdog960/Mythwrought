import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession16Wintergate} from '../src/building-pool/builder-c-bastions/session16-roof-support.mjs';
import {getBuilderCSession17Wintergate} from '../src/building-pool/builder-c-bastions/session17-wintergate.mjs';
import {SPECS} from '../src/building-pool/builder-c-bastions/session14-commerce.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {planBuilderCExteriorDoorOverlay} from '../src/building-pool/builder-c-bastions/session6-exterior-doors.mjs';
import {planInteriorPairs} from '../src/building-pool/builder-c-bastions/session7-interior-doors.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
const overlap=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+1e-7&&a[i]<b[i+3]-1e-7),shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
test('S16 and S17 incremental Wintergate piers versus actual fixture and door boxes and sweeps',()=>{
 const totals=[];
 for(const bp of [getBuilderCSession16Wintergate(),getBuilderCSession17Wintergate()]){
 const piers=bp.roofBearingSuccessor.increment.piers.flatMap(({x,z})=>[2,3,4,5].map(y=>[x,y,z,x+1,y+1,z+1]));
 const placements=bp.voxels.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation??0,orientationProvenance:v.orientation===undefined?'default-preview-only':'authored'})),fixedSupportCells=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)).map(v=>[v.x,v.y,v.z]);
 const p4=resolvePack4BuilderBlueprint({id:bp.id,placements},{fixedSupportCells,requireSupport:true}).placements.flatMap(v=>v.physical.collision.map(b=>shift(b,v.at)));
 const p5=bp.voxels.filter(v=>v.material.startsWith('pack5:')).flatMap(v=>orientedParts(v.material==='pack5:084'?getResidentialFurniture(v.material,'scholar-oak-stack'):getShopFixture(v.material,v.material==='pack5:086'?'ledger-service':'curio-arcade'),0).flatMap(part=>part.collisionBoxes.map(b=>shift(b,part.cell.map((n,i)=>n+[v.x,v.y,v.z][i])))));
 const ex=planBuilderCExteriorDoorOverlay(bp,p2),inr=planInteriorPairs(bp,SPECS[0],p2);assert.ok(ex.openClear&&ex.closedBlocks);assert.equal(inr.unresolved.length,0);
 const doors=[...ex.leaves.flatMap(l=>[false,true].flatMap(open=>p2.resolvePack2BuilderAsset(l.symbol,l.rotation,{open}).shape.boxes.map(b=>shift(b,l.at)))),...inr.pairs.flatMap(p=>[...p.opened,...p.closed])],sweeps=[ex.sweep,...inr.pairs.map(p=>p.sweep)];
 totals.push([piers.length,p4.length,p5.length,doors.length,sweeps.length]);for(const a of piers)for(const b of [...p4,...p5,...doors,...sweeps])assert.ok(!overlap(a,b));
 }assert.deepEqual(totals,[[32,520,104,264,11],[16,520,104,264,11]]);
});
