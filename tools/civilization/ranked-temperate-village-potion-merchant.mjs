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
// Geometry-only descriptor check. This is not authority: exact registry and
// contract, source preparation and hill issuer still gate all native placement.
export function registeredNorthMerchantDoorShape(row){
 if(row?.frontWing!=='north')return false;
 if(row.entrance?.length===3&&row.entrance.every(Number.isSafeInteger)&&row.entrance[2]===0)return true;
 const doors=row.paired?.entrances,ext=row.extents;
 if(!Array.isArray(doors)||doors.length!==2||!ext||!Number.isSafeInteger(ext.x)||!Number.isSafeInteger(ext.y)||!Number.isSafeInteger(ext.z))return false;
 if(!doors.every(d=>d.road===true&&d.facing==='north'&&d.at?.length===3&&d.at.every(Number.isSafeInteger)&&d.at[0]>=0&&d.at[0]<ext.x&&d.at[1]>=0&&d.at[1]+1<ext.y&&[0,1].includes(d.at[2])&&d.at[2]<ext.z))return false;
 const [a,b]=doors.map(d=>d.at);return a[1]===b[1]&&a[2]===b[2]&&Math.abs(a[0]-b[0])===1;
}
// Exact registered Mountain Village tailors may use the same owner-aware hill issuer.
export function rankedVillageMountainTailorMerchant({canonicalId,sourceVersion,contractSha256,classification,biome,turns,villageGeneralStoreProbe,bakerySource,reviewedButcher}){
 if(!villageGeneralStoreProbe||bakerySource||reviewedButcher||classification!=='village'||biome!=='mountain'||turns!==0)return false;
 return generalStoreSources.some(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion&&row.placementSha256===contractSha256&&row.biome==='mountain'&&row.category==='tailor'&&row.occupation==='tailor'&&(row.settlement??'village')==='village'&&row.stockPolicyRevision&&['artifice:material:cliff-wool','artifice:material:wool-winter-coat'].includes(row.itemId)&&registeredNorthMerchantDoorShape(row)&&supportsOrdinaryMerchantHillSource({classification,biome},row,turns));
}
// Only Moonspindle may nominate the existing merchant hill.
export function rankedForestMagicMerchant({canonicalId,sourceVersion,contractSha256,classification,biome,turns,villageGeneralStoreProbe,bakerySource,reviewedButcher}){
 if(!villageGeneralStoreProbe||bakerySource||reviewedButcher||classification!=='village'||biome!=='enchanted-forest'||turns!==0)return false;
 return generalStoreSources.some(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion&&row.placementSha256===contractSha256&&row.category==='magic-shop'&&supportsOrdinaryMerchantHillSource({classification,biome},row,turns));
}
