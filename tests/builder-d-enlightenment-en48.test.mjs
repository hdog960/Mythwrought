import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn46Buildings} from '../src/building-pool/builder-d-enlightenment/en46-buildings.mjs';
import {getEn48Buildings} from '../src/building-pool/builder-d-enlightenment/en48-buildings.mjs';
import {en47FixtureBoxes,en47PhysicalPairs} from '../src/building-pool/builder-d-enlightenment/en47-bearing-successors.mjs';
import {pack1BuilderShape} from '../src/block-packs/pack-1/builder-handoff.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
const k=(x,y,z)=>[x,y,z].join(','),hit=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]-1e-5&&a[i+3]>b[i]+1e-5),shift=(b,p)=>b.map((n,i)=>n+p[i%3]);
test('EN46 exact producer geometry and static paired leaves',()=>{
 const foundation=pack1BuilderShape(10),oak=resolvePack2BuilderAsset('pack2:013',0);
 assert.deepEqual(foundation.collision.boxes,[[0,0,0,1,1,1]]);assert.deepEqual(oak.shape.boxes,[[0,0,0,1,1,1]]);
 for(const [i,bp] of getEn46Buildings().entries()){
  const items=en47FixtureBoxes(bp),pairs=en47PhysicalPairs(bp),map=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v]));
  assert.equal(items.length,83);assert.equal(pairs.length,7);assert.equal(items.reduce((n,v)=>n+v.boxes.length,0),[786,744][i]);
  const solids=[];let roofs=0,wood=0,found=0;
  for(const v of bp.voxels){const at=[v.x,v.y,v.z];let boxes;
   if(v.material==='pack1:002'){found++;boxes=foundation.collision.boxes;}
   else if(v.material==='pack2:013'){wood++;boxes=oak.shape.boxes;}
   else if(v.material.startsWith('pack3:')){boxes=resolvePack3BuilderAsset(v.material,0).shape.boxes;assert.equal(map.get(k(v.x,v.y-1,v.z))?.material,'pack2:013');roofs+=boxes.length;}
   else continue;
   solids.push(...boxes.map(b=>shift(b,at)));
  }
  assert.equal(found,[3855,4185][i]);assert.equal(wood,[9842,10580][i]);assert.equal(roofs,[34695,29295][i]);
  for(let j=0;j<items.length;j++)for(const box of items[j].boxes){for(let n=j+1;n<items.length;n++)for(const q of items[n].boxes)assert.ok(!hit(box,q));for(const q of solids)assert.ok(!hit(box,q));}
  for(const p of pairs){assert.ok(p.qualified);for(const q of solids)assert.ok(!hit(p.sweep,q));}
 }
});
test('EN48 two original geometry candidates, all clear source routes',()=>{
 const b=getEn48Buildings();assert.deepEqual(b.map(x=>x.id),['r2:magic-shop:enchanted-forest:large:03','r2:pet-shop:mountain:large:02']);
 assert.deepEqual(b.map(x=>x.voxels.length),[20068,20186]);assert.deepEqual(b.map(x=>x.rooms.length),[8,8]);
 for(const [i,v] of b.entries()){const m=new Map(v.voxels.map(q=>[k(q.x,q.y,q.z),q]));assert.equal(m.size,v.voxels.length);assert.equal(v.creatorApproval,false);assert.equal(v.worldPlaced,false);
  const walk=(x,z)=>m.get(k(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!m.has(k(x,y,z))),e=v.openings.find(o=>o.type==='entrance'),q=[[e.x,e.z]],seen=new Set([k(e.x,1,e.z)]);assert.ok(walk(e.x,e.z));
  for(let j=0;j<q.length;j++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q[j][0]+dx,z=q[j][1]+dz,id=k(x,1,z);if(walk(x,z)&&!seen.has(id)){seen.add(id);q.push([x,z]);}}
  assert.equal(seen.size,[3751,3798][i]);assert.ok(v.voxels.filter(x=>x.kind==='floor').every(x=>!walk(x.x,x.z)||seen.has(k(x.x,1,x.z))));assert.ok([...v.routeTargets,...v.openings.filter(o=>o.type!=='window')].every(x=>seen.has(k(x.x,1,x.z))));
 }
});
