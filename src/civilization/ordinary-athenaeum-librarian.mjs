import { BLOCK,collides } from '../voxel.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { athenaeumLibrarianRoute } from './athenaeum-librarian.mjs';
import { inspectVillageWorkplaces, openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { settlementRegionContains } from './site-discovery.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';
import { fitAuthoredWorkerDoorway } from './worker-doorway-course.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { runtimeSectionForY } from '../world-height.mjs';
import { waterImmersion } from '../physics.mjs';

const frozen=(a)=>Object.freeze(a);
const copyFixture=fixture=>frozen({...fixture,at:frozen(fixture.at)});
export const ordinaryAthenaeumSource=frozen({
  canonicalId:'r4:library:temperate:medium:01',
  sourceVersion:'f6265cbc23984cb8f5503cbee7d18076e06ef390ca2b9bf4631b31fe4d97c25c',
  placementContractSha256:'4259e2dfbe6c2e558272afe42915b80f5339c3a854584684ce4b51b9c417d7bc',
  title:'Twin-Wing Athenaeum',
});
const {canonicalId,sourceVersion,title,placementContractSha256}=ordinaryAthenaeumSource;
const route=athenaeumLibrarianRoute;
const fixtures=frozen([
  {at:[3,3,1],numericId:159,orientation:0}, // authored north glazing
  {at:[14,2,2],numericId:172,orientation:0}, // authored reception
  {at:[15,2,6],numericId:67,orientation:1,pack2:true,open:true},
  {at:[15,3,6],numericId:67,orientation:1,pack2:true,open:true},
].map(copyFixture));
export const ordinaryAthenaeumWorkday=frozen({canonicalId,sourceVersion,key:'twin-wing-athenaeum',
  extents:frozen({x:26,z:24}),turns:0,building:title,
  displayName:'Twin-Wing Athenaeum Librarian',occupation:'librarian',appearance:'aw:root-archivist',
  routeOffset:route,publicCell:frozen([20,2,6]),publicShift:0,floor:BLOCK.WOOD,
  publicService:'library-visit',fixtures,
  intents:frozen({travel:frozen(['walk-to-reading-room','walk-to-catalogue']),
    rest:frozen(['tend-reading-room','tend-catalogue'])}),
});
const sha=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),
  b=>b.toString(16).padStart(2,'0')).join('');
const digest=/^[a-f0-9]{64}$/;
const generator= WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR;
const historicSignedTown='civ:surface-v1:27193:-2:-4';
const knownPlot=p=>p?.canonicalId===canonicalId&&p.sourceVersion===sourceVersion&&p.turns===0;
export const includesOrdinaryAthenaeum=plots=>plots?.some(knownPlot)===true;

function authenticStageReceipt(scope,hash,receipt,kind){
  if(!digest.test(hash??''))return false;
  const ref=villagePlacementReceiptReference(scope,hash,kind),{source,claim}=villagePlacementReceiptRoute(ref);
  return receipt?.request?.evidence===ref&&receipt.request.source===source&&receipt.claim===claim&&
    Number.isSafeInteger(receipt.revision)&&receipt.revision>0&&(kind!=='road'||receipt.outcome===ref);
}

/** Read the exact live ordinary site, not the historical signed Town. This
 * service does not authorize planning, a non-Temperate receiver or a stock
 * role elsewhere. A positive result still needs the actual office geometry. */
