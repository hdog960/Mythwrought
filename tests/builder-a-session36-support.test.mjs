import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession34} from '../src/building-pool/builder-a/session34-commerce.mjs';
import {getBuilderASession36SupportSuccessors} from '../src/building-pool/builder-a/session36-support-successors.mjs';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
test('S36 same-ID bounded support successors retain every original cell',()=>{const old=getBuilderASession34(),bs=getBuilderASession36SupportSuccessors();assert.deepEqual(bs.map(b=>b.voxels.length),[6615,6753]);for(let i=0;i<bs.length;i++){assert.equal(auditResidualAlternatives(bs[i]).residual.length,0);const map=new Map(bs[i].voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const c of old[i].voxels)assert.deepEqual(map.get([c.x,c.y,c.z].join(',')),c);}});
