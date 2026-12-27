import {runtimeSectionForY} from '../world-height.mjs';
import {inactiveSecondForgeSource} from './original-blacksmith-second-layout.mjs';
import { deliveryStockForPolicy, desertBlacksmithStockPolicy, mountainBlacksmithStockPolicy, snowBlacksmithStockPolicy, temperateBlacksmithStockPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';
import { hasWalkableSettlementEntrance, verifyPavedVillageConnections } from './village-connection.mjs';
import { settlementRegionContains } from './site-discovery.mjs';
import { PAIRED_STONE_SLAB } from '../block-packs/pack-1/stone-shapes.mjs';
import { OPEN_FLUE_MASONRY } from '../block-packs/pack-4/hearth-civic.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { findRoute } from '../mobs/navigation.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { waterImmersion } from '../physics.mjs';
import { collides } from '../voxel.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { matchesServiceFloor, observeGroundedService } from './grounded-service-visit.mjs';
import { hasOriginalBlacksmithHearth, isSupportedSnowBlacksmithSource, snowBlacksmithSource } from './original-blacksmith-hearth.mjs';
import { readVillageCohortPlacements, readVillageExtensionPlacements, villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { combinedVillagePlacementScope, readCombinedVillagePlacementReceipt } from './service-placement.mjs';
import { settlementClassForSite, settlementLandmarkId } from './settlement-identity.mjs';
import { openStockSettlementCommerce } from './stock-settlement-commerce.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const moves = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const floor = Object.freeze({ asset: 'pack1:007', variant: 'lower' });
const { species } = ELDERWOOD_WORKERS.find(({ id }) => id === 'aw:seed-trader');
const smith = { ...species, movement: { ...species.movement, stepHeight: 0 } };
const intents = { travel: ['walk-to-anvil', 'return-to-forge-stock'], rest: ['work-at-anvil', 'sort-forge-stock'] };
const pointKey = point => point.join(',');
const smallDesertForge = 'r3:blacksmith:desert:small:1';
// The one Snow original whose authored forge bay, stock bay, anvil and hearth match the Desert smithy course.
export const snowMediumForge = snowBlacksmithSource.canonicalId;
const smithBiomes = {
  'enchanted-forest': { registryGeneration:'civ-enchanted-forest-blacksmith', label:'Enchanted Forest Blacksmith', stockPolicy:familyForgeStockPolicy, revision:'enchanted-forest-blacksmith' },
  temperate: { registryGeneration: 'civ-temperate-blacksmith', label: 'Temperate Blacksmith', stockPolicy: temperateBlacksmithStockPolicy, revision: 'temperate-blacksmith' },
  desert: { registryGeneration: 'civ-desert-blacksmith', label: 'Desert Blacksmith', stockPolicy: desertBlacksmithStockPolicy },
  snow: { registryGeneration: 'civ-snow-blacksmith', label: 'Snow Blacksmith', stockPolicy: snowBlacksmithStockPolicy },
  mountain: { registryGeneration: 'civ-mountain-blacksmith', label: 'Mountain Blacksmith', stockPolicy: mountainBlacksmithStockPolicy, revision: 'mountain-blacksmith' },
};
const smithBiome = canonicalId => canonicalId.split(':')[2];
const coppermarketForge = Object.freeze({
  site: 'civ:surface-v1:1467945716:5:1',
  predecessor: 'b3a794dfc95b9e3fce9a74136a70622d2e924f0cd569f808705b0245e8bb08a9',
  road: '5a042771547dc8d65f181f8cd8baeb3c187c2abfef8e5e36242ab7cd7ea03434',
  extension: 'small-forge',
  digest: 'b115df126589afb9212175e5cb0828330d55fc8d00dc5abfd4fc78ba220e548b',
  sourceVersion: '0b2d65cc23c3045dc02b445046d416c82ea754823b2e784d01511c4e4ffa18ea',
  origin: [4153, 14, 1175],
});


/** Derive the stockroom, smith's anvil stance and visitor's stance from the authored workshop deck. */
export function inspectOriginalBlacksmithWorkplace(world, blueprint, plot) {
  if (!matchesModuleProducer(plot,blueprint.id) || !(hasOriginalBlacksmithHearth(plot.canonicalId, plot.sourceVersion) ||
      isSupportedSnowBlacksmithSource(plot.canonicalId, plot.sourceVersion) && plot.turns === 0)) return null;
  const { modules, features, navigation, spaces, envelope } = blueprint;
  const sourceRow=familyForgeForId(plot.canonicalId),inactive=sourceRow?.layout?.startsWith('cold-');
  if(inactive&&!inactiveSecondForgeSource(blueprint,plot.sourceVersion))return null;
  const forge = spaces.find(space => sourceRow?.workSpace?space.id===sourceRow.workSpace:space.kind === (inactive?'cold-forge-and-anvil-zone':'forge'));
  const store = spaces.find(space => sourceRow?.stockSpace?space.id===sourceRow.stockSpace:space.kind === (inactive?'separate-metal-and-fuel-stock':'storage'));
  const stock = navigation.nodes.find(node => node.id === store?.accessNode);
  const work = navigation.nodes.find(node => node.id === forge?.accessNode);
  if (!stock || !work || !navigation.edges.some(edge => edge.kind === 'level' && edge.from === work.id && edge.to === stock.id) ||
      stock.y !== work.y || stock.x !== work.x && stock.z !== work.z) return null;
  const fullWood=familyForgeForId(plot.canonicalId)?.deck==='full-wood';
  const deckAsset=fullWood?'pack2:013':'pack1:007', serviceFloor=fullWood?59:floor, height=fullWood?stock.y:stock.y-.5;
  const at = tradePlacementTransform({ extents: { x: envelope.width, z: envelope.depth } }, plot);
  const center = ([x, z]) => at([x + .5, height, z + .5], 0);
  const feature = (name, asset) => features.find(row => row.name === name && row.assetRef === asset)?.position;
  const sourceAnvil = feature(sourceRow?.anvilName??(inactive?'non-operating anvil':'anvil'), 'pack5:088'), sourceHearth = feature(sourceRow?.hearthName??(inactive?'cold forge-mouth with hollow masonry flue':'forge-mouth'), 'pack4:064');
  if (!sourceAnvil || !sourceHearth) return null;
  const anvil = at(sourceAnvil), hearth = at(sourceHearth);
  const anvilShape = world.pack5Layer?.cell(anvil), hearthShape = world.manual14Layer?.get(hearth);
  if (anvilShape?.symbolicId !== 'pack5:088' || anvilShape.variant !== 'blackiron-horn' ||
      !anvilShape.anchor.every((value, axis) => value === anvil[axis]) ||
      (fullWood?world.get(anvil[0],anvil[1]-1,anvil[2])!==59||world.getPack2State?.(anvil[0],anvil[1]-1,anvil[2])?.id!==59:world.manual14Layer?.get([anvil[0], anvil[1] - 1, anvil[2]])?.variant !== PAIRED_STONE_SLAB) ||
      hearthShape?.asset !== 'pack4:064' || hearthShape.variant !== OPEN_FLUE_MASONRY) return null;

  const deck = new Set(modules.flatMap(({ cells }) => cells.filter(([, y, , asset]) => y === stock.y - 1 && asset === deckAsset)
    .map(([x, , z]) => pointKey([x, z]))));
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }) });
  const usable = local => {
    if (!deck.has(pointKey(local))) return false;
    const point = center(local);
    return matchesServiceFloor(world, point, serviceFloor) && query.grounded(point, smith.body) &&
      !collides(world, ...point) && collides(world, point[0], point[1] - .002, point[2]);
  };
  const connected = (from, to) => {
    const leg = findRoute(query, smith, center(from), center(to), { quota: 8, radius: 5 });
    return leg.status === 'complete' && leg.nodes.length === 1;
  };
  const length = Math.abs(work.x - stock.x) + Math.abs(work.z - stock.z);
  const central = Array.from({ length: length + 1 }, (_, index) =>
    [stock.x + index * Math.sign(work.x - stock.x), stock.z + index * Math.sign(work.z - stock.z)]);
  if (!length || !central.every(usable) || !central.slice(1).every((point, index) =>
    connected(central[index], point) && connected(point, central[index]))) return null;

  const end = central.at(-1), queue = [end], prior = new Map([[pointKey(end), null]]);
  const anvilZone=sourceRow?.anvilSpace?spaces.find(s=>s.id===sourceRow.anvilSpace):forge;
  if(!anvilZone||anvilZone!==forge&&!navigation.edges.some(e=>e.from===forge.accessNode&&e.to===anvilZone.accessNode&&e.kind==='level'))return null;
  const zoneContains=(nx,nz)=>[forge,anvilZone].some(({bounds:{x,z,width,depth}})=>nx>=x&&nz>=z&&nx<x+width&&nz<z+depth);
  for (let index = 0; index < queue.length; index++) {
    const point = queue[index];
    for (const [dx, dz] of moves) {
      const next = [point[0] + dx, point[1] + dz], [nx, nz] = next;
      const key = pointKey(next);
      if (prior.has(key) || !zoneContains(nx,nz) || !usable(next) ||
          !connected(point, next) || !connected(next, point)) continue;
      prior.set(key, point);
      queue.push(next);
    }
  }
  const [ax, , az] = sourceAnvil;
  const service = queue.filter(([px, pz]) => Math.abs(px - ax) + Math.abs(pz - az) === 1);
  if (service.length < 2) return null;
  const [station, guest] = service;
  const finalLeg = [];
  for (let point = station; point !== end; point = prior.get(pointKey(point))) finalLeg.push(point);
  const stitched = [...central, ...finalLeg.reverse()];
  const publicPoint = center(guest);
  return { anvil, hearth, floor:serviceFloor, local: stitched.map(([px, pz]) => [px, height, pz]),
    route: stitched.map(center), publicCell: [Math.floor(publicPoint[0]), publicPoint[1], Math.floor(publicPoint[2])] };
}

