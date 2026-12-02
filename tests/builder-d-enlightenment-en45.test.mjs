import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn45Buildings} from '../src/building-pool/builder-d-enlightenment/en45-buildings.mjs';
import {getEn43Buildings} from '../src/building-pool/builder-d-enlightenment/en43-buildings.mjs';
import {getEn43En45EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en45-bearing-successors.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
test('EN45 canonical originals and unique source cells',()=>{
 const b=getEn45Buildings();
 assert.deepEqual(b.map(x=>x.id),['r2:magic-shop:desert:large:01','r2:pet-shop:snow:large:04']);
 assert.deepEqual(b.map(x=>x.voxels.length),[19148,19926]);
 assert.deepEqual(b.map(x=>x.voxels.filter(v=>v.kind==='floor').length),[4168,4344]);
 assert.deepEqual(b.map(x=>x.rooms.length),[8,8]);
 for(const x of b){assert.equal(new Set(x.voxels.map(key)).size,x.voxels.length);assert.equal(x.creatorApproval,false);assert.equal(x.worldPlaced,false);}
});
test('EN45 bounded bearing additions retain predecessors and quota',()=>{
 const old=getEn43Buildings(),snapshot=JSON.stringify(old),next=getEn43En45EffectiveBuildings();
 assert.equal(JSON.stringify(getEn43Buildings()),snapshot);
 assert.deepEqual(next.map(b=>b.id),old.map(b=>b.id));
 assert.deepEqual(next.map(b=>b.voxels.length),[10098,18712]);
 assert.deepEqual(next.map(b=>b.en45Bearing.added.length),[40,64]);
 assert.deepEqual(next.map(b=>b.en45Bearing.before.over5),[204,630]);
 assert.deepEqual(next.map(b=>b.en45Bearing.after.over5),[0,75]);
 assert.deepEqual(next.map(b=>b.en45Bearing.after.over8),[0,0]);
 assert.deepEqual(next.map(b=>b.en45Bearing.reachable),[1695,3370]);
 for(let i=0;i<next.length;i++){const b=next[i],m=new Map(b.voxels.map(v=>[key(v),v]));for(const v of old[i].voxels)assert.deepEqual(m.get(key(v)),v);assert.equal(b.en45Bearing.quotaDelta,0);}
});
