import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn49Buildings} from '../src/building-pool/builder-d-enlightenment/en49-buildings.mjs';
import {getEn48Buildings} from '../src/building-pool/builder-d-enlightenment/en48-buildings.mjs';
import {relocateEn49Moonroot} from '../src/building-pool/builder-d-enlightenment/en49-fixture-successor.mjs';
import {en47FixtureBoxes,en47PhysicalPairs} from '../src/building-pool/builder-d-enlightenment/en47-bearing-successors.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
test('EN49 final two preliminary commercial identities are independent original sources',()=>{
 const b=getEn49Buildings();assert.deepEqual(b.map(v=>v.id),['r2:pet-shop:enchanted-forest:large:03','r2:bakery:desert:large:01']);
 assert.deepEqual(b.map(v=>v.voxels.length),[23435,21082]);assert.deepEqual(b.map(v=>v.rooms.length),[9,8]);
 for(const v of b){assert.equal(new Set(v.voxels.map(key)).size,v.voxels.length);assert.equal(v.worldPlaced,false);assert.equal(v.creatorApproval,false);}
});
test('EN49 Moonroot exact same-ID correction preserves immutable predecessor and paired clearance',()=>{
 const original=getEn48Buildings()[0],before=JSON.stringify(original),effective=relocateEn49Moonroot(original);
 assert.equal(effective.id,original.id);assert.equal(effective.voxels.length,20068);assert.equal(effective.en49FixtureRelocation.quotaDelta,0);assert.equal(effective.en49FixtureRelocation.reachable,3751);
 const m=new Map(effective.voxels.map(v=>[key(v),v]));assert.equal(m.has('83,2,60'),false);assert.equal(m.get('86,2,60').material,'pack4:057');
 assert.equal(en47FixtureBoxes(effective).length,91);assert.equal(en47PhysicalPairs(effective).length,8);assert.equal(JSON.stringify(original),before);
});
