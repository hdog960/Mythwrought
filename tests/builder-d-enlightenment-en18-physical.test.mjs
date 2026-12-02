import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn18Buildings} from '../src/building-pool/builder-d-enlightenment/en18-buildings.mjs';
import {getEn18EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en18-fixture-relocation.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import * as api from '../src/builder-assets/pack2.mjs';
test('EN18 effective same-ID table relocation preserves original and static doors',()=>{
 const original=getEn18Buildings()[1],effective=getEn18EffectiveBuildings();
 assert.equal(original.voxels.length,effective[1].voxels.length);
 assert.equal(effective[1].fixtureRelocation.quotaDelta,0);
 for(const [i,b] of effective.entries()){const r=auditEn13Pairs(b,api);assert.equal(r.length,[6,4][i]);assert.ok(r.every(x=>x.qualified));}
});
