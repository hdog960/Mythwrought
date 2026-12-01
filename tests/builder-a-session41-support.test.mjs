import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession39} from '../src/building-pool/builder-a/session39-commerce.mjs';
import {getBuilderASession41SupportSuccessors} from '../src/building-pool/builder-a/session41-support-successors.mjs';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
test('S41 exact primary and alternate successor preservation',()=>{for(const b of getBuilderASession41SupportSuccessors()){const old=getBuilderASession39().find(x=>x.id===b.id);assert.equal(b.voxels.length,b.biome==='snow'?6889:5901);assert.equal(auditResidualAlternatives(b).residual.length,0);const map=new Map(b.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const c of old.voxels)assert.deepEqual(map.get([c.x,c.y,c.z].join(',')),c);}});
