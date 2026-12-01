import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn43Buildings} from '../src/building-pool/builder-d-enlightenment/en43-buildings.mjs';
import {getEn41Buildings} from '../src/building-pool/builder-d-enlightenment/en41-buildings.mjs';
import {getEn41En43EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en43-bearing-successors.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
test('EN43 isolated canonical original geometry',()=>{
 const b=getEn43Buildings();
 assert.deepEqual(b.map(x=>x.id),['r2:pet-shop:enchanted-forest:medium:04','r2:magic-shop:temperate:large:02']);
 assert.deepEqual(b.map(x=>x.voxels.length),[10058,18648]);
 assert.deepEqual(b.map(x=>x.voxels.filter(v=>v.kind==='floor').length),[2115,4031]);
 assert.deepEqual(b.map(x=>x.rooms.length),[6,8]);
 for(const x of b){assert.equal(new Set(x.voxels.map(key)).size,x.voxels.length);assert.equal(x.creatorApproval,false);assert.equal(x.worldPlaced,false);}
});
test('EN43 same-ID bearing additions preserve original and routes',()=>{
 const old=getEn41Buildings(),snapshot=JSON.stringify(old),next=getEn41En43EffectiveBuildings();
 assert.equal(JSON.stringify(getEn41Buildings()),snapshot);
 assert.deepEqual(next.map(b=>b.id),old.map(b=>b.id));
 assert.deepEqual(next.map(b=>b.voxels.length),[10023,10094]);
 assert.deepEqual(next.map(b=>b.en43Bearing.added.length),[32,28]);
 assert.deepEqual(next.map(b=>b.en43Bearing.before.over5),[128,74]);
 assert.deepEqual(next.map(b=>b.en43Bearing.after.over5),[3,0]);
 assert.deepEqual(next.map(b=>b.en43Bearing.after.over8),[0,0]);
 assert.deepEqual(next.map(b=>b.en43Bearing.reachable),[1707,1696]);
 for(let i=0;i<next.length;i++){const b=next[i],m=new Map(b.voxels.map(v=>[key(v),v]));for(const v of old[i].voxels)assert.deepEqual(m.get(key(v)),v);assert.equal(b.en43Bearing.quotaDelta,0);}
});
