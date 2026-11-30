import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn34Buildings} from '../src/building-pool/builder-d-enlightenment/en34-buildings.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
test('EN34 independent original coordinates, full foundation/deck and three-high access',()=>{
 const expected=[[3784,755,557,36],[4012,812,614,33]];
 const buildings=getEn34Buildings();
 assert.equal(buildings.length,2);
 for(const [i,b] of buildings.entries()){
  const [cells,area,reachable,windows]=expected[i];
  const map=new Map(b.voxels.map(v=>[key(v.x,v.y,v.z),v]));
  assert.equal(b.voxels.length,cells);assert.equal(map.size,cells);
  assert.equal(b.rooms.length,4);assert.equal(b.sourceSupportAudits.length,8);
  assert.equal(b.openings.filter(o=>o.type==='window').length,windows);
  const doors=b.openings.filter(o=>o.type!=='window');assert.equal(doors.length,8);
  const floor=b.voxels.filter(v=>v.kind==='floor');assert.equal(floor.length,area);
  for(const v of floor){
   assert.equal(map.get(key(v.x,0,v.z))?.kind,'foundation');
   assert.equal(map.get(key(v.x,6,v.z))?.role,'full oak deck');
   assert.equal(map.get(key(v.x,7,v.z))?.role,'deck-backed roof covering');
  }
  const clear=(x,z)=>map.get(key(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!map.has(key(x,y,z)));
  const e=doors.find(o=>o.type==='entrance'),queue=[[e.x,e.z]],seen=new Set([key(e.x,1,e.z)]);
  assert.ok(clear(e.x,e.z));
  for(let n=0;n<queue.length;n++){const [x,z]=queue[n];for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+c,k=key(X,1,Z);if(clear(X,Z)&&!seen.has(k)){seen.add(k);queue.push([X,Z]);}}}
  assert.equal(seen.size,reachable);
  for(const t of [...b.routeTargets,...doors])assert.ok(seen.has(key(t.x,1,t.z)),b.id+' unreachable');
  assert.equal(b.worldPlaced,false);assert.equal(b.creatorApproval,false);
 }
});
