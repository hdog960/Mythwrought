import {generalStoreSources} from '../../src/civilization/original-general-store.mjs';
import {supportsOrdinaryMerchantHillSource} from '../../src/civilization/ordinary-theater-hill.mjs';
// Nomination only: the exact registered Mountain, Temperate or lawful Forest potion merchant uses the stock owner-aware
// parcel ranker. This is not a new role, terrain permission, source edit or placement approval.
export function rankedVillagePotionMerchant({canonicalId,sourceVersion,contractSha256,classification,biome,turns,villageGeneralStoreProbe,bakerySource,reviewedButcher}){
 if(!villageGeneralStoreProbe||bakerySource||reviewedButcher||classification!=='village'||turns!==0)return false;
 return generalStoreSources.some(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion&&row.placementSha256===contractSha256&&row.category==='potion-shop'&&supportsOrdinaryMerchantHillSource({classification,biome},row,turns)&&(row.settlement??'village')==='village'&&(row.occupation??'shopkeeper')==='shopkeeper');
}

// Historical Temperate-only API remains unchanged for existing callers.
export function rankedTemperateVillagePotionMerchant(input){return input?.biome==='temperate'&&rankedVillagePotionMerchant(input);}

// Registered Snow Village tailors reuse the existing owner-aware merchant rank and issuer.
export function rankedVillageSnowTailorMerchant({canonicalId,sourceVersion,contractSha256,classification,biome,turns,villageGeneralStoreProbe,bakerySource,reviewedButcher}){
 if(!villageGeneralStoreProbe||bakerySource||reviewedButcher||classification!=='village'||biome!=='snow'||turns!==0)return false;
 return generalStoreSources.some(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion&&row.placementSha256===contractSha256&&row.category==='tailor'&&supportsOrdinaryMerchantHillSource({classification,biome},row,turns));
}

// Only authenticated Snow Town magic shops nominate the existing merchant hill.
export function rankedTownSnowMagicMerchant({canonicalId,sourceVersion,contractSha256,classification,biome,turns,villageGeneralStoreProbe,bakerySource,reviewedButcher}){
 if(!villageGeneralStoreProbe||bakerySource||reviewedButcher||classification!=='town'||biome!=='snow'||turns!==0)return false;
 return generalStoreSources.some(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion&&row.placementSha256===contractSha256&&row.category==='magic-shop'&&supportsOrdinaryMerchantHillSource({classification,biome},row,turns));
}

// Only registered Forest Town large potion shops may nominate this ordinary merchant hill.
export function rankedTownForestPotionMerchant({canonicalId,sourceVersion,contractSha256,classification,biome,turns,villageGeneralStoreProbe,bakerySource,reviewedButcher}){
 if(!villageGeneralStoreProbe||bakerySource||reviewedButcher||classification!=='town'||biome!=='enchanted-forest'||turns!==0)return false;
 return generalStoreSources.some(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion&&row.placementSha256===contractSha256&&row.category==='potion-shop'&&row.size==='large'&&supportsOrdinaryMerchantHillSource({classification,biome},row,turns));
}
// Exact registered Mountain Village tailors may use the same owner-aware hill issuer.
export function rankedVillageMountainTailorMerchant({canonicalId,sourceVersion,contractSha256,classification,biome,turns,villageGeneralStoreProbe,bakerySource,reviewedButcher}){
 if(!villageGeneralStoreProbe||bakerySource||reviewedButcher||classification!=='village'||biome!=='mountain'||turns!==0)return false;
 return generalStoreSources.some(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion&&row.placementSha256===contractSha256&&row.biome==='mountain'&&row.category==='tailor'&&row.occupation==='tailor'&&(row.settlement??'village')==='village'&&row.stockPolicyRevision&&['artifice:material:cliff-wool','artifice:material:wool-winter-coat'].includes(row.itemId)&&row.frontWing==='north'&&(row.entrance?.length===3&&row.entrance.every(Number.isSafeInteger)&&row.entrance[2]===0||row.canonicalId==='r2:tailor:mountain:small:02'&&row.sourceVersion==='d6f33d36f91781b6944ffae574fabb36ddd8f33779bf7542e237ab3abc30cc95'&&row.placementSha256==='b2d4607730f89cee5699b04e70725d64e34d3cf148e72a754108c8903028d628'&&JSON.stringify(row.paired?.entrances)===JSON.stringify([8,9].map(x=>({at:[x,2,1],facing:'north',road:true}))))&&supportsOrdinaryMerchantHillSource({classification,biome},row,turns));
}
// Only Moonspindle may nominate the existing merchant hill.
export function rankedForestMagicMerchant({canonicalId,sourceVersion,contractSha256,classification,biome,turns,villageGeneralStoreProbe,bakerySource,reviewedButcher}){
 if(!villageGeneralStoreProbe||bakerySource||reviewedButcher||classification!=='village'||biome!=='enchanted-forest'||turns!==0)return false;
 return generalStoreSources.some(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion&&row.placementSha256===contractSha256&&row.category==='magic-shop'&&supportsOrdinaryMerchantHillSource({classification,biome},row,turns));
}
