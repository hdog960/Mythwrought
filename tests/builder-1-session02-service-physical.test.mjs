import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder1Session02Services} from '../src/building-pool/builder-1/session02-services.mjs';
import {auditServicePhysical} from '../src/building-pool/builder-1/session02-service-physical.mjs';
test('actual new service physical producer audit',()=>{for(const bp of getBuilder1Session02Services()){const r=auditServicePhysical(bp);assert.deepEqual(r.issues,[]);assert.equal(r.stats.roof,r.stats.roofContacts);assert.equal(r.stats.fixtures,r.stats.mounts);assert.equal(r.stats.portalCentersClear,bp.portals.length);assert.equal(r.stats.walkCentersClear,bp.walkable.length);}});
