import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn13MixedAudits} from '../src/building-pool/builder-d-enlightenment/en13-mixed-audit.mjs';
test('EN13 actual mixed Pack4 and Pack5 source fixture shapes against added piers',()=>{const audits=getEn13MixedAudits();assert.equal(audits.length,2);for(const a of audits){assert.ok(a.pack4>0&&a.pack5>0&&a.windows>0);assert.ok(a.mixed>0&&a.pierComparisons>0);assert.deepEqual(a.overlaps,[]);assert.ok(a.gaps.every(g=>g.gap>0));}});
