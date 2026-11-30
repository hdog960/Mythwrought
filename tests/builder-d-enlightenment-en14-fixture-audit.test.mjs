import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn14FixtureAudits} from '../src/building-pool/builder-d-enlightenment/en14-fixture-audit.mjs';
test('EN14 real Pack4/5 candidate geometry and honest mount classification',()=>{const a=getEn14FixtureAudits();assert.equal(a.length,2);for(const b of a){assert.deepEqual(b.mixed.overlaps,[]);assert.ok(b.mixed.mixed>0&&b.mixed.pierComparisons>0);assert.equal(b.mounts.length,b.mixed.pack4+b.mixed.pack5);assert.ok(b.mounts.filter(m=>m.ref.startsWith('pack5:')).every(m=>m.status==='no-positive-area-collision-face-contact'));}});
