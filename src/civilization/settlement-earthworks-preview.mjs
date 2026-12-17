import { planSettlementEarthworks, settlementEarthworksColumn } from './settlement-earthworks.mjs';
import { inspectTerrainPreparationCell } from './terrain-preparation-protection.mjs';
import { terrainHeight } from '../voxel.mjs';
import {
  discoverProceduralSettlementSite, readSettlementPlotBearing, settlementBiomeAt, settlementRegionContains,
} from './site-discovery.mjs';

/** The caller supplies the fixed, cleared survey envelope and complete owner reservation reader.
 * This only prepares an in-memory column plan. The returned plan carries no lease or site approval.
 */
export function prepareSettlementEarthworksPreview(world, {
  regionX, regionZ, bounds, lotSize, reservedAt, knownEmptyOwners = [],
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
  const seed=world.seed, generator=base.generationProfile.generator;
  return planSettlementEarthworks({seed,generator,site:site.id,biome:site.biome,classification:site.classification,
    center:[site.center[0],site.center[2]],region:bounds,lotSize,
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

/** Pin the independently rebuilt plan before opening an opted-in disposable save.
 * The descriptor is supplied explicitly to the normal world loader on every reopen.
 */
export async function openSettlementEarthworksSource(plan,expectedSha256) {
  if(!/^[a-f0-9]{64}$/.test(expectedSha256??''))
    throw Error('Earthworks requires a pinned plan');
  const column=settlementEarthworksColumn(plan,plan);
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(plan)));
  const sha256=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  if(sha256!==expectedSha256)throw Error('Earthworks plan digest mismatch');
  const {seed,generator,site}=plan;
  const corridor=new Set(plan.roads.flatMap(road=>road.cells)
    .concat(plan.lots.flatMap(lot=>lot.approach)).map(point=>point.join(',')));
  const permitsRoad=(x,z)=>corridor.has(x+','+z);
  const inParcel=(x,z,lot)=>x>=lot.min[0]-1&&x<=lot.max[0]&&z>=lot.min[1]-1&&z<=lot.max[1];
  const permitsTerrain=(x,z)=>permitsRoad(x,z)||plan.lots.some(lot=>inParcel(x,z,lot));
  const permitsLot=({min,max})=>plan.lots.some(lot=>
    inParcel(min[0],min[2],lot)&&inParcel(max[0]-1,max[2]-1,lot));
  return Object.freeze({version:3,kind:'settlement-earthworks-preview',seed,generator,
    sites:Object.freeze([Object.freeze({site,sha256})]),get:(x,y,z)=>column(x,z)?.get(y),
    permitsTerrain,permitsLot,permitsRoad});
}
