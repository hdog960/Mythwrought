import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn30Buildings} from '../src/building-pool/builder-d-enlightenment/en30-buildings.mjs';
import {getEn29Buildings} from '../src/building-pool/builder-d-enlightenment/en29-buildings.mjs';
import {resolvePack1BuilderFamily,pack1BuilderPlacementPlan} from '../src/block-packs/pack-1/builder-handoff.mjs';
import * as pack2 from '../src/builder-assets/pack2.mjs';
import {planPack3BuilderStructure} from '../src/builder-assets/pack3.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import {auditEn13Mixed} from '../src/building-pool/builder-d-enlightenment/en13-mixed-audit.mjs';
import {seatEn15Fixtures} from '../src/building-pool/builder-d-enlightenment/en15-mount-preview.mjs';
const k=(x,y,z)=>[x,y,z].join(',');
test('EN30 originals have complete foundations and connected clear floor',()=>{
 for(const [i,b] of getEn30Buildings().entries()){
 const m=new Map(b.voxels.map(v=>[k(v.x,v.y,v.z),v]));assert.equal(m.size,[3596,3591][i]);assert.equal(m.size,b.voxels.length);assert.equal(b.worldPlaced,false);
 const f=b.voxels.filter(v=>v.kind==='floor');assert.equal(f.length,[720,711][i]);
 const clear=new Set(f.filter(v=>![2,3,4].some(y=>m.has(k(v.x,y,v.z)))).map(v=>[v.x,v.z].join(',')));
 const e=b.openings.find(o=>o.type==='entrance'),start=[e.x,e.z].join(',');assert.ok(clear.has(start));const q=[start],seen=new Set(q);
 for(let j=0;j<q.length;j++){const [x,z]=q[j].split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=[x+dx,z+dz].join(',');if(clear.has(p)&&!seen.has(p)){seen.add(p);q.push(p);}}}
 assert.equal(seen.size,clear.size);assert.equal(seen.size,[534,518][i]);for(const t of b.routeTargets)assert.ok(seen.has([t.x,t.z].join(',')));
 for(const v of f){assert.equal(m.get(k(v.x,0,v.z)).kind,'foundation');assert.equal(m.get(k(v.x,6,v.z)).role,'full oak deck');assert.equal(m.get(k(v.x,7,v.z)).role,'deck-backed roof covering');}
 }
});
test('EN29 actual Pack1–3 producers and all original static pairs',()=>{
 const family=resolvePack1BuilderFamily('pack1:002');assert.equal(family.id,10);
 for(const [i,b] of getEn29Buildings().entries()){
 const m=new Map(b.voxels.map(v=>[k(v.x,v.y,v.z),v]));const f=b.voxels.filter(v=>v.kind==='foundation'),w=b.voxels.filter(v=>v.material==='pack2:013'),r=b.voxels.filter(v=>v.role==='deck-backed roof covering');
 assert.equal(f.length,[783,659][i]);for(const v of f){const p=pack1BuilderPlacementPlan(family.id,{cell:[v.x,v.y,v.z]});assert.ok(p.ok&&p.canonicalSchema1Only);assert.equal(m.get(k(v.x,v.y+1,v.z)).material,'pack2:013');}
 const oak=pack2.planPack2BuilderStructure(w.map(v=>({at:[v.x,v.y,v.z],asset:v.material})),{maxCells:w.length});assert.equal(oak.cells.length,[2251,1940][i]);assert.equal(oak.worldBoxes.length,oak.cells.length);for(const c of oak.cells)assert.equal(c.blockId,59);
 const roof=planPack3BuilderStructure(r.map(v=>({at:[v.x,v.y,v.z],asset:v.material})));assert.equal(roof.cells.length,f.length);assert.equal(roof.worldBoxes.length,[5481,5931][i]);for(const c of roof.cells){assert.equal(c.blockId,[111,109][i]);assert.equal(m.get(k(c.at[0],c.at[1]-1,c.at[2])).role,'full oak deck');assert.ok(c.shape.boxes.some(q=>q[1]===0&&q[3]>q[0]&&q[5]>q[2]));}
 const doors=auditEn13Pairs(b,pack2);assert.equal(doors.length,4);assert.ok(doors.every(d=>d.qualified&&d.largestClosedProjectedGap<.56));
 }
});
test('EN29 actual mixed fixtures and seating',()=>{
 for(const [i,b] of getEn29Buildings().entries()){
 const m=auditEn13Mixed({...b,reinforcement:{added:b.voxels.filter(v=>v.role==='roof bearing pier')}});assert.deepEqual(m.overlaps,[]);assert.equal(m.fixtureBoxes,[381,360][i]);assert.equal(m.comparisons,[69365,61725][i]);assert.equal(m.pierComparisons,[12192,10080][i]);
 const s=seatEn15Fixtures(b);assert.equal(s.mounts.length,4);assert.equal(s.solidComparisons,[396968,338832][i]);assert.equal(s.fixtureComparisons,[32864,30680][i]);for(const m of s.mounts){assert.equal(m.contacts,4);assert.equal(m.mesh.vertexCount,624);assert.equal(m.runtimePlacement,false);}
 }
});
