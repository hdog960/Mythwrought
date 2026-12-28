import{createHash}from'node:crypto';import{isDeepStrictEqual}from'node:util';import{originalTownGrainBarns}from'../../src/civilization/original-grain-barns.mjs';import{barnProductionForStockPolicy}from'../../src/age-of-discovery/commerce-settlement.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
/** Exact registered Town grain route only. This permits a native candidate probe, never placement or job credit. */
export function registeredTownGrainProbe({ids,hearthReport,commonTurn,terrainReachFlag,paveWorkplaces,capturePublicApproach}){
 if(ids.length!==1||commonTurn!==0||!terrainReachFlag||!paveWorkplaces||!capturePublicApproach)return null;
 const [id]=ids,service=hearthReport?.results?.find(x=>x.canonicalId===id),role=originalTownGrainBarns.find(x=>x.canonicalId===id&&x.sourceVersion===service?.sourceVersion&&x.turns===commonTurn);
 if(!role||service.state!=='native-compatible'||service.turns!==commonTurn||!service.placement||hash(service.placement)!==role.placementContractSha256||barnProductionForStockPolicy(role.stockPolicyRevision)?.canonicalId!==id||!(service.nativeAccess?.walkableCellsChecked>0))return null;
 const w=service.workday,binding=w?.nativeBinding,ticks=w?.verifiedMovementTicks;if(!binding||!Array.isArray(ticks)||ticks.length!==2||!ticks.every(x=>Number.isSafeInteger(x)&&x>0))return null;
 const exact=['key','canonicalId','sourceVersion','turns','extents','building','displayName','occupation','appearance','routeOffset','publicCell','floor','publicShift','intents'];if(!exact.every(k=>isDeepStrictEqual(binding[k],role[k]))||Object.keys(binding).length!==exact.length)return null;
 return role;
}
