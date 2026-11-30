import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession19RoofSuccessors} from '../src/building-pool/builder-c-bastions/session19-roof-support.mjs';
import {getBuilderCSession20RoofSuccessors} from '../src/building-pool/builder-c-bastions/session20-roof-support.mjs';
import {getBuilderCSession21RoofSuccessors} from '../src/building-pool/builder-c-bastions/session21-roof-support.mjs';
test('S21 alternative adjacent bearing positions preserve S20 geometry and close four residual paths',()=>{
 const prior=[getBuilderCSession19RoofSuccessors()[0],...getBuilderCSession20RoofSuccessors()],next=getBuilderCSession21RoofSuccessors();
 for(const [i,b] of next.entries()){const a=prior[i],d=b.roofBearingSuccessor,m=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));
 assert.equal(m.size,b.voxels.length);for(const v of a.voxels)assert.deepEqual(m.get([v.x,v.y,v.z].join(',')),v);
 assert.equal(b.id,a.id);assert.equal(d.quotaDelta,0);assert.equal(b.voxels.length-a.voxels.length,d.increment.addedCells);
 assert.equal(d.remainingReachable,[2818,1750,1675][i]);assert.equal(d.increment.before.over5,[1,1,2][i]);assert.equal(d.after.over5,0);assert.equal(d.piers.length,[20,16,12][i]);assert.equal(d.structuralStrengthQualified,false);}
});
