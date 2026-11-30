import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn03Theaters} from '../src/building-pool/builder-d-enlightenment/en03-theaters.mjs';
import {getEn04Theaters} from '../src/building-pool/builder-d-enlightenment/en04-theaters.mjs';
import {getEn05Buildings} from '../src/building-pool/builder-d-enlightenment/en05-buildings.mjs';
import {getEn06Buildings} from '../src/building-pool/builder-d-enlightenment/en06-buildings.mjs';
import {getEn07RoofRepairSuccessors} from '../src/building-pool/builder-d-enlightenment/en07-roof-repair.mjs';
test('EN07 same-ID roof contact scope and immutable source geometry',()=>{
 const old=[...getEn03Theaters(),...getEn04Theaters(),...getEn05Buildings(),...getEn06Buildings()];
 const next=getEn07RoofRepairSuccessors();
 assert.equal(next.length,8);let total=0;
 for(let i=0;i<old.length;i++){
  const a=old[i],b=next[i];assert.equal(a.id,b.id);
  const removed=a.voxels.filter(v=>v.kind==='roof'&&v.y===7&&v.role==='supported roof ridge');
  const kept=a.voxels.filter(v=>!(v.kind==='roof'&&v.y===7&&v.role==='supported roof ridge'));
  assert.deepEqual(b.voxels,kept);assert.deepEqual(b.openings,a.openings);assert.deepEqual(b.rooms,a.rooms);
  assert.deepEqual(b.routeTargets,a.routeTargets);assert.deepEqual(b.circulation,a.circulation);
  assert.equal(b.voxels.filter(v=>v.kind==='roof'&&v.y===7).length,0);
  assert.equal(b.repairProvenance.removedCells.length,removed.length);
  assert.equal(a.voxels.length-b.voxels.length,removed.length);
  total+=removed.length;
 }
 assert.equal(total,560);
});
