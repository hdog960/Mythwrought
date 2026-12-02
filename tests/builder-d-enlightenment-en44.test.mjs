import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn44Buildings} from '../src/building-pool/builder-d-enlightenment/en44-buildings.mjs';
import {getEn42Buildings} from '../src/building-pool/builder-d-enlightenment/en42-buildings.mjs';
import {getEn41En43EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en43-bearing-successors.mjs';
import {getEn42En44EffectiveBuildings,getEn41En44EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en44-bearing-successors.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
test('EN44 reserved originals retain canonical source identity and unique cells',()=>{
 const b=getEn44Buildings();
 assert.deepEqual(b.map(x=>x.id),['r2:potion-shop:mountain:large:02','r2:bakery:snow:large:04']);
 assert.deepEqual(b.map(x=>x.voxels.length),[18067,17638]);
 assert.deepEqual(b.map(x=>x.voxels.filter(v=>v.kind==='floor').length),[3932,3805]);
 assert.deepEqual(b.map(x=>x.rooms.length),[7,8]);
 for(const x of b){assert.equal(new Set(x.voxels.map(key)).size,x.voxels.length);assert.equal(x.creatorApproval,false);assert.equal(x.worldPlaced,false);}
});
test('EN44 bearing closure adds only safe scoped same-ID cells',()=>{
 const prev=getEn41En43EffectiveBuildings(),old=[...getEn42Buildings(),prev[0]],next=[...getEn42En44EffectiveBuildings(),getEn41En44EffectiveBuildings()[0]];
 assert.deepEqual(getEn41En44EffectiveBuildings()[1],prev[1]);
 assert.deepEqual(next.map(b=>b.id),old.map(b=>b.id));
 assert.deepEqual(next.map(b=>b.voxels.length),[8623,8523,10031]);
 assert.deepEqual(next.map(b=>b.en44Bearing.added.length),[20,20,8]);
 assert.deepEqual(next.map(b=>b.en44Bearing.before.over5),[63,60,3]);
 assert.deepEqual(next.map(b=>b.en44Bearing.after.over5),[0,0,0]);
 assert.deepEqual(next.map(b=>b.en44Bearing.after.max),[5,5,5]);
 assert.deepEqual(next.map(b=>b.en44Bearing.reachable),[1423,1402,1705]);
 for(let i=0;i<next.length;i++){const b=next[i],m=new Map(b.voxels.map(v=>[key(v),v]));for(const v of old[i].voxels)assert.deepEqual(m.get(key(v)),v);assert.equal(b.en44Bearing.quotaDelta,0);}
 assert.deepEqual(next[2].en43Bearing,prev[0].en43Bearing);
});
