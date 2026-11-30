import test from 'node:test';import assert from 'node:assert/strict';
import {getBuilderCSession16Wintergate} from '../src/building-pool/builder-c-bastions/session16-roof-support.mjs';
import {getBuilderCSession17Wintergate} from '../src/building-pool/builder-c-bastions/session17-wintergate.mjs';
test('S17 final Wintergate bound preserves prior cells',()=>{const a=getBuilderCSession16Wintergate(),b=getBuilderCSession17Wintergate(),d=b.roofBearingSuccessor,m=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));for(const v of a.voxels)assert.deepEqual(m.get([v.x,v.y,v.z].join(',')),v);assert.equal(d.piers.length,20);assert.equal(d.after.over5,0);assert.equal(d.remainingReachable,a.roofBearingSuccessor.remainingReachable-4);assert.equal(d.quotaDelta,0);});
