import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session16BeaconBearing} from '../src/building-pool/builder-2/session16-beacon-bearing.mjs';
import {buildSession18WindowSeats} from '../src/building-pool/builder-2/session18-window-seats.mjs';
test('S18 candidate seats preserve sources and close exact window contact gaps',()=>{let count=0;for(const bp of getBuilder2Session16BeaconBearing()){const before=JSON.stringify(bp),r=buildSession18WindowSeats(bp);assert.equal(JSON.stringify(bp),before);assert.deepEqual(r.stats.failures,[]);assert.equal(r.stats.positiveContacts,4*r.stats.windows);assert.equal(r.stats.meshTriangles,24*r.stats.windows);assert.equal(r.stats.mountQualified,false);count+=r.stats.windows;}assert.equal(count,29);});
