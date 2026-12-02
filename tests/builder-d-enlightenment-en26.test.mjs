import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn26Buildings} from '../src/building-pool/builder-d-enlightenment/en26-buildings.mjs';
import {getEn24Buildings} from '../src/building-pool/builder-d-enlightenment/en24-buildings.mjs';
const k=(x,y,z)=>[x,y,z].join(',');
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
test('EN26 reserved originals have actual connected floors and backed roofs',()=>{
 const bs=getEn26Buildings();
 assert.deepEqual(bs.map(b=>b.id),['r2:general-store:desert:small:03','r2:magic-shop:mountain:small:04']);
 for(const [i,b] of bs.entries()){
  const map=new Map(b.voxels.map(v=>[k(v.x,v.y,v.z),v]));
  assert.equal(map.size,b.voxels.length);assert.equal(map.size,[3162,3058][i]);
  assert.equal(b.worldPlaced,false);assert.equal(b.numericIdsAssigned,false);
  const floor=b.voxels.filter(v=>v.kind==='floor');
  assert.equal(floor.length,[627,616][i]);
  const clear=new Set(floor.filter(v=>!map.has(k(v.x,2,v.z))&&!map.has(k(v.x,3,v.z))).map(v=>[v.x,v.z].join(',')));
  const e=b.openings.find(o=>o.type==='entrance'),start=[e.x,e.z].join(',');
  assert.ok(clear.has(start));const seen=new Set([start]),q=[start];
  for(let j=0;j<q.length;j++){const [x,z]=q[j].split(',').map(Number);for(const [dx,dz] of dirs){const p=[x+dx,z+dz].join(',');if(clear.has(p)&&!seen.has(p)){seen.add(p);q.push(p);}}}
  assert.equal(seen.size,clear.size);assert.equal(seen.size,[458,462][i]);
  for(const t of b.routeTargets)assert.ok(seen.has([t.x,t.z].join(',')));
  for(const v of floor){assert.equal(map.get(k(v.x,0,v.z)).kind,'foundation');assert.equal(map.get(k(v.x,6,v.z)).role,'full oak deck');assert.equal(map.get(k(v.x,7,v.z)).role,'deck-backed roof covering');}
  for(const p of b.sourceSupportAudits)for(let y=2;y<=5;y++)assert.equal(map.get(k(p.x,y,p.z)).role,'roof bearing pier');
  for(const o of b.openings){if(o.type==='window'){assert.equal(map.get(k(o.x,3,o.z)).kind,'window');assert.equal(map.get(k(o.x,2,o.z)).kind,'wall');assert.equal(map.get(k(o.x,4,o.z)).kind,'wall');}else for(let y=2;y<=4;y++)assert.ok(!map.has(k(o.x,y,o.z)));}
 }
});
function shapes(b){const pts=b.voxels.filter(v=>v.kind==='floor').map(v=>[v.x,v.z]);return Array.from({length:8},(_,i)=>{const a=pts.map(([x,z])=>{if(i>=4)x=-x;for(let j=0;j<i%4;j++)[x,z]=[-z,x];return [x,z]});const lo=[0,1].map(k=>Math.min(...a.map(p=>p[k])));return new Set(a.map(p=>p.map((v,k)=>v-lo[k]).join(',')));});}
function compare(a,b){const base=shapes(b)[0];return Math.max(...shapes(a).map(s=>{let common=0;for(const p of s)if(base.has(p))common++;return common/(s.size+base.size-common);}));}
test('EN26 five original floor D4 comparisons below threshold',()=>{const a=getEn26Buildings();for(const b of a)for(const old of getEn24Buildings())assert.ok(compare(b,old)<.85);assert.ok(compare(a[0],a[1])<.85);});