async function openOriginalBlacksmithCourse(ports, plot, readBlueprint) {
  if (!plot || !ports.isCurrent()) return null;
  const { canonicalId, sourceVersion } = plot;
  const { getWorld } = ports;
  const world = getWorld(), current = () => getWorld() === world && ports.isCurrent();
  const blueprint = await readBlueprint(canonicalId, sourceVersion);
  if (!blueprint || !current()) return null;
  const sourceRevision = createMobSourceRevision(world);
  const course = inspectOriginalBlacksmithWorkplace(world, blueprint, plot);
  if (!course) return null;
  const exactCourse = JSON.stringify(course);
  let revision = sourceRevision(), clear = true;
  function participates() {
    if (!current()) return false;
    const observed = sourceRevision();
    if (revision !== observed) {
      clear = JSON.stringify(inspectOriginalBlacksmithWorkplace(world, blueprint, plot)) === exactCourse;
      revision = observed;
    }
    return clear && revision === sourceRevision();
  }
  return { world, current, course, participates };
}

function registerOriginalBlacksmith(ports, { scope, placement, placementSha256 }, mounted,
  indexedDB, servesAtStation, biome = 'desert') {
  const { course: { route }, current, participates } = mounted;
  const id = scope.site + ':blacksmith';
  const { registryGeneration } = smithBiomes[biome];
  return openWorkplaceCitizen({ ...ports, indexedDB,
    scope: { worldId: 'world:' + scope.seed, profileId: scope.generator },
    placement: { scope, digest: placementSha256 }, placementReceipt: placement, reference: placement.request.evidence,
    isCurrent: current, participates, scopeToSite: true, registryGeneration, workplace: id,
    displayName: 'Blacksmith', appearance: 'aw:seed-trader', biome,
    assignment: { id, occupation: 'blacksmith', home: route[0], station: route.at(-1), placement: placementSha256 },
    shifts: [route.slice(1), route.slice(0, -1).reverse()], intents, trackCycles: true, servesAtStation,
  });
}

