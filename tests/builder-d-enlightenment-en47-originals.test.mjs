import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn46Buildings} from '../src/building-pool/builder-d-enlightenment/en46-buildings.mjs';
import {getEn47Buildings} from '../src/building-pool/builder-d-enlightenment/en47-buildings.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
test('EN47 two exclusive original geometries and complete source room access',()=>{
 const b=getEn47Buildings();assert.deepEqual(b.map(v=>v.id),['r2:pet-shop:desert:large:01','r2:bakery:mountain:large:02']);assert.deepEqual(b.map(v=>v.voxels.length),[19959,20206]);assert.deepEqual(b.map(v=>v.rooms.length),[7,8]);
 for(const [i,v] of b.entries()){const m=new Map(v.voxels.map(q=>[key(q.x,q.y,q.z),q]));assert.equal(m.size,v.voxels.length);assert.equal(v.worldPlaced,false);assert.equal(v.creatorApproval,false);assert.equal(v.numericIdsAssigned,false);const walk=(x,z)=>m.get(key(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!m.has(key(x,y,z)));const e=v.openings.find(o=>o.type==='entrance'),q=[[e.x,e.z]],seen=new Set([key(e.x,1,e.z)]);assert.ok(walk(e.x,e.z));
 for(let j=0;j<q.length;j++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q[j][0]+dx,z=q[j][1]+dz,k=key(x,1,z);if(walk(x,z)&&!seen.has(k)){seen.add(k);q.push([x,z]);}}
 assert.equal(seen.size,[3754,3829][i]);assert.ok(v.voxels.filter(x=>x.kind==='floor').every(x=>!walk(x.x,x.z)||seen.has(key(x.x,1,x.z))));assert.ok([...v.routeTargets,...v.openings.filter(o=>o.type!=='window')].every(x=>seen.has(key(x.x,1,x.z))));}
});
test('EN46 and EN47 category-specific source schema contract, no integration',()=>{
 const required={'pet-shop':['sales-floor','service-counter','empty-animal-display','storage'],'magic-shop':['sales-floor','service-counter','arcane-display','storage'],'bakery':['sales-floor','service-counter','oven','food-preparation','storage']};
 for(const b of [...getEn46Buildings(),...getEn47Buildings()]){const uses=new Set(b.rooms.flatMap(r=>r.uses)),seen=new Set(['exterior']);assert.ok(required[b.category].every(x=>uses.has(x)));for(let i=0;i<b.circulation.length;i++)for(const e of b.circulation){assert.ok(e.from==='exterior'||uses.has(e.from));assert.ok(uses.has(e.to));if(seen.has(e.from))seen.add(e.to);}
 assert.ok(b.rooms.every(r=>r.uses.some(x=>seen.has(x))));assert.equal(b.schema,'mythwrought.building-pool.roadmap-2.v1');assert.equal(b.isolated,true);assert.equal(b.worldPlaced,false);assert.equal(b.numericIdsAssigned,false);assert.ok(b.voxels.every(v=>b.unresolvedDependencies.some(d=>d.ref===v.material)));assert.ok(b.openings.filter(o=>o.doorSymbol).every(o=>b.unresolvedDependencies.some(d=>d.ref===o.doorSymbol)));}
});
