import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession34SupportSuccessors} from '../src/building-pool/builder-a/session34-support-successors.mjs';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
test('S34 exact bounded support successor',()=>{const bs=getBuilderASession34SupportSuccessors();assert.deepEqual(bs.map(b=>b.voxels.length),[3417]);for(const b of bs)assert.equal(auditResidualAlternatives(b).residual.length,0);});
