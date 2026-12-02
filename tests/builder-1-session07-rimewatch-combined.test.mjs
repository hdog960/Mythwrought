import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder1Session05Services} from '../src/building-pool/builder-1/session05-services.mjs';
import {buildRimewatchUpper} from '../src/building-pool/builder-1/session06-rimewatch-upper.mjs';
import {auditRimewatchPhysical,auditRimewatchPortals,auditRimewatchDoors} from '../src/building-pool/builder-1/session07-rimewatch-combined.mjs';
test('S07 Rimewatch changed volume exact combined readback',()=>{const base=getBuilder1Session05Services().find(p=>p.id==='r1:lighthouse:snow:small:003');const {out}=buildRimewatchUpper(base);assert.equal(out.placements.length,3260);const p=auditRimewatchPhysical(out);assert.equal(p.issues.length,0);const s=auditRimewatchPortals(out);assert.equal(s.passed,4);assert.equal(auditRimewatchDoors(out,s).passed,4);});
