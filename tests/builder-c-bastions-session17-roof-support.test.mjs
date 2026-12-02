import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession16Commerce} from '../src/building-pool/builder-c-bastions/session16-commerce.mjs';
import {getBuilderCSession17RoofSuccessors} from '../src/building-pool/builder-c-bastions/session17-roof-support.mjs';
test('S17 same-ID roof successors preserve original voxels, routes and quota',()=>{const old=getBuilderCSession16Commerce(),next=getBuilderCSession17RoofSuccessors();for(let i=0;i<next.length;i++){const a=old[i],b=next[i],d=b.roofBearingSuccessor,m=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));for(const v of a.voxels)assert.deepEqual(m.get([v.x,v.y,v.z].join(',')),v);assert.equal(a.id,b.id);assert.equal(d.quotaDelta,0);assert.equal(b.voxels.length,a.voxels.length+d.addedCells);assert.equal(d.remainingReachable,d.priorReachable-d.piers.length);assert.ok(d.after.over5<d.before.over5);assert.equal(d.structuralStrengthQualified,false);}});
