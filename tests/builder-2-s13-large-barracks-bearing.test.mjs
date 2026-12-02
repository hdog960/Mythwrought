import test from 'node:test';
import assert from 'node:assert/strict';
import {getMasterSession24Barracks} from '../src/building-pool/master-builder/session24-barracks.mjs';
import {getMasterSession28Barracks} from '../src/building-pool/master-builder/session28-barracks.mjs';
import {repairLargeBarracksBearing} from '../src/building-pool/builder-2/inherited-large-barracks-bearing.mjs';
import {validateBlueprint,geometryFingerprint} from '../src/building-pool/roadmap-3b/contract.mjs';
import {ASSET_CATALOG} from '../src/building-pool/roadmap-3b/assets.mjs';
test('isolated inherited large barracks physical material candidates preserve geometry and routes',()=>{for(const b of [getMasterSession24Barracks().find(x=>x.id==='r3:barracks:desert:large:2'),getMasterSession28Barracks().find(x=>x.id==='r3:barracks:enchanted-forest:large:4')]){const a=repairLargeBarracksBearing(b);assert.equal(validateBlueprint(a.successor,ASSET_CATALOG).geometryFingerprint,geometryFingerprint(b));assert.equal(a.stats.regressedRoofPairs,0);assert.equal(a.stats.afterFullRoute,a.stats.routePositions);assert.ok(a.changes.length>0);}});
