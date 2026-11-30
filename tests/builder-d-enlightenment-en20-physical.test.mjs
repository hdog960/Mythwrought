import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn20Buildings} from '../src/building-pool/builder-d-enlightenment/en20-buildings.mjs';
import {getEn19Buildings} from '../src/building-pool/builder-d-enlightenment/en19-buildings.mjs';
import {getEn17Buildings} from '../src/building-pool/builder-d-enlightenment/en17-buildings.mjs';
import {getEn18EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en18-fixture-relocation.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import {auditEn13Mixed} from '../src/building-pool/builder-d-enlightenment/en13-mixed-audit.mjs';
import {seatEn15Fixtures} from '../src/building-pool/builder-d-enlightenment/en15-mount-preview.mjs';
import * as pack2 from '../src/builder-assets/pack2.mjs';
import {resolvePack1BuilderFamily,pack1BuilderPlacementPlan} from '../src/block-packs/pack-1/builder-handoff.mjs';
import {planPack3BuilderStructure} from '../src/builder-assets/pack3.mjs';
test('EN20 physical static door assemblies',()=>{
 for(const [i,b] of getEn20Buildings().entries()){const r=auditEn13Pairs(b,pack2);assert.equal(r.length,[5,8][i]);assert.ok(r.every(v=>v.qualified&&v.leaves.length===4&&v.largestClosedProjectedGap<.56));}
});
test('EN19 effective mixed fixtures and seating previews',()=>{
 for(const [i,b] of getEn19Buildings().entries()){const r=auditEn13Mixed({...b,reinforcement:{added:b.voxels.filter(v=>v.role==='roof bearing pier')}});assert.equal(r.overlaps.length,0);assert.equal(r.mounts,[40,64][i]);const s=seatEn15Fixtures(b);assert.equal(s.mounts.length,3);assert.ok(s.mounts.every(m=>m.contacts>0&&m.runtimePlacement===false));}
});
test('EN17/18 producer foundations, full oak cells and deck-backed roofing',()=>{
 const a=resolvePack1BuilderFamily('pack1:002');assert.equal(a.id,10);assert.deepEqual(a.collision.boxes,[[0,0,0,1,1,1]]);
 const oak=pack2.resolvePack2BuilderAsset('pack2:013');assert.equal(oak.blockId,59);assert.deepEqual(oak.shape.boxes,[[0,0,0,1,1,1]]);
 for(const [i,b] of [...getEn17Buildings(),...getEn18EffectiveBuildings()].entries()){
 const map=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v])),foundation=b.voxels.filter(v=>v.kind==='foundation'),roof=b.voxels.filter(v=>v.role==='deck-backed roof covering'),woods=b.voxels.filter(v=>v.material==='pack2:013');
 assert.equal(foundation.length,[1182,1226,1467,545][i]);assert.equal(roof.length,foundation.length);
 for(const v of foundation){const q=pack1BuilderPlacementPlan(a.id,{cell:[v.x,v.y,v.z]});assert.ok(q.ok&&q.canonicalSchema1Only);assert.equal(map.get([v.x,v.y+1,v.z].join(',')).material,'pack2:013');assert.ok(q.shape.collision.boxes.some(q=>q[4]===1&&q[3]>q[0]&&q[5]>q[2]));}
 const w=pack2.planPack2BuilderStructure(woods.map(v=>({at:[v.x,v.y,v.z],asset:v.material})),{maxCells:woods.length});assert.equal(w.cells.length,[3384,3554,4078,1702][i]);assert.equal(w.worldBoxes.length,w.cells.length);
 const r=planPack3BuilderStructure(roof.map(v=>({at:[v.x,v.y,v.z],asset:v.material})));assert.equal(r.cells.length,roof.length);assert.equal(r.worldBoxes.length,[10638,11034,13203,4905][i]);for(const c of r.cells){assert.equal(c.blockId,109);assert.equal(map.get([c.at[0],c.at[1]-1,c.at[2]].join(',')).role,'full oak deck');assert.ok(c.shape.boxes.some(q=>q[1]===0&&q[3]>q[0]&&q[5]>q[2]));}
 }
});
