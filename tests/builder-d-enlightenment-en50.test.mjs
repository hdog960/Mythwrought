import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn50Services} from '../src/building-pool/builder-d-enlightenment/en50-services.mjs';
import {getEn49Buildings} from '../src/building-pool/builder-d-enlightenment/en49-buildings.mjs';
import {getEn49En50EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en50-fixture-successor.mjs';
import {getEn50BearingSuccessors} from '../src/building-pool/builder-d-enlightenment/en50-bearing-successors.mjs';
const key=p=>p.join(',');
test('EN50 two independently authored service originals preserve exact canonical IDs and source access',()=>{
 const bs=getEn50Services();assert.deepEqual(bs.map(v=>v.id),['r1:bathhouse:desert:medium:002','r1:harbor-office:mountain:medium:003']);
 assert.deepEqual(bs.map(v=>v.placements.length),[7188,7601]);assert.deepEqual(bs.map(v=>v.walkable.length),[1552,1699]);
 for(const b of bs){assert.equal(b.worldPlacement,false);assert.equal(b.liveIntegration,false);const m=new Map(b.placements.map(v=>[key(v.at),v]));assert.equal(m.size,b.placements.length);const walk=new Set(b.walkable.map(key));
 for(const [x,y,z] of b.walkable){assert.ok(m.has(key([x,0,z])));assert.ok([1,2,3].every(h=>!m.has(key([x,h,z]))));}
 for(const v of b.placements.filter(p=>p.role==='roof'))assert.equal(m.get(key([v.at[0],v.at[1]-1,v.at[2]]))?.roofBacking,true);
 for(const p of b.portals)assert.ok(walk.has(key(p.at)));
 }
});
test('EN50 same-ID Grovefeather relocation and bounded bearing successors do not overwrite originals',()=>{
 const before=getEn49Buildings(),effective=getEn49En50EffectiveBuildings(),after=getEn50BearingSuccessors(),k=v=>[v.x,v.y,v.z].join(',');
 assert.deepEqual(after.map(v=>v.id),before.map(v=>v.id));assert.equal(before[0].voxels.find(v=>k(v)==='81,2,41').material,'pack4:057');assert.equal(effective[0].voxels.find(v=>k(v)==='84,2,41').material,'pack4:057');assert.ok(!effective[0].voxels.some(v=>k(v)==='81,2,41'));
 assert.deepEqual(after.map(v=>v.voxels.length),[23627,21274]);assert.deepEqual(after.map(v=>v.en50Bearing.sites.length),[48,48]);assert.deepEqual(after.map(v=>v.en50Bearing.reachable),[4396,3908]);
 for(const [i,v] of after.entries()){const map=new Map(v.voxels.map(x=>[k(x),x]));assert.equal(v.en50Bearing.quotaDelta,0);assert.equal(v.en50Bearing.added.length,192);for(const p of effective[i].voxels)assert.deepEqual(map.get(k(p)),p);}
});