export async function readOrdinaryAthenaeumCustody({world,receipts,roads,catalog,isCurrent}={}){
  const {scope,placement,paving,placementSha256,pavedStageSha256}=receipts??{};
  if(typeof isCurrent!=='function'||isCurrent()!==true||scope?.generator!==generator||
      world?.base?.generationProfile?.generator!==generator||world?.seed!==scope.seed||
      scope.site===historicSignedTown||settlementClassForSite(scope.site)!=='town'||
      !authenticStageReceipt(scope,placementSha256,placement,'placement')||
      !authenticStageReceipt(scope,pavedStageSha256,paving,'road')||paving.revision!==placement.revision+1)return null;
  const [seed,regionX,regionZ]=scope.site.split(':').slice(2).map(Number);
  if(seed!==scope.seed)return null;
  const plots=readVillageCohortPlacements(placement.request.evidence,placement.outcome);
  const plot=plots?.find(knownPlot);
  if(!plot||!settlementRegionContains(regionX,regionZ,plot.origin[0],plot.origin[2])||
     !plots.every(p=>p.canonicalId.split(':')[2]==='temperate'))return null;
  const entry=catalog?.get?.(canonicalId);
  if(entry?.canonicalId!==canonicalId||entry.sourceVersion!==sourceVersion||entry.category!=='library'||
     entry.biome!=='temperate'||entry.size!=='medium'||!entry.settlements?.includes('town')||
     await sha(entry.placement)!==placementContractSha256||isCurrent()!==true)return null;
  if(!Array.isArray(roads)||!roads.some(k=>{
    const values=typeof k==='string'&&/^-?[0-9]+,-?[0-9]+,-?[0-9]+$/.test(k)?k.split(',').map(Number):null;
    if(!values?.every(Number.isSafeInteger)||!settlementRegionContains(regionX,regionZ,values[0],values[2]))return false;
    return world.get?.(...values)===VILLAGE_ROAD_PAVING_ID&&world.getPack2State?.(...values)?.id===VILLAGE_ROAD_PAVING_ID;
  }))return null;
  return frozen({plot,placementSha256,pavedStageSha256});
}

const doorway=frozen({at:frozen([15,2,6]),facing:'east',plannedClosure:'pack2:020'});
const librarian=ELDERWOOD_WORKERS.find(row=>row.id==='aw:root-archivist')?.species;
export function inspectOrdinaryAthenaeumRoute(world,plot){
  if(!knownPlot(plot)||!Array.isArray(plot.origin)||!librarian)return null;
  const translate=tradePlacementTransform(ordinaryAthenaeumWorkday,plot);
  const query=createWorldQuery(createM7MobCollisionReader(world),{resident:()=>true,sectionAt:runtimeSectionForY,
    observe:([x,feet,z])=>({hazard:waterImmersion(world,{x,feet,z})>0})});
  const course=fitAuthoredWorkerDoorway(world,{local:route,doorway,turns:plot.turns,at:translate,playerAt:p=>translate(p,0),
    check:([x,y,z])=>query.grounded([x,y,z],librarian.body)&&!collides(world,x,y,z)&&
      collides(world,x,y-.002,z)&&waterImmersion(world,{x,feet:y,z})===0});
  if(!course)return null;
  const contract=frozen({...ordinaryAthenaeumWorkday,routeOffset:frozen(course.map(point=>
    frozen(point.map((n,i)=>n-plot.origin[i]))))});
  return inspectVillageWorkplaces(world,[plot],[contract]).length===1?contract:null;
}

export async function openOrdinaryAthenaeum(ports,receipts,{roads,catalog}={}){
  const world=ports?.getWorld?.();
  const isCurrent=()=>ports?.isCurrent?.()===true&&ports.getWorld()===world;
  const read=await readOrdinaryAthenaeumCustody({world,receipts,roads,catalog,isCurrent});
  const contract=read&&isCurrent()?inspectOrdinaryAthenaeumRoute(world,read.plot):null;
  if(!contract)return null;
  const [owner]=await openVillageWorkplaces({...ports,isCurrent},receipts,{biome:'temperate',contracts:[contract]});
  return owner&&isCurrent()?frozen({citizen:owner.citizen,observe(){
    if(ports.canTrade?.()!==true||!isCurrent())return null;
    const status=ports.readCitizen(owner.citizen.id);
    return ['idle','active'].includes(status?.actor?.state)?owner.observe():null;
  }}):null;
}
