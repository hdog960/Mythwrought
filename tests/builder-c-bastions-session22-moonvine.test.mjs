import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession13RoofSuccessor} from '../src/building-pool/builder-c-bastions/session13-roof-support.mjs';
import {getBuilderCSession22Moonvine} from '../src/building-pool/builder-c-bastions/session22-moonvine.mjs';
test('S22 Moonvine alternative grounded bearing preserves predecessor and clears last residual',()=>{const a=getBuilderCSession13RoofSuccessor(),b=getBuilderCSession22Moonvine(),d=b.roofBearingSuccessor,m=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));assert.equal(m.size,b.voxels.length);for(const v of a.voxels)assert.deepEqual(m.get([v.x,v.y,v.z].join(',')),v);assert.equal(b.id,a.id);assert.equal(d.quotaDelta,0);assert.equal(b.voxels.length-a.voxels.length,4);assert.equal(d.remainingReachable,1408);assert.equal(d.increment.before.over5,1);assert.equal(d.after.over5,0);assert.equal(d.after.max,5);assert.equal(d.piers.length,10);assert.equal(d.structuralStrengthQualified,false);});
