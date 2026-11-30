import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession15RoofSuccessors} from '../src/building-pool/builder-c-bastions/session15-roof-support.mjs';
import {getBuilderCSession16Wintergate} from '../src/building-pool/builder-c-bastions/session16-roof-support.mjs';
test('S16 Wintergate incremental support preserves all prior cells and access',()=>{const prior=getBuilderCSession15RoofSuccessors()[0],next=getBuilderCSession16Wintergate(),d=next.roofBearingSuccessor,m=new Map(next.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));for(const v of prior.voxels)assert.deepEqual(m.get([v.x,v.y,v.z].join(',')),v);assert.equal(next.voxels.length,prior.voxels.length+d.increment.addedCells);assert.equal(d.increment.before.over5,48);assert.ok(d.after.over5<48);assert.equal(d.remainingReachable,prior.roofBearingSuccessor.remainingReachable-d.increment.piers.length);assert.equal(d.quotaDelta,0)});
