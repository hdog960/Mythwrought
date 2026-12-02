import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session16BeaconBearing} from '../src/building-pool/builder-2/session16-beacon-bearing.mjs';
import {auditSession16Lighthouse} from '../src/building-pool/builder-2/session16-lighthouse-physical.mjs';
test('S16 beacon seats close non-window contact residuals',()=>{for(const bp of getBuilder2Session16BeaconBearing()){const r=auditSession16Lighthouse(bp);assert.deepEqual(r.unrooted.filter(x=>x.role!=='window'),[]);assert.deepEqual(r.guardGaps,[]);assert.deepEqual(r.roofMissing,[]);assert.equal(r.loadQualified,false);}});