// Exact authored original; normal receipt and mounted fixture checks are required before any owner opens.
export const temperateSmallForgeCandidate = Object.freeze({
  canonicalId: 'r3:blacksmith:temperate:small:1',
  sourceVersion: '5286d94566be0da942364102b5b42b937f212f347eda4baa52a080c06e3f8dd9',
  biome: 'temperate', classification: 'village', turns: 0,
  placementContractSha256: '8723b88df61a77a9e9af5a4f30773a9e5669901f87b4356c76cbf5515a93b5ed',
});
// Approved finite founding delivery using actual Artifice recipe and existing AD5 spread.
export const temperateForgeTerms = Object.freeze({
  itemId: 'artifice:material:flint-flake', buyCoins: 120, sellCoins: 80,
  start: 0, perCompletedShift: 2, foundingShifts: 4, capacity: 8,
});
const hashSource = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value)))), byte => byte.toString(16).padStart(2,'0')).join('');
const staged = (scope,pin,receipt,kind) => {
  if(!/^[a-f0-9]{64}$/.test(pin??''))return false;
  const ref=villagePlacementReceiptReference(scope,pin,kind);
  const route=villagePlacementReceiptRoute(ref);
  return receipt?.request?.source===route.source&&receipt.request.evidence===ref&&receipt.claim===route.claim&&
    Number.isSafeInteger(receipt.revision)&&receipt.revision>0&&(kind!=='road'||receipt.outcome===ref);
};
export const snowSmallForgeCandidate=Object.freeze({canonicalId:'r3:blacksmith:snow:small:1',sourceVersion:'ad509fff5a7509c92ea4d39707a5cb59ce89f9adfe5fba9833427fc1da8a9bcc',biome:'snow',classification:'town',turns:0,placementContractSha256:'9615f2e932355d297ca4a8bb992bdb4c591e1c42604c36ea253e6fa6649d82ed'});
// One more exact Village forge of the same authored family. It names its own authored south entrance.
export const mountainSmallForgeCandidate=Object.freeze({canonicalId:'r3:blacksmith:mountain:small:1',sourceVersion:'0d8bafbe2b478072e40ab02afec10face0278b9b2088ed9eb139f693a9f98798',biome:'mountain',classification:'village',turns:0,entrance:Object.freeze([8,2,18]),placementContractSha256:'ce17d79bcfaa144bbac356d2101c158b6f5248e611f2931204b581a29d753cfd'});
export const mountainMediumForgeCandidate=Object.freeze({canonicalId:'r3:blacksmith:mountain:medium:1',sourceVersion:'67b8c49fc7a09aa84a7451b7a207dd49d54c537763af78e30006e58b6205bec5',biome:'mountain',size:'medium',classification:'village',turns:0,entrance:Object.freeze([10,2,22]),placementContractSha256:'121f47759c9eb8db64efc3843ee300198c29c3d8488580716c5af09533d029fe'});
export const smallForgeCandidates=Object.freeze([temperateSmallForgeCandidate,snowSmallForgeCandidate,mountainSmallForgeCandidate,mountainMediumForgeCandidate,...familyForgeCandidates]);
const registeredSmallForge=canonicalId=>smallForgeCandidates.find(row=>row.canonicalId===canonicalId);
export const readTemperateSmallForgeCustody=(args)=>readSmallForgeCustody(args,temperateSmallForgeCandidate);
export const readSnowSmallForgeCustody=(args)=>readSmallForgeCustody(args,snowSmallForgeCandidate);
async function readSmallForgeCustody({world,receipts,catalog,roads,isCurrent}={},wanted) {
  const {scope,placement,paving,placementSha256,pavedStageSha256}=receipts??{};
  if(isCurrent?.()!==true||scope?.generator!==WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR||
    world?.seed!==scope.seed||world.base?.generationProfile?.generator!==scope.generator||
    settlementClassForSite(scope.site)!==wanted.classification||
    !staged(scope,placementSha256,placement,'placement')||!staged(scope,pavedStageSha256,paving,'road')||
    paving.revision!==placement.revision+1)return null;
  const plots=readVillageCohortPlacements(placement.request.evidence,placement.outcome);
  const [seed,rx,rz]=scope.site.split(':').slice(2).map(Number);
  if(seed!==scope.seed||!plots||plots.some(p=>p.canonicalId.split(':')[2]!==wanted.biome))return null;
  const matches=plots.filter(p=>p.canonicalId===wanted.canonicalId);
  if(matches.length!==1)return null;
  const [plot]=matches, entry=catalog?.get?.(wanted.canonicalId);
  if(plot.sourceVersion!==wanted.sourceVersion||plot.turns!==wanted.turns||
    !settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||
    entry?.canonicalId!==wanted.canonicalId||entry.sourceVersion!==wanted.sourceVersion||
    entry.category!=='blacksmith'||entry.biome!==wanted.biome||entry.size!==(wanted.size??'small')||
    !entry.settlements?.includes(wanted.classification)||!entry.placement||
    await hashSource(entry.placement)!==wanted.placementContractSha256||!isCurrent())return null;
  const blueprint=await catalog?.inspectBlueprint?.(wanted.canonicalId,wanted.sourceVersion);
  if(!blueprint||await hashSource(blueprint)!==wanted.sourceVersion||!isCurrent()||
     !smallForgePavedApproach(world,scope,plot,entry.placement,roads,wanted))return null;
  return {plot,blueprint};
}

