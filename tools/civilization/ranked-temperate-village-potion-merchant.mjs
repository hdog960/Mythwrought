import {generalStoreSources} from '../../src/civilization/original-general-store.mjs';
// Nomination only: the exact registered Mountain or Temperate potion merchant uses the stock owner-aware
// parcel ranker. This is not a new role, terrain permission, source edit or placement approval.
export function rankedVillagePotionMerchant({canonicalId,sourceVersion,contractSha256,classification,biome,turns,villageGeneralStoreProbe,bakerySource,reviewedButcher}){
 if(!villageGeneralStoreProbe||bakerySource||reviewedButcher||classification!=='village'||!['mountain','temperate'].includes(biome)||turns!==0)return false;
 return generalStoreSources.some(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion&&row.placementSha256===contractSha256&&row.category==='potion-shop'&&row.biome===biome&&(row.settlement??'village')==='village'&&(row.occupation??'shopkeeper')==='shopkeeper');
}

// Historical Temperate-only API remains unchanged for existing callers.
export function rankedTemperateVillagePotionMerchant(input){return input?.biome==='temperate'&&rankedVillagePotionMerchant(input);}
