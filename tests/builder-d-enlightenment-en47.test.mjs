import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn45Buildings} from '../src/building-pool/builder-d-enlightenment/en45-buildings.mjs';
import {getEn43En45EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en45-bearing-successors.mjs';
import {getEn44Buildings} from '../src/building-pool/builder-d-enlightenment/en44-buildings.mjs';
import {en47FixtureBoxes,en47PhysicalPairs,getEn47BearingSuccessors} from '../src/building-pool/builder-d-enlightenment/en47-bearing-successors.mjs';
import {pack1BuilderShape} from '../src/block-packs/pack-1/builder-handoff.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
const key=v=>[v.x,v.y,v.z].join(','),hit=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]-1e-5&&a[i+3]>b[i]+1e-5),offset=(b,p)=>b.map((v,i)=>v+p[i%3]);
test('EN45 five original pack producers and seated physical combinations',()=>{
 const b=getEn45Buildings(),expected=[[4168,10713,37512,99,919,8],[4344,11147,30408,91,879,9]];
 for(const [i,bp] of b.entries()){
 const [found,oak,roofBoxes,itemCount,boxCount,pairCount]=expected[i];
 const m=new Map(bp.voxels.map(v=>[key(v),v]));
 const foundation=pack1BuilderShape(10),wood=resolvePack2BuilderAsset('pack2:013',0);
 assert.equal(foundation.symbolicRef,'pack1:002');assert.deepEqual(foundation.collision.boxes,[[0,0,0,1,1,1]]);assert.equal(wood.blockId,59);assert.deepEqual(wood.shape.boxes,[[0,0,0,1,1,1]]);
 assert.equal(bp.voxels.filter(v=>v.material==='pack1:002').length,found);assert.equal(bp.voxels.filter(v=>v.material==='pack2:013').length,oak);
 let roofCount=0;for(const v of bp.voxels.filter(v=>v.material.startsWith('pack3:'))){const r=resolvePack3BuilderAsset(v.material,0);assert.ok(r.shape.boxes.some(b=>b[1]===0&&b[0]===0&&b[2]===0&&b[3]===1&&b[5]===1));assert.equal(m.get([v.x,v.y-1,v.z].join(','))?.material,'pack2:013');roofCount+=r.shape.boxes.length;}assert.equal(roofCount,roofBoxes);
 const items=en47FixtureBoxes(bp),pairs=en47PhysicalPairs(bp);assert.equal(items.length,itemCount);assert.equal(items.reduce((n,v)=>n+v.boxes.length,0),boxCount);assert.equal(pairs.length,pairCount);
 for(const item of items.filter(v=>v.ref.startsWith('pack5:')))assert.ok(item.boxes.some(b=>Math.abs(b[1]-item.at[1])<1e-8));
 for(let a=0;a<items.length;a++)for(const box of items[a].boxes){
  for(let c=a+1;c<items.length;c++)for(const q of items[c].boxes)assert.ok(!hit(box,q),'interfixture');
  for(let x=Math.floor(box[0]);x<=Math.floor(box[3]);x++)for(let y=Math.floor(box[1]);y<=Math.floor(box[4]);y++)for(let z=Math.floor(box[2]);z<=Math.floor(box[5]);z++){const v=m.get([x,y,z].join(','));if(v&&/^pack[12]:/.test(v.material))assert.ok(!hit(box,offset([0,0,0,1,1,1],[x,y,z])),'solid collision');}
 }
 }
});
test('EN47 three same-ID repairs clear actual producer and door boxes',()=>{
 const old=[getEn43En45EffectiveBuildings().find(b=>b.id==='r2:magic-shop:temperate:large:02'),...getEn44Buildings()],snapshot=JSON.stringify(old),next=getEn47BearingSuccessors();
 assert.deepEqual(next.map(x=>x.en47Bearing.before.over5),[75,810,494]);assert.deepEqual(next.map(x=>x.en47Bearing.after.over5),[0,0,0]);assert.deepEqual(next.map(x=>x.en47Bearing.after.over8),[0,0,0]);assert.deepEqual(next.map(x=>x.en47Bearing.added.length),[64,152,104]);assert.deepEqual(next.map(x=>x.voxels.length),[18776,18219,17742]);assert.deepEqual(next.map(x=>x.en47Bearing.reachable),[3354,3297,3161]);
 for(const [i,b] of next.entries()){assert.equal(b.id,old[i].id);assert.equal(b.en47Bearing.quotaDelta,0);const map=new Map(b.voxels.map(v=>[key(v),v]));for(const v of old[i].voxels)assert.deepEqual(map.get(key(v)),v);}
 assert.equal(JSON.stringify(old),snapshot);
});