/** Actual road custody, bounded to the exact authored south-facing entrance. A remote paver alone is not a grant. */
export const temperateForgePavedApproach=(world,scope,plot,placement,roads)=>smallForgePavedApproach(world,scope,plot,placement,roads,temperateSmallForgeCandidate);
export const snowForgePavedApproach=(world,scope,plot,placement,roads)=>smallForgePavedApproach(world,scope,plot,placement,roads,snowSmallForgeCandidate);
export const registeredForgePavedApproach=(world,scope,plot,placement,roads)=>{const wanted=registeredSmallForge(plot?.canonicalId);return Boolean(wanted)&&smallForgePavedApproach(world,scope,plot,placement,roads,wanted);};
function smallForgePavedApproach(world,scope,plot,placement,roads,wanted){
  if(plot?.canonicalId!==wanted.canonicalId||plot.sourceVersion!==wanted.sourceVersion||plot.turns!==0||
     placement?.entrances?.length!==1||JSON.stringify(placement.entrances[0])!==JSON.stringify({at:wanted.entrance??[6,2,wanted===snowSmallForgeCandidate?17:15],facing:'south',road:true})||
     !Array.isArray(roads)||!roads.length||roads.length>4096)return false;
  const [,rx,rz]=scope.site.split(':').slice(2).map(Number),inside=(x,z)=>settlementRegionContains(rx,rz,x,z);
  const [sx,sy,sz]=placement.entrances[0].at.map((v,i)=>v+plot.origin[i]);
  if(!inside(sx,sz))return false;
  const pavers=new Map(),key=p=>p.join(','),dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  for(const row of roads){
    if(typeof row!=='string'||! /^-?\d+,-?\d+,-?\d+$/.test(row))return false;
    const [x,y,z]=row.split(',').map(Number);
    if(![x,y,z].every(Number.isSafeInteger)||!inside(x,z))return false;
    if(z>sz&&Math.abs(x-sx)+Math.abs(z-sz)<=10&&world.get(x,y,z)===VILLAGE_ROAD_PAVING_ID&&world.getPack2State?.(x,y,z)?.id===VILLAGE_ROAD_PAVING_ID)
      pavers.set(x+','+z,[x,y+1,z]);
  }
  if(pavers.size<2)return false;
  const entrance={at:[sx,sy,sz],facing:'south'},plan={entrances:[entrance]};
  const queue=[],seen=new Set();
  for(const y of [sy,sy-1,sy+1]){
    const first=[sx,y,sz+1];
    if(inside(sx,sz+1)&&hasWalkableSettlementEntrance(world,{plan,approaches:[[first]]},entrance)){
      queue.push([first]);seen.add(key(first));
    }
  }
  for(const path of queue){
    const [x,y,z]=path.at(-1),paver=pavers.get(x+','+z);
    if(paver?.[1]===y)for(const [dx,dz] of dirs){
      const neighbor=pavers.get((x+dx)+','+(z+dz));
      if(neighbor&&verifyPavedVillageConnections(world,[[paver,neighbor]]).ok&&
        hasWalkableSettlementEntrance(world,{plan,approaches:[path]},entrance))return true;
    }
    if(path.length>=12)continue;
    for(const [dx,dz] of dirs)for(const h of [y,y+1,y-1]){
      const nx=x+dx,nz=z+dz,next=[nx,h,nz];
      if(seen.has(key(next))||nz<=sz||Math.abs(nx-sx)+Math.abs(nz-sz)>10||!inside(nx,nz))continue;
      if(!verifyPavedVillageConnections(world,[[path.at(-1),next]]).ok)continue;
      seen.add(key(next));queue.push(path.concat([next]));
    }
  }
  return false;
}

