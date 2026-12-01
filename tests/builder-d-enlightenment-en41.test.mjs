import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn41Buildings} from '../src/building-pool/builder-d-enlightenment/en41-buildings.mjs';
import {getEn40Buildings} from '../src/building-pool/builder-d-enlightenment/en40-buildings.mjs';
import {getEn40En41EffectiveBuildings,auditEn41Bearing} from '../src/building-pool/builder-d-enlightenment/en41-bearing-successors.mjs';

test('EN41 original canonical identities and unique authored cells',()=>{
 const bs=getEn41Buildings();
 assert.deepEqual(bs.map(b=>b.id),['r2:pet-shop:temperate:medium:03','r2:magic-shop:enchanted-forest:medium:04']);
 assert.deepEqual(bs.map(b=>b.voxels.length),[9991,10066]);
 assert.deepEqual(bs.map(b=>b.voxels.filter(v=>v.kind==='floor').length),[2112,2116]);
 assert.deepEqual(bs.map(b=>b.rooms.length),[6,7]);
 for(const b of bs){
  assert.equal(new Set(b.voxels.map(v=>[v.x,v.y,v.z].join(','))).size,b.voxels.length);
  assert.equal(b.worldPlaced,false);assert.equal(b.worldRegistration,false);
  assert.equal(b.creatorApproval,false);
 }
});

test('EN41 same-ID repairs preserve source and quota, improve grounded bearing',()=>{
 const prior=getEn40Buildings(),snapshot=JSON.stringify(prior),eff=getEn40En41EffectiveBuildings();
 assert.equal(JSON.stringify(getEn40Buildings()),snapshot);
 assert.deepEqual(eff.map(b=>b.id),prior.map(b=>b.id));
 assert.deepEqual(eff.map(b=>b.voxels.length),[9655,9483]);
 assert.deepEqual(eff.map(b=>b.reinforcement.added.length),[16,16]);
 assert.deepEqual(eff.map(b=>b.reinforcement.reachable),[1609,1580]);
 assert.deepEqual(prior.map(b=>auditEn41Bearing(b).over5),[34,98]);
 assert.deepEqual(eff.map(b=>auditEn41Bearing(b).over5),[8,30]);
 assert.deepEqual(eff.map(b=>auditEn41Bearing(b).max),[6,7]);
 for(const b of eff){
  assert.equal(b.reinforcement.quotaDelta,0);assert.equal(b.reinforcement.sourceOnly,true);
  assert.equal(b.creatorApproval,false);
 }
 assert.ok(prior[0].voxels.some(v=>v.x===62&&v.y===2&&v.z===46&&v.kind==='fixture'));
 assert.ok(eff[0].voxels.some(v=>v.x===62&&v.y===2&&v.z===41&&v.kind==='fixture'));
 assert.ok(!eff[0].voxels.some(v=>v.x===62&&v.y===2&&v.z===46&&v.kind==='fixture'));
});
