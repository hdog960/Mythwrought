import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session04Services} from '../src/building-pool/builder-2/session04-services.mjs';
import {auditSession04Physical} from '../src/building-pool/builder-2/physical-session04.mjs';
test('S04 actual producers and support',()=>{for(const b of getBuilder2Session04Services()){const r=auditSession04Physical(b);assert.equal(r.conflicts.length,0);assert.equal(r.footSupport,r.bodyPositions);assert.equal(r.fixtureMounts,r.fixtureCount);}});
