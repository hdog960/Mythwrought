import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session03Services} from '../src/building-pool/builder-2/session03-services.mjs';
import {auditServicePhysical} from '../src/building-pool/builder-2/physical-services.mjs';
test('S03 original producers, support and clearance',()=>{for(const b of getBuilder2Session03Services()){const r=auditServicePhysical(b);assert.equal(r.conflicts.length,0);assert.equal(r.footSupport,r.bodyPositions);assert.equal(r.fixtureMounts,r.fixtureCount);}});
