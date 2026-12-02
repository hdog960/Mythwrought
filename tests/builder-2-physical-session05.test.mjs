import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session05Services} from '../src/building-pool/builder-2/session05-services.mjs';
import {auditSession05Physical} from '../src/building-pool/builder-2/physical-session05.mjs';
test('S05 actual producers and support',()=>{for(const b of getBuilder2Session05Services()){const r=auditSession05Physical(b);assert.equal(r.conflicts.length,0);assert.equal(r.footSupport,r.bodyPositions);assert.equal(r.fixtureMounts,r.fixtureCount);}});
