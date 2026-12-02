import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession35SupportSuccessors} from '../src/building-pool/builder-a/session35-support-successors.mjs';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
test('S35 exact bounded support successors',()=>{const bs=getBuilderASession35SupportSuccessors();assert.deepEqual(bs.map(b=>b.voxels.length),[11054,6417]);for(const b of bs)assert.equal(auditResidualAlternatives(b).residual.length,0);});
