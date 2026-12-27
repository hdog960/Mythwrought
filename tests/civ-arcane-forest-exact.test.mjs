import assert from 'node:assert/strict';
import {test} from 'node:test';
import {generalStoreSources} from '../src/civilization/original-general-store.mjs';
import {supportsOrdinaryMerchantHillSource} from '../src/civilization/ordinary-theater-hill.mjs';
import {rankedForestMagicMerchant,rankedVillagePotionMerchant,rankedTownSnowMagicMerchant} from '../tools/civilization/ranked-temperate-village-potion-merchant.mjs';
for (const [key, classification, rows] of [['moonspindle','village',2842]]) {
 test(key+' uses only its own Alpha source, trade contract and native class',()=>{
  const source=generalStoreSources.find(s=>s.key===key),site={classification,biome:'enchanted-forest'};
  const request={...site,canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,contractSha256:source.placementSha256,turns:0,villageGeneralStoreProbe:true};
  assert.equal(source.manual14Rows,rows);
  assert.equal(source.itemId,'artifice:material:frontier-cliff-light-dust');
  assert.equal(source.stockPolicyRevision,'adventure:ad6:'+key+'-daily-v1');
  assert(rankedForestMagicMerchant(request));
  assert(!rankedVillagePotionMerchant(request));
  assert(!rankedTownSnowMagicMerchant(request));
  for (const change of [{classification:classification==='town'?'village':'town'},{classification:'city'},{biome:'snow'},{turns:1},{canonicalId:source.canonicalId+'x'},{sourceVersion:'0'.repeat(64)},{contractSha256:'0'.repeat(64)},{villageGeneralStoreProbe:false},{bakerySource:true},{reviewedButcher:true}])
   assert(!rankedForestMagicMerchant({...request,...change}));
  for (const change of [{itemId:'other'},{category:'potion-shop'},{stockPolicyRevision:'other'},{paired:{...source.paired,entrances:[]}}])
   assert(!supportsOrdinaryMerchantHillSource(site,{...source,...change},0));
 });
}
