import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn46Buildings} from '../src/building-pool/builder-d-enlightenment/en46-buildings.mjs';
const k=(x,y,z)=>[x,y,z].join(',');
test('EN46 distinct provisional original coordinate geometry and reachable room routes',()=>{
 const b=getEn46Buildings();
 assert.deepEqual(b.map(x=>x.id),['r2:pet-shop:temperate:large:02','r2:magic-shop:snow:large:04']);
 assert.deepEqual(b.map(x=>x.voxels.length),[17635,19033]);
 assert.deepEqual(b.map(x=>x.voxels.filter(v=>v.kind==='floor').length),[3855,4185]);
 assert.deepEqual(b.map(x=>x.rooms.length),[7,7]);
 assert.deepEqual(b.map(x=>x.openings.filter(o=>o.type==='window').length),[62,64]);
 for(const [i,x] of b.entries()){
   const m=new Map(x.voxels.map(v=>[k(v.x,v.y,v.z),v]));
   assert.equal(m.size,x.voxels.length);
   assert.equal(x.creatorApproval,false);assert.equal(x.worldPlaced,false);assert.equal(x.numericIdsAssigned,false);
   for(const v of x.voxels){assert.ok(['x','y','z'].every(c=>Number.isInteger(v[c])&&v[c]>=0&&v[c]<x.extents[c]));}
   const walk=(a,z)=>m.get(k(a,1,z))?.kind==='floor'&&[2,3,4].every(y=>!m.has(k(a,y,z)));
   const e=x.openings.find(o=>o.type==='entrance'),q=[[e.x,e.z]],seen=new Set([k(e.x,1,e.z)]);
   assert.ok(walk(e.x,e.z));
   for(let j=0;j<q.length;j++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=q[j][0]+dx,z=q[j][1]+dz,p=k(a,1,z);if(walk(a,z)&&!seen.has(p)){seen.add(p);q.push([a,z]);}}
   assert.equal(seen.size,[3289,3601][i]);
   for(const v of x.voxels.filter(v=>v.kind==='floor'))if(walk(v.x,v.z))assert.ok(seen.has(k(v.x,1,v.z)));
   for(const t of [...x.routeTargets,...x.openings.filter(o=>o.type!=='window')])assert.ok(seen.has(k(t.x,1,t.z)));
   for(const t of x.openings.filter(o=>o.type==='window'))assert.equal(m.get(k(t.x,t.y,t.z))?.material,t.material);
 }
});
