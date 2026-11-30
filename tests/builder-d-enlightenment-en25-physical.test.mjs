import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn24EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en24-cabinet-relocation.mjs';
import {resolvePack1BuilderFamily,pack1BuilderPlacementPlan} from '../src/block-packs/pack-1/builder-handoff.mjs';
import {planPack2BuilderStructure} from '../src/builder-assets/pack2.mjs';
import {planPack3BuilderStructure} from '../src/builder-assets/pack3.mjs';
import {auditEn13Mixed} from '../src/building-pool/builder-d-enlightenment/en13-mixed-audit.mjs';
import {seatEn15Fixtures} from '../src/building-pool/builder-d-enlightenment/en15-mount-preview.mjs';

test('EN25 effective bank and snow lodge foundation, oak and biome roof producers',()=>{
 const family=resolvePack1BuilderFamily('pack1:002');assert.equal(family.id,10);
 for(const [i,b] of getEn24EffectiveBuildings().entries()){
  const map=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));
  const foundations=b.voxels.filter(v=>v.kind==='foundation');
  const oak=b.voxels.filter(v=>v.material==='pack2:013');
  const roofs=b.voxels.filter(v=>v.role==='deck-backed roof covering');
  assert.equal(foundations.length,[1475,612][i]);
  for(const v of foundations){
   const q=pack1BuilderPlacementPlan(family.id,{cell:[v.x,v.y,v.z]});
   assert.ok(q.ok&&q.canonicalSchema1Only);
   assert.equal(map.get([v.x,v.y+1,v.z].join(',')).material,'pack2:013');
  }
  const w=planPack2BuilderStructure(oak.map(v=>({at:[v.x,v.y,v.z],asset:v.material})),{maxCells:oak.length});
  assert.equal(w.cells.length,[4053,1876][i]);assert.equal(w.worldBoxes.length,w.cells.length);
  for(const c of w.cells)assert.equal(c.blockId,59);
  const r=planPack3BuilderStructure(roofs.map(v=>({at:[v.x,v.y,v.z],asset:v.material})));
  assert.equal(r.cells.length,foundations.length);assert.equal(r.worldBoxes.length,[13275,4284][i]);
  for(const c of r.cells){
   assert.equal(c.blockId,[109,111][i]);
   assert.equal(map.get([c.at[0],c.at[1]-1,c.at[2]].join(',')).role,'full oak deck');
   assert.ok(c.shape.boxes.some(q=>q[1]===0&&q[3]>q[0]&&q[5]>q[2]));
  }
 }
});
test('EN25 effective mixed fixtures and source-only seating',()=>{
 for(const [i,b] of getEn24EffectiveBuildings().entries()){
  const mixed=auditEn13Mixed({...b,reinforcement:{added:b.voxels.filter(v=>v.role==='roof bearing pier')}});
  assert.deepEqual(mixed.overlaps,[]);
  assert.equal(mixed.fixtureBoxes,[541,388][i]);
  assert.equal(mixed.comparisons,[142101,72010][i]);
  assert.equal(mixed.pierComparisons,[28132,10864][i]);
  const seats=seatEn15Fixtures(b);
  assert.equal(seats.mounts.length,[2,4][i]);
  assert.equal(seats.solidComparisons,[364156,322400][i]);
  assert.equal(seats.fixtureComparisons,[26104,33592][i]);
  for(const m of seats.mounts){assert.equal(m.contacts,4);assert.equal(m.mesh.vertexCount,624);assert.equal(m.runtimePlacement,false);}
 }
});
