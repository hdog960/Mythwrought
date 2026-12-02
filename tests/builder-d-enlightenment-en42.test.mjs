import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn42Buildings} from '../src/building-pool/builder-d-enlightenment/en42-buildings.mjs';
import {getEn40En41EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en41-bearing-successors.mjs';
import {getEn40En42EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en42-bearing-closure.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
test('EN42 new originals preserve canonical allocation and unique source cells',()=>{
 const b=getEn42Buildings();
 assert.deepEqual(b.map(x=>x.id),['r2:potion-shop:enchanted-forest:medium:04','r2:bakery:enchanted-forest:medium:04']);
 assert.deepEqual(b.map(x=>x.voxels.length),[8603,8503]);
 assert.deepEqual(b.map(x=>x.voxels.filter(v=>v.kind==='floor').length),[1795,1772]);
 for(const x of b){assert.equal(new Set(x.voxels.map(key)).size,x.voxels.length);assert.equal(x.rooms.length,6);assert.equal(x.creatorApproval,false);assert.equal(x.worldPlaced,false);}
});
test('EN42 closes residual bearing without overwriting EN41 geometry or quota',()=>{
 const old=getEn40En41EffectiveBuildings(),before=JSON.stringify(old),next=getEn40En42EffectiveBuildings();
 assert.equal(JSON.stringify(getEn40En41EffectiveBuildings()),before);
 assert.deepEqual(next.map(b=>b.id),old.map(b=>b.id));
 assert.deepEqual(next.map(b=>b.voxels.length),[9667,9503]);
 assert.deepEqual(next.map(b=>b.residualBearing.added.length),[12,20]);
 assert.deepEqual(next.map(b=>b.residualBearing.before.over5),[8,30]);
 assert.deepEqual(next.map(b=>b.residualBearing.after.over5),[0,0]);
 assert.deepEqual(next.map(b=>b.residualBearing.after.max),[5,5]);
 assert.deepEqual(next.map(b=>b.residualBearing.reachable),[1606,1575]);
 for(let i=0;i<next.length;i++){const b=next[i],m=new Map(b.voxels.map(v=>[key(v),v]));for(const v of old[i].voxels)assert.deepEqual(m.get(key(v)),v);assert.equal(b.residualBearing.quotaDelta,0);assert.deepEqual(b.reinforcement,old[i].reinforcement);}
 assert.deepEqual(next[0].fixtureRelocation,old[0].fixtureRelocation);
});
