import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn27Buildings} from '../src/building-pool/builder-d-enlightenment/en27-buildings.mjs';
import {getEn26Buildings} from '../src/building-pool/builder-d-enlightenment/en26-buildings.mjs';
import {resolvePack1BuilderFamily,pack1BuilderPlacementPlan} from '../src/block-packs/pack-1/builder-handoff.mjs';
import * as pack2 from '../src/builder-assets/pack2.mjs';
import {planPack3BuilderStructure} from '../src/builder-assets/pack3.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import {auditEn13Mixed} from '../src/building-pool/builder-d-enlightenment/en13-mixed-audit.mjs';
import {seatEn15Fixtures} from '../src/building-pool/builder-d-enlightenment/en15-mount-preview.mjs';
const k=(x,y,z)=>[x,y,z].join(',');
test('EN27 original source foundations, circulation and clear openings',()=>{
 const a=getEn27Buildings();
 assert.deepEqual(a.map(b=>b.id),['r2:pet-shop:snow:small:02','r2:potion-shop:temperate:small:04']);
 for(const [i,b] of a.entries()){
  const map=new Map(b.voxels.map(v=>[k(v.x,v.y,v.z),v]));assert.equal(map.size,[3531,2832][i]);assert.equal(map.size,b.voxels.length);assert.equal(b.worldPlaced,false);
  const floor=b.voxels.filter(v=>v.kind==='floor');assert.equal(floor.length,[704,550][i]);
  const clear=new Set(floor.filter(v=>!map.has(k(v.x,2,v.z))&&!map.has(k(v.x,3,v.z))).map(v=>[v.x,v.z].join(',')));
  const e=b.openings.find(o=>o.type==='entrance'),start=[e.x,e.z].join(',');assert.ok(clear.has(start));
  const q=[start],seen=new Set(q);for(let j=0;j<q.length;j++){const [x,z]=q[j].split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=[x+dx,z+dz].join(',');if(clear.has(p)&&!seen.has(p)){seen.add(p);q.push(p);}}}
  assert.equal(seen.size,clear.size);assert.equal(seen.size,[519,385][i]);for(const t of b.routeTargets)assert.ok(seen.has([t.x,t.z].join(',')));
  for(const v of floor){assert.equal(map.get(k(v.x,0,v.z)).kind,'foundation');assert.equal(map.get(k(v.x,6,v.z)).role,'full oak deck');assert.equal(map.get(k(v.x,7,v.z)).role,'deck-backed roof covering');}
  for(const p of b.sourceSupportAudits)for(let y=2;y<=5;y++)assert.equal(map.get(k(p.x,y,p.z)).role,'roof bearing pier');
  for(const o of b.openings){if(o.type==='window'){assert.equal(map.get(k(o.x,3,o.z)).kind,'window');assert.equal(map.get(k(o.x,2,o.z)).kind,'wall');assert.equal(map.get(k(o.x,4,o.z)).kind,'wall');}else for(let y=2;y<=4;y++)assert.ok(!map.has(k(o.x,y,o.z)));}
 }
});
test('EN26 actual Pack1–3 producers and static paired door geometry',()=>{
 const family=resolvePack1BuilderFamily('pack1:002');assert.equal(family.id,10);
 for(const [i,b] of getEn26Buildings().entries()){
  const map=new Map(b.voxels.map(v=>[k(v.x,v.y,v.z),v]));const f=b.voxels.filter(v=>v.kind==='foundation'),w=b.voxels.filter(v=>v.material==='pack2:013'),r=b.voxels.filter(v=>v.role==='deck-backed roof covering');
  assert.equal(f.length,[627,616][i]);for(const v of f){const p=pack1BuilderPlacementPlan(family.id,{cell:[v.x,v.y,v.z]});assert.ok(p.ok&&p.canonicalSchema1Only);assert.equal(map.get(k(v.x,v.y+1,v.z)).material,'pack2:013');}
  const oak=pack2.planPack2BuilderStructure(w.map(v=>({at:[v.x,v.y,v.z],asset:v.material})),{maxCells:w.length});assert.equal(oak.cells.length,[1876,1794][i]);assert.equal(oak.worldBoxes.length,oak.cells.length);for(const c of oak.cells)assert.equal(c.blockId,59);
  const roof=planPack3BuilderStructure(r.map(v=>({at:[v.x,v.y,v.z],asset:v.material})));assert.equal(roof.cells.length,f.length);assert.equal(roof.worldBoxes.length,[5643,4312][i]);for(const c of roof.cells){assert.equal(c.blockId,[109,111][i]);assert.equal(map.get(k(c.at[0],c.at[1]-1,c.at[2])).role,'full oak deck');assert.ok(c.shape.boxes.some(q=>q[1]===0&&q[3]>q[0]&&q[5]>q[2]));}
  const doors=auditEn13Pairs(b,pack2);assert.equal(doors.length,4);assert.ok(doors.every(d=>d.qualified&&d.largestClosedProjectedGap<.56));assert.equal(doors.flatMap(d=>d.leaves).length,16);
 }
});
test('EN26 actual mixed fixtures and source-only seating',()=>{
 for(const [i,b] of getEn26Buildings().entries()){
  const m=auditEn13Mixed({...b,reinforcement:{added:b.voxels.filter(v=>v.role==='roof bearing pier')}});assert.deepEqual(m.overlaps,[]);assert.equal(m.fixtureBoxes,340);assert.equal(m.comparisons,54775);assert.equal(m.pierComparisons,9520);
  const s=seatEn15Fixtures(b);assert.equal(s.mounts.length,4);assert.equal(s.solidComparisons,[325520,314704][i]);assert.equal(s.fixtureComparisons,28600);for(const m of s.mounts){assert.equal(m.contacts,4);assert.equal(m.mesh.vertexCount,624);assert.equal(m.runtimePlacement,false);}
 }
});
