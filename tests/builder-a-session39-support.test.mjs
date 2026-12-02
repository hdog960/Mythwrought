import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession37} from '../src/building-pool/builder-a/session37-commerce.mjs';
import {getBuilderASession39SupportSuccessors} from '../src/building-pool/builder-a/session39-support-successors.mjs';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
test('S39 exact primary and alternate successor preservation',()=>{for(const b of getBuilderASession39SupportSuccessors()){const old=getBuilderASession37().find(x=>x.id===b.id);assert.equal(b.voxels.length,old.voxels.length+4);assert.equal(auditResidualAlternatives(b).residual.length,0);const map=new Map(b.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const c of old.voxels)assert.deepEqual(map.get([c.x,c.y,c.z].join(',')),c);}});
