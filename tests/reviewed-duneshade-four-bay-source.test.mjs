import test from 'node:test';import assert from 'node:assert/strict';
import {openDuneshadeFourBaySource,deriveEmptyFourBayPolicy,duneshadeFourBaySource} from '../tools/civilization/pending-duneshade-four-bay-source.mjs';
const builder=process.env.BUILDER;
test('Duneshade source only: all four actual empty shelter pens with 112 exact solid roof and floor cells reachable in source, no actor or new fixture',{skip:!builder},async()=>{
 const s=await openDuneshadeFourBaySource(builder);assert.deepEqual(s.policy.columnsByPen.map(rows=>rows.length),[28,28,28,28]);assert.equal(s.fixture,null);assert.equal(s.overlaySha256,'a1fbfebf6ff0639e46ef1ff28fe5a00581e9287bb6e3027a52b9d0574bf6164f');
 assert.equal(s.sourceBindingSha256,'e678c5d4a56cfdd915323e02f1ecf32fe812b754cbeb641d7353cfcd910d0a36');
 const foreign=structuredClone(s.blueprint);foreign.architecturalIdentity.animalSpawn=true;assert.throws(()=>deriveEmptyFourBayPolicy(foreign));const missing=structuredClone(s.blueprint);missing.placements=missing.placements.filter(p=>p.at.join()!=='2,6,3');assert.throws(()=>deriveEmptyFourBayPolicy(missing));
 assert.equal(await s.catalog.loadBlueprint(duneshadeFourBaySource.canonicalId,{version:duneshadeFourBaySource.sourceVersion,settlement:'town'}),null);
 await assert.rejects(()=>openDuneshadeFourBaySource(builder,{...duneshadeFourBaySource,sourceVersion:'a'.repeat(64)}));
});