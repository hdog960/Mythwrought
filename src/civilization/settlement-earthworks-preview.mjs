import { pinSnowSettlementDecoration, planSettlementEarthworks, restoreSettlementEarthworksPlan, settlementEarthworksColumn, settlementEarthworksDigest } from './settlement-earthworks.mjs';
import { inspectTerrainPreparationCell } from './terrain-preparation-protection.mjs';
import { originalSettlementBuildingCount } from './settlement-catalog-offer.mjs';
import { assertAuthoredTerrainSlot, settlementEarthworksPlanKey } from '../persistence.mjs';
import { inspectSnowParcelDecoration, openSnowParcelDecoration } from './settlement-snow-decoration.mjs';
import { terrainHeight } from '../voxel.mjs';
import {
  discoverProceduralSettlementSite, readSettlementPlotBearing, settlementBiomeAt, settlementRegionContains,
} from './site-discovery.mjs';

/** The caller supplies the fixed, cleared survey envelope and complete owner reservation reader.
 * This only prepares an in-memory column plan. The returned plan carries no lease or site approval.
 */
export function prepareSettlementEarthworksPreview(world, {
  regionX, regionZ, bounds, lotSize, parcels, reservedAt, knownEmptyOwners = [],
} = {}) {
  const base=world?.base??world;
  if(!bounds||![regionX,regionZ,bounds.minX,bounds.minZ,bounds.maxX,bounds.maxZ].every(Number.isSafeInteger)||
     bounds.minX>=bounds.maxX||bounds.minZ>=bounds.maxZ||typeof reservedAt!=='function'||
     !settlementRegionContains(regionX,regionZ,bounds.minX,bounds.minZ)||
     !settlementRegionContains(regionX,regionZ,bounds.maxX-1,bounds.maxZ-1)||
     base?.authoredTerrain||!(base?.edits instanceof Map)||
     base.edits.size||!(world.pack2Cells instanceof Map)||world.pack2Cells.size)
    return {ok:false,reason:'cleared-untouched-envelope-required'};
  const site=discoverProceduralSettlementSite(world,regionX,regionZ);
  if(!site)return {ok:false,reason:'ordinary-site-required'};
  if(parcels!==undefined&&parcels?.length!==originalSettlementBuildingCount(site))
    return {ok:false,reason:'original-parcel-count-required'};
  const seed=world.seed, generator=base.generationProfile.generator;
  return planSettlementEarthworks({seed,generator,site:site.id,biome:site.biome,classification:site.classification,
    center:[site.center[0],site.center[2]],region:bounds,lotSize,parcels,
    readColumn(x,z){
      const biome=settlementBiomeAt(x,z,seed);
      const bearing=readSettlementPlotBearing(world,x,z,biome);
      return bearing&&!bearing.water?{topY:bearing.topY,cap:bearing.id,subsoil:world.get(x,bearing.topY-1,z),biome}:null;
    },
    readCell:(x,y,z)=>world.get(x,y,z),
    permits:(x,y,z,action)=>y>=terrainHeight(x,z,seed)-2&&
      inspectTerrainPreparationCell(world,[x,y,z],action,{reservedAt,knownEmptyOwners}).ok,
  });
}

export function prepareSnowEarthworksBeforeDecoration(world, options) {
  const plan=world.base.withSnowSettlementGeology(options.bounds,()=>prepareSettlementEarthworksPreview(world,options));
  if(!plan.ok)return plan;
  try{
    return pinSnowSettlementDecoration(plan,inspectSnowParcelDecoration(world,plan,options.bounds,options));
  }catch(error){return {ok:false,reason:error.message};}
}

/** Recheck the finished native world, including all decoration still in it. */
export function verifyDecoratedSnowEarthworks(world,plan) {
  const [, , ,regionX,regionZ]=plan.site.split(':');
  const site=discoverProceduralSettlementSite(world,Number(regionX),Number(regionZ));
  if(site?.id!==plan.site||site.biome!==plan.biome||site.classification!==plan.classification)
    return {ok:false,reason:'ordinary-site-required',at:[Number(regionX),Number(regionZ)]};
  for(const [z,min,max] of plan.snowS17.rows)for(let x=min;x<max;x++){
    const bearing=readSettlementPlotBearing(world,x,z,settlementBiomeAt(x,z,world.seed));
    if(!bearing||bearing.water||bearing.topY!==plan.targetY)
      return {ok:false,reason:'final-dry-bearing',at:[x,z]};
  }
  return {ok:true};
}

/** Pin the independently rebuilt plan before opening an opted-in disposable save.
 * The descriptor is supplied explicitly to the normal world loader on every reopen.
 */
export async function openSettlementEarthworksSource(plan,expectedSha256) {
  if(!/^[a-f0-9]{64}$/.test(expectedSha256??''))
    throw Error('Earthworks requires a pinned plan');
  const column=settlementEarthworksColumn(plan,plan);
  const sha256=await settlementEarthworksDigest(JSON.stringify(plan));
  if(sha256!==expectedSha256)throw Error('Earthworks plan digest mismatch');
  return describeEarthworksSource(plan,sha256,column);
}

function describeEarthworksSource(plan,sha256,column) {
  const {seed,generator,site}=plan;
  const corridor=new Set(plan.roads.flatMap(road=>road.cells)
    .concat(plan.lots.flatMap(lot=>lot.approach)).map(point=>point.join(',')));
  const permitsRoad=(x,z)=>corridor.has(x+','+z);
  const inParcel=(x,z,lot)=>x>=lot.min[0]-1&&x<=lot.max[0]&&z>=lot.min[1]-1&&z<=lot.max[1];
  const permitsTerrain=(x,z)=>permitsRoad(x,z)||plan.lots.some(lot=>inParcel(x,z,lot));
  const permitsLot=({min,max},entry,turns)=>plan.lots.some(lot=>lot.source ?
    entry?.canonicalId===lot.source.canonicalId&&entry.sourceVersion===lot.source.sourceVersion&&turns===lot.source.turns&&
      min[0]>=lot.min[0]&&min[2]>=lot.min[1]&&max[0]<=lot.max[0]&&max[2]<=lot.max[1] :
    inParcel(min[0],min[2],lot)&&inParcel(max[0]-1,max[2]-1,lot));
  const acceptSnowS17Candidate=openSnowParcelDecoration(plan);
  const acceptFrostboundSurfaceCandidate=openSnowParcelDecoration(plan,'frostbound-surface');
  return Object.freeze({version:3,kind:'settlement-earthworks-preview',seed,generator,
    sites:Object.freeze([Object.freeze({site,sha256})]),get:(x,y,z)=>column(x,z)?.get(y),
    permitsTerrain,permitsLot,permitsRoad,...(acceptSnowS17Candidate&&{acceptSnowS17Candidate}),
    ...(acceptFrostboundSurfaceCandidate&&{acceptFrostboundSurfaceCandidate})});
}

export async function readSavedSettlementEarthworks(storage,profile) {
  const pin=profile?.settlementEarthworks;
  if(!pin)return;
  const {seed,generator}=profile;
  const planBytes=storage.getItem(settlementEarthworksPlanKey(seed));
  const plan=await restoreSettlementEarthworksPlan(planBytes,{seed,generator,site:pin.site,sha256:pin.sha256});
  const source=describeEarthworksSource(plan,pin.sha256,settlementEarthworksColumn(plan,profile));
  const terrain=Object.freeze({...source,planBytes});
  assertAuthoredTerrainSlot(storage,seed,terrain);
  return terrain;
}
