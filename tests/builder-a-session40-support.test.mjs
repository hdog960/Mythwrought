import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession38} from '../src/building-pool/builder-a/session38-commerce.mjs';
import {getBuilderASession40SupportSuccessors} from '../src/building-pool/builder-a/session40-support-successors.mjs';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
test('S40 exact Glimmerbranch successor preservation',()=>{const [b]=getBuilderASession40SupportSuccessors(),old=getBuilderASession38().find(x=>x.id===b.id);assert.equal(b.voxels.length,6477);assert.equal(auditResidualAlternatives(b).residual.length,0);const map=new Map(b.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const c of old.voxels)assert.deepEqual(map.get([c.x,c.y,c.z].join(',')),c);});
