import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession33SupportSuccessors} from '../src/building-pool/builder-a/session33-support-successors.mjs';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
test('S33 exact bounded support successors',()=>{const bs=getBuilderASession33SupportSuccessors();assert.deepEqual(bs.map(b=>b.voxels.length),[5989,13028]);for(const b of bs)assert.equal(auditResidualAlternatives(b).residual.length,0);});
