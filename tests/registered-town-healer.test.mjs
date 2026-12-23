import assert from 'node:assert/strict';
import test from 'node:test';
import {healerSettlementFor,ordinaryVillageHealerFor,villageHealerWard} from '../src/civilization/ordinary-village-healer.mjs';
import {villageHealerHealthRecord} from '../tools/civilization/village-healer-site.mjs';
import {verifyReviewedVillageHealer} from '../tools/civilization/reviewed-village-healer-job.mjs';
const town=ordinaryVillageHealerFor({canonicalId:'r4:healers-house:temperate:large:01',sourceVersion:'51eefc2231c9d1ef6a66c05765ebe2b329b017334ef915f28c6db87e3abad768'});
const snow=ordinaryVillageHealerFor({canonicalId:'r4:healers-house:snow:small:02',sourceVersion:'7cc8dea5a75f4c9a56786ea7e1e9fc989a30603476fe550441d1d93bcec55e8f'});
test('exact Town healer and earlier Village registration coexist with separate ward namespaces',()=>{
 assert.equal(healerSettlementFor(town),'town');assert.equal(healerSettlementFor(snow),'village');assert.equal(villageHealerWard('temperate','town').namespace,'ordinary-temperate-town');assert.equal(villageHealerWard('temperate').namespace,'ordinary-temperate-village');
 const scope={seed:27193,generator:'mythwrought-world-ascension-v120',site:'civ:surface-v1:27193:-6:5'};
 assert.equal(villageHealerHealthRecord(scope,'temperate','town')[2],'civ:ordinary-temperate-town-player-health');assert.equal(villageHealerHealthRecord(scope,'temperate')[2],'civ:ordinary-temperate-village-player-health');
});
test('a registered Town healer cannot pass Village proof or an unregistered source',async()=>{
 const entry={canonicalId:town.canonicalId,sourceVersion:town.sourceVersion,role:'healer',biome:town.biome,classes:['village'],placement:{}};
 await assert.rejects(verifyReviewedVillageHealer({entry,prefab:{},sites:[],readArtifact:()=>assert.fail('read before class check')}),/one exact Village row/);
});
