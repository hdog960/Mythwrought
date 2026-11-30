import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession14Commerce} from '../src/building-pool/builder-c-bastions/session14-commerce.mjs';
import {getBuilderCSession15RoofSuccessors} from '../src/building-pool/builder-c-bastions/session15-roof-support.mjs';
test('S15 same-ID roof successors preserve original voxels, routes and quota',()=>{const old=getBuilderCSession14Commerce(),next=getBuilderCSession15RoofSuccessors();for(let i=0;i<next.length;i++){const a=old[i],b=next[i],d=b.roofBearingSuccessor,m=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));for(const v of a.voxels)assert.deepEqual(m.get([v.x,v.y,v.z].join(',')),v);assert.equal(a.id,b.id);assert.equal(d.quotaDelta,0);assert.equal(b.voxels.length,a.voxels.length+d.addedCells);assert.equal(d.remainingReachable,d.priorReachable-d.piers.length);assert.ok(d.after.over5<d.before.over5);assert.equal(d.structuralStrengthQualified,false);}});
