import {inspectCombinedVillagePlacement} from './service-placement.mjs';
import {readVillageCohortPlacements} from './placement-stage.mjs';
import {VILLAGE_ROAD_PAVING_ID} from './village-road.mjs';
import {settlementClassForSite} from './settlement-identity.mjs';
import {desertSmall2GatehouseGateSource,desertSmallGatehouseGateSource,forestSmall2GatehouseGateSource,forestSmallGatehouseGateSource,mountainSmall2GatehouseGateSource,mountainSmallGatehouseGateSource,openPlacedGatehouseGateActuator,snowSmall2GatehouseGateSource,snowSmallGatehouseGateSource,temperateSmall2GatehouseGateSource,temperateSmallGatehouseGateSource} from './original-gatehouse-gate.mjs';
import {openPlacedGatehouseGuard} from './original-gatehouse-guard.mjs';

// Exact Village gatehouses by biome; each opens only in a Village of its own biome. A biome may hold more than one exact source.
const villageGatehouses=Object.freeze({temperate:[temperateSmallGatehouseGateSource,temperateSmall2GatehouseGateSource],mountain:[mountainSmallGatehouseGateSource,mountainSmall2GatehouseGateSource],snow:[snowSmallGatehouseGateSource,snowSmall2GatehouseGateSource],'enchanted-forest':[forestSmallGatehouseGateSource,forestSmall2GatehouseGateSource],desert:[desertSmallGatehouseGateSource,desertSmall2GatehouseGateSource]});
export const ordinaryGatehouseIds=Object.freeze([...Object.values(villageGatehouses).map(([first])=>first),
  ...Object.values(villageGatehouses).flatMap(rest=>rest.slice(1))].map(({canonicalId})=>canonicalId));
const approvedSource=(catalog,biome,source)=>{const entry=catalog?.get(source.canonicalId);
  return entry?.sourceVersion===source.sourceVersion&&entry.category==='gatehouse'&&entry.biome===biome&&
    entry.settlements?.includes('village')&&entry.placement?.orientations?.includes(0);};

export function hasAnyApprovedOrdinaryGatehouse(catalog) {
  return Object.keys(villageGatehouses).some(biome=>hasApprovedOrdinaryGatehouse(catalog,biome));
}

export function hasApprovedOrdinaryGatehouse(catalog,biome='temperate') {
  return (villageGatehouses[biome]??[]).some(source=>approvedSource(catalog,biome,source));
}

/** Optional service of one already approved exact ordinary Temperate Village
 * gatehouse. Does not admit a source or stand in for housing/local services. */
export async function openOrdinaryGatehouse(ports,location,catalog,gateSave) {
  const {scope,placementSha256,pavedStageSha256,roads}=location;
  if(settlementClassForSite(scope.site)!=='village'||!ports.isCurrent())return null;
  const world=ports.getWorld();
  const isCurrent=()=>ports.getWorld()===world&&ports.isCurrent();
  if(world?.seed!==scope.seed||world.base?.generationProfile?.generator!==scope.generator||!Array.isArray(roads)||!roads.length)return null;
  const placed=await inspectCombinedVillagePlacement({indexedDB:ports.indexedDB,identity:scope,isCurrent,includePaving:true});
  if(!isCurrent()||!placed.paving||placed.placementSha256!==placementSha256||placed.pavedStageSha256!==pavedStageSha256)return null;
  const plots=readVillageCohortPlacements(placed.receipt.request.evidence,placed.receipt.outcome);
  const biome=plots?.[0]?.canonicalId.split(':')[2];
  const source=(villageGatehouses[biome]??[]).find(s=>approvedSource(catalog,biome,s)&&plots.some(p=>p.canonicalId===s.canonicalId));
  if(!plots||!source||plots.some(({canonicalId})=>canonicalId.split(':')[2]!==biome))return null;
  const matches=plots.filter(p=>p.canonicalId===source.canonicalId);
  if(matches.length!==1||matches[0].sourceVersion!==source.sourceVersion||matches[0].turns!==0)return null;
  const cells=roads.map(key=>typeof key==='string'&&/^-?\d+,-?\d+,-?\d+$/.test(key)?key.split(',').map(Number):[]);
  if(cells.some(c=>c.length!==3||!c.every(Number.isSafeInteger)||world.get(...c)!==VILLAGE_ROAD_PAVING_ID))return null;
  const settled=await Promise.allSettled([
    openPlacedGatehouseGuard({...ports,isCurrent},{scope,placement:placed.receipt,placementSha256},matches,catalog),
    openPlacedGatehouseGateActuator({world,storage:gateSave,catalog,plots:matches,settlement:'village',isCurrent}),
  ]);
  const [guard,gate]=settled.map(row=>row.status==='fulfilled'?row.value:null);
  return isCurrent()&&(guard||gate)?Object.freeze({guard,gate,isCurrent}):null;
}

/** Add the optional staff without materializing getters on an existing owner. */
export function withOrdinaryGatehouseGuard(owner,scope,gatehouse) {
  const guard=gatehouse?.guard;
  if(!guard)return owner;
  const previous=owner?Object.getOwnPropertyDescriptors(owner):{
    site:{value:scope.site,enumerable:true},isCurrent:{value:gatehouse.isCurrent,enumerable:true},
    isTradeAvailable:{value:()=>false,enumerable:true}};
  return Object.freeze(Object.defineProperties({}, {...previous,
    citizens:{value:Object.freeze([...(owner?.citizens??[]),guard.citizen]),enumerable:true},
    readGatehouseDuty:{value:guard.readDuty,enumerable:true},
  }));
}
