import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session15Lighthouses} from '../src/building-pool/builder-2/session15-lighthouses.mjs';
import {auditSession16Lighthouse} from '../src/building-pool/builder-2/session16-lighthouse-physical.mjs';
test('S16 exact new lighthouse physical window and contact audit',()=>{for(const bp of getBuilder2Session15Lighthouses()){const r=auditSession16Lighthouse(bp);assert.ok(r.windowCount>0);assert.equal(r.windowFrames,r.windowCount);assert.deepEqual(r.windowConflicts,[]);assert.ok(r.contactComparisons>0);assert.equal(r.loadQualified,false);assert.equal(r.livePlaced,false);}});
