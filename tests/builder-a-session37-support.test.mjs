import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession35} from '../src/building-pool/builder-a/session35-commerce.mjs';
import {getBuilderASession37SupportSuccessors} from '../src/building-pool/builder-a/session37-support-successors.mjs';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
test('S37 Fernhaven exact bounded successor',()=>{const [b]=getBuilderASession37SupportSuccessors(),old=getBuilderASession35().find(x=>x.id===b.id);assert.equal(b.voxels.length,6687);assert.equal(auditResidualAlternatives(b).residual.length,0);const map=new Map(b.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const c of old.voxels)assert.deepEqual(map.get([c.x,c.y,c.z].join(',')),c);});
