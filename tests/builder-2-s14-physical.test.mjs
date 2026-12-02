import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session13Originals} from '../src/building-pool/builder-2/session13-originals.mjs';
import {auditSession13Physical} from '../src/building-pool/builder-2/physical-session13.mjs';
test('new service originals resolve physical fixtures and preserve clear walking routes',()=>{for(const b of getBuilder2Session13Originals()){const s=auditSession13Physical(b);assert.equal(s.fixtureMounts,s.fixtureCount);assert.equal(s.footSupport,b.walkable.length);assert.equal(s.roofBackings,s.roofCells);assert.deepEqual(s.conflicts,[]);}});
