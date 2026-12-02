import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession19RoofSuccessors} from '../src/building-pool/builder-c-bastions/session19-roof-support.mjs';
import {getBuilderCSession20RoofSuccessors} from '../src/building-pool/builder-c-bastions/session20-roof-support.mjs';
test('S20 preserves exact S19 geometry and access while reducing residual roof paths',()=>{
 const prior=getBuilderCSession19RoofSuccessors().slice(1),next=getBuilderCSession20RoofSuccessors();
 for(const [i,b] of next.entries()){const a=prior[i],d=b.roofBearingSuccessor,m=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));
 assert.equal(m.size,b.voxels.length);for(const v of a.voxels)assert.deepEqual(m.get([v.x,v.y,v.z].join(',')),v);
 assert.equal(b.id,a.id);assert.equal(d.quotaDelta,0);assert.equal(b.voxels.length-a.voxels.length,d.increment.addedCells);
 assert.equal(d.remainingReachable,[1751,1677][i]);assert.equal(d.increment.before.over5,[36,14][i]);assert.equal(d.after.over5,[1,2][i]);assert.equal(d.piers.length,[15,10][i]);assert.equal(d.structuralStrengthQualified,false);}
});
