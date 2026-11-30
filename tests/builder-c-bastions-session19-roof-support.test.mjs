import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession18Sunspire} from '../src/building-pool/builder-c-bastions/session18-sunspire.mjs';
import {getBuilderCSession17Commerce} from '../src/building-pool/builder-c-bastions/session17-commerce.mjs';
import {getBuilderCSession19RoofSuccessors} from '../src/building-pool/builder-c-bastions/session19-roof-support.mjs';
test('S19 bounded support preserves original and effective voxels and source access',()=>{
 const prior=[getBuilderCSession18Sunspire(),...getBuilderCSession17Commerce()],next=getBuilderCSession19RoofSuccessors();
 for(const [i,b] of next.entries()){
  const a=prior[i],d=b.roofBearingSuccessor,m=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));
  assert.equal(m.size,b.voxels.length);for(const v of a.voxels)assert.deepEqual(m.get([v.x,v.y,v.z].join(',')),v);
  assert.equal(b.id,a.id);assert.equal(d.quotaDelta,0);assert.equal(b.voxels.length-a.voxels.length,d.increment.addedCells);
  assert.equal(d.remainingReachable,[2819,1758,1679][i]);assert.equal(d.increment.before.over5,[8,235,191][i]);assert.equal(d.after.over5,[1,36,14][i]);
  assert.equal(d.piers.length,[19,8,8][i]);assert.equal(d.structuralStrengthQualified,false);
 }
});
