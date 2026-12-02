import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession12RoofSuccessors} from '../src/building-pool/builder-c-bastions/session12-roof-support.mjs';
import {getBuilderCSession13RoofSuccessor} from '../src/building-pool/builder-c-bastions/session13-roof-support.mjs';
test('S13 Moonvine retains the effective S12 geometry and one additional bounded pier',()=>{const prior=getBuilderCSession12RoofSuccessors()[0],next=getBuilderCSession13RoofSuccessor(),d=next.roofBearingSuccessor,m=new Map(next.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));for(const v of prior.voxels)assert.deepEqual(m.get([v.x,v.y,v.z].join(',')),v);assert.equal(next.voxels.length,prior.voxels.length+4);assert.equal(d.piers.length,9);assert.equal(d.addedCells,36);assert.equal(d.after.over5,1);assert.equal(d.remainingReachable,1409);assert.equal(d.quotaDelta,0);assert.equal(d.structuralStrengthQualified,false)});
