import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session02Bathhouses} from '../src/building-pool/builder-2/session02-bathhouses.mjs';
import {auditBathhousePhysical} from '../src/building-pool/builder-2/physical-bathhouses.mjs';
test('original physical producer and body clearance',()=>{for(const b of getBuilder2Session02Bathhouses()){const r=auditBathhousePhysical(b);assert.equal(r.conflicts.length,0);assert.equal(r.roofBackings,r.roofCells);assert.equal(r.fixtureMounts,r.fixtureCount);assert.equal(r.bodyPositions,b.walkable.length);}});