export const openPlacedTemperateSmallForge=(ports,receipts,options)=>openPlacedSmallForge(ports,receipts,options,temperateSmallForgeCandidate);
export const openPlacedSnowSmallForge=(ports,receipts,options)=>openPlacedSmallForge(ports,receipts,options,snowSmallForgeCandidate);
export const openPlacedRegisteredSmallForge=async(ports,receipts,options,canonicalId)=>{const wanted=registeredSmallForge(canonicalId);return wanted?openPlacedSmallForge(ports,receipts,options,wanted):null;};
async function openPlacedSmallForge(ports,receipts,{catalog,roads}={},wanted) {
  if(ports?.isCurrent?.()!==true)return null;
  const world=ports.getWorld(), isCurrent=()=>ports.isCurrent()===true&&ports.getWorld()===world;
  const proof=await readSmallForgeCustody({world,receipts,catalog,roads,isCurrent},wanted);
  if(!proof)return null;
  const mounted=await openOriginalBlacksmithCourse({...ports,isCurrent},proof.plot,()=>proof.blueprint);
  if(!mounted||!isCurrent())return null;
  // Recheck the real door-to-road course if the world geometry changes while the worker is open.
  const sourceRevision=createMobSourceRevision(world);let revision=sourceRevision(),roadClear=true;
  const participates=()=>{
    if(!mounted.participates())return false;
    const next=sourceRevision();
    if(next!==revision){roadClear=smallForgePavedApproach(world,receipts.scope,proof.plot,catalog.get(proof.plot.canonicalId).placement,roads,wanted);revision=next;}
    return roadClear&&revision===sourceRevision();
  };
  return openBlacksmithVenue(ports,receipts,proof.plot,{...mounted,participates},catalog);
}

