import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn51Services} from '../src/building-pool/builder-d-enlightenment/en51-services.mjs';
import {getEn50Services} from '../src/building-pool/builder-d-enlightenment/en50-services.mjs';
import {getEn50En51EffectiveServices} from '../src/building-pool/builder-d-enlightenment/en51-service-furniture.mjs';
import {getEn50BearingSuccessors} from '../src/building-pool/builder-d-enlightenment/en50-bearing-successors.mjs';
import {getEn51BearingSuccessors} from '../src/building-pool/builder-d-enlightenment/en51-bearing-successors.mjs';
const k=p=>p.join(',');
test('EN51 original service identities and source-only route/roof contracts',()=>{
 const bs=getEn51Services();assert.deepEqual(bs.map(v=>v.id),['r1:greenhouse:temperate:small:004','r1:fishing-lodge:desert:small:003']);
 assert.deepEqual(bs.map(v=>v.placements.length),[3990,3706]);assert.deepEqual(bs.map(v=>v.walkable.length),[690,698]);
 for(const b of bs){assert.equal(b.worldPlacement,false);assert.equal(b.liveIntegration,false);const m=new Map(b.placements.map(v=>[k(v.at),v]));assert.equal(m.size,b.placements.length);const walk=new Set(b.walkable.map(k));for(const [x,y,z] of b.walkable){assert.ok(m.has(k([x,0,z])));assert.ok([1,2,3].every(h=>!m.has(k([x,h,z]))));}for(const v of b.placements.filter(p=>p.role==='roof'))assert.equal(m.get(k([v.at[0],v.at[1]-1,v.at[2]]))?.roofBacking,true);for(const p of b.portals)assert.ok(walk.has(k(p.at)));}
});
test('EN51 semantic successors retain exact occupied positions and routes, matching fixture roles',()=>{
 const before=getEn50Services(),after=getEn50En51EffectiveServices();assert.deepEqual(after.map(v=>v.en51FurnitureCorrection.changes.length),[8,7]);
 for(const [i,b] of after.entries()){assert.equal(b.id,before[i].id);assert.equal(b.en51FurnitureCorrection.quotaDelta,0);assert.deepEqual(b.walkable,before[i].walkable);assert.deepEqual(b.placements.map(v=>v.at),before[i].placements.map(v=>v.at));for(const c of b.en51FurnitureCorrection.changes){assert.equal(before[i].placements.find(v=>k(v.at)===k(c.at)).asset,c.from);assert.equal(b.placements.find(v=>k(v.at)===k(c.at)).asset,c.to);}}
});
test('EN51 complete remaining bearing exceptions on exact EN50 successors',()=>{
 const before=getEn50BearingSuccessors(),after=getEn51BearingSuccessors(),key=v=>[v.x,v.y,v.z].join(',');
 assert.deepEqual(after.map(v=>v.en51Bearing.sites.length),[9,5]);assert.deepEqual(after.map(v=>v.voxels.length),[23663,21294]);assert.deepEqual(after.map(v=>v.en51Bearing.reachable),[4387,3903]);
 for(const [i,b] of after.entries()){assert.equal(b.id,before[i].id);assert.equal(b.en51Bearing.quotaDelta,0);let m=new Map(b.voxels.map(v=>[key(v),v]));for(const p of before[i].voxels)assert.deepEqual(m.get(key(p)),p);let floor=b.voxels.filter(v=>v.kind==='floor'),supports=floor.filter(v=>m.get(k([v.x,0,v.z]))?.material==='pack1:002'&&[1,2,3,4,5,6].every(y=>m.get(k([v.x,y,v.z]))?.material==='pack2:013'));assert.ok(floor.every(v=>supports.some(s=>Math.abs(s.x-v.x)+Math.abs(s.z-v.z)<=5)));}
});
