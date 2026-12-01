import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder1Session02Services} from '../src/building-pool/builder-1/session02-services.mjs';
import {getBuilder1Session03Services} from '../src/building-pool/builder-1/session03-services.mjs';
import {auditPortalSweeps} from '../src/building-pool/builder-1/session03-portal-sweep.mjs';
test('continuous passage on authored portal axes',()=>{for(const p of [...getBuilder1Session02Services(),...getBuilder1Session03Services()]){const r=auditPortalSweeps(p);assert.equal(r.passed,p.portals.length);assert.ok(r.comparisons>0);}});