/** Register the original Small Town forge's physical workday. */
export async function openPlacedDesertSmallBlacksmithWorker(ports, receipts, plots, catalog) {
  const { scope, placement, placementSha256 } = receipts;
  if (settlementClassForSite(scope.site) !== 'town') return null;
  const plot = plots.find(({ canonicalId, sourceVersion, turns }) => canonicalId === smallDesertForge &&
    turns === 0 && hasOriginalBlacksmithHearth(canonicalId, sourceVersion));
  if (!plot || !/^[0-9a-f]{64}$/.test(placementSha256) ||
      placement?.request?.evidence !== villagePlacementReceiptReference(scope, placementSha256, 'placement')) return null;
  const committed = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  if (!committed?.some(row => row.canonicalId === plot.canonicalId && row.sourceVersion === plot.sourceVersion &&
      row.turns === plot.turns && row.origin.every((value, axis) => value === plot.origin?.[axis]))) return null;
  // The committed original pose grants only workday readback. Fetch its
  // source without adding the Small forge to ordinary catalog offers.
  const mounted = await openOriginalBlacksmithCourse(ports, plot, (id, version) => catalog?.inspectBlueprint?.(id, version));
  if (!mounted || mounted.world.seed !== scope.seed || mounted.world.base?.generationProfile?.generator !== scope.generator)
    return null;
  return registerOriginalBlacksmith(ports, receipts, mounted, mountainV8DatabaseFactory(ports.indexedDB));
}

/** Register the exact mounted forge's existing stock and anvil workday. */
export async function openPlacedDesertBlacksmith(ports, receipts, plots, catalog) {
  const settlement = settlementClassForSite(receipts.scope.site);
  if (settlement !== 'town' && settlement !== 'city') return null;
  const plot = plots.find(({ canonicalId, sourceVersion }) =>
    (settlement === 'town' ? canonicalId === smallDesertForge : canonicalId !== smallDesertForge) &&
    desertBlacksmithStockPolicy(canonicalId) && hasOriginalBlacksmithHearth(canonicalId, sourceVersion));
  const mounted = await openOriginalBlacksmithCourse(ports, plot, (id, version) => catalog?.loadBlueprint(id, { settlement, version }));
  return mounted ? openBlacksmithVenue(ports, receipts, plot, mounted, catalog) : null;
}

/** The same anvil workday and stock service, bound only to the exact authored Snow medium forge in a Snow City. */
export async function openPlacedSnowBlacksmith(ports, receipts, plots, catalog) {
  if (settlementClassForSite(receipts.scope.site) !== 'city') return null;
  const plot = plots.find(({ canonicalId, sourceVersion, turns }) => turns === 0 &&
    snowBlacksmithStockPolicy(canonicalId) && isSupportedSnowBlacksmithSource(canonicalId, sourceVersion));
  const mounted = await openOriginalBlacksmithCourse(ports, plot,
    (id, version) => catalog?.loadBlueprint(id, { settlement: 'city', version }));
  return mounted ? openBlacksmithVenue(ports, receipts, plot, mounted, catalog) : null;
}

