import test from 'node:test';
import assert from 'node:assert/strict';
import {basaltstepFeedWorkplace as role} from '../src/civilization/rimecroft-feed-stock.mjs';
import {barnProductionForStockPolicy} from '../src/age-of-discovery/commerce-settlement.mjs';
import {validRimecroftFeedBinding} from '../src/age-of-integration/livestock-feed-intent.mjs';
import {rimecroftFeedTerms} from '../src/civilization/rimecroft-feed-commerce.mjs';

const terms={...rimecroftFeedTerms,merchantId:role.canonicalId,placementVersion:role.sourceVersion,stockPolicyRevision:role.stockPolicyRevision,
 catalogRevision:'civ:'+role.key+':wares-v1',valuationRevision:'adventure:ad5:'+role.key+'-v1'};
const settlement='civ:surface-v1:1417612859:-9:-9', scope={worldId:'world:1417612859:'+settlement,profileId:'mythwrought-world-ascension-v120',generation:'combined-civ-placement-v1'};
test('exact Basaltstep policy produces livestock feed, not grain',()=>{
 assert.deepEqual(barnProductionForStockPolicy(role.stockPolicyRevision),{canonicalId:role.canonicalId,itemId:'artifice:material:livestock-feed',capacity:8,foundingLots:8});
});
test('registered Basaltstep accepts only its exact held site and offer; Rimecroft still works',()=>{
 assert.equal(validRimecroftFeedBinding(scope,settlement,terms),true);
 assert.equal(validRimecroftFeedBinding(scope,settlement,rimecroftFeedTerms),true);
 for(const wrong of [{itemId:'artifice:material:threshed-grain'},{merchantId:'r1:farm-barn:mountain:medium:001'},{placementVersion:'0'.repeat(64)},{stockPolicyRevision:rimecroftFeedTerms.stockPolicyRevision},{catalogRevision:'civ:wrong'},{valuationRevision:'adventure:wrong'}]) assert.equal(validRimecroftFeedBinding(scope,settlement,{...terms,...wrong}),false);
 assert.equal(validRimecroftFeedBinding({...scope,worldId:'world:1:'+settlement},settlement,terms),false);
});