export async function openReviewedCoppermarketSmallForge(ports, baseline, readCatalog) {
  const { scope, placementSha256, pavedStageSha256 } = baseline;
  const { site, predecessor, road, extension, digest, sourceVersion, origin } = coppermarketForge;
  if (scope.site !== site || placementSha256 !== predecessor || pavedStageSha256 !== road || !ports.isCurrent()) return null;
  const reference = villagePlacementReceiptReference(scope, digest, 'extension', extension);
  const result = await readCombinedVillagePlacementReceipt({ indexedDB: ports.indexedDB, reference, isCurrent: ports.isCurrent });
  if (!result?.ok || !result.replayed || result.receipt.revision !== 3 || !ports.isCurrent()) return null;
  const plots = readVillageExtensionPlacements(reference, result.receipt.outcome);
  const plot = plots?.find(row => row.canonicalId === smallDesertForge && row.sourceVersion === sourceVersion &&
    row.turns === 0 && row.origin.every((value, axis) => value === origin[axis]));
  if (!plot) return null;
  const catalog = await readCatalog();
  const mounted = await openOriginalBlacksmithCourse(ports, plot, (id, version) => catalog?.inspectBlueprint?.(id, version));
  if (!mounted || mounted.world.seed !== scope.seed || mounted.world.base?.generationProfile?.generator !== scope.generator)
    return null;
  const receipts = { scope, placement: result.receipt, placementSha256: digest };
  return openBlacksmithVenue(ports, receipts, plot, mounted, catalog);
}

async function openBlacksmithVenue(ports, receipts, plot, mounted, catalog) {
  const { scope, placement } = receipts;
  const { canonicalId, sourceVersion } = plot;
  const { course: { route, publicCell, anvil }, current, participates } = mounted;
  const { getWorld, readPlayer, readCitizen } = ports;
  const biome = smithBiome(canonicalId);
  const label = catalog.get(canonicalId)?.name ?? smithBiomes[biome].label;
  // Desert and Snow forges keep the ledger revision they were saved with.
  const revision = smithBiomes[biome].revision ?? 'desert-blacksmith';
  const id = scope.site + ':blacksmith';
  const stockPolicyRevision = familyForgeStockPolicy(canonicalId)??smithBiomes[biome].stockPolicy(canonicalId);
  const supply = deliveryStockForPolicy(stockPolicyRevision);
  if (!supply) return null;
  const readPublic = () => observeGroundedService({ getWorld, readPlayer, isCurrent: participates, point: publicCell, floor:mounted.course.floor,
    source: { id: settlementLandmarkId(scope.site, 'blacksmith'), label, canonicalId, sourceVersion, anvil },
  })?.read();
  const indexedDB = mountainV8DatabaseFactory(ports.indexedDB);
  const citizen = await registerOriginalBlacksmith(ports, receipts, mounted, indexedDB,
    () => ports.canTrade?.() === true && readSupplyCycle() > 0 && Boolean(readPublic()), biome);
  if (!citizen) return null;
  function readSupplyCycle() {
    return Math.min(citizen.readCompletedCycles() ?? 0, supply.foundingLots);
  }
  const observe = () => {
    const status = readCitizen(id), actor = status?.actor;
    if (status?.registrationRevision !== citizen.registrationRevision || status.placementRevision !== citizen.placementRevision ||
        status.intent !== intents.rest[0] || !actor?.grounded || !['idle', 'active'].includes(actor.state) ||
        Math.hypot(...actor.position.map((value, axis) => value - route.at(-1)[axis])) > .18) return null;
    return readPublic() ?? null;
  };
  const commerce = await openStockSettlementCommerce({ indexedDB, scope: combinedVillagePlacementScope(scope), seed: scope.seed,
    isCurrent: current, readSupplyCycle,
    readCounter: () => ports.canTrade?.() === true && readSupplyCycle() > 0 ? observe() : null,
  }, { label, placementReference: placement.request.evidence,
    terms: { ...redwashTerms, merchantId: supply.canonicalId, itemId: supply.itemId, placementVersion: sourceVersion,
      catalogRevision: 'civ:'+revision+':wares-v1',
      valuationRevision: 'adventure:ad5:'+revision+'-v1',
      stockPolicyRevision, stockCapacity: supply.capacity, stock: 0 } });
  return commerce ? { citizen, observe, commerce } : null;
}

import {familyForgeCandidates,familyForgeStockPolicy,familyForgeForId} from './original-blacksmith-family-candidates.mjs';
import {matchesModuleProducer} from './original-material-workshops.mjs';


