import {graniteglowCourse} from './graniteglow-seat-source.mjs';
import {originalDunewellBath} from './original-dunewell-bath.mjs';
import {fitAuthoredWorkerDoorways} from './worker-doorway-course.mjs';
import {generalStoreSources} from './original-general-store.mjs';
import { villageBakeries } from './original-village-bakeries.mjs';
import { originalDesertHearthWorkplaces } from '../../assets/civilization/ordinary-desert-production/hearth-workplaces.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { findRoute } from '../mobs/navigation.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { waterImmersion } from '../physics.mjs';
import { sectionChunkRadius } from '../depth.mjs';
import { inventoryInspectionFor } from './original-inventory-inspection.mjs';
import { seedSortingFor } from './original-seed-sorting.mjs';
import { BLOCK, chunkCoord, collides } from '../voxel.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { runtimeSectionForY } from '../world-height.mjs';
import { brassfanWorkplace } from './brassfan-reception.mjs';
import { matchesServiceFloor, observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements, readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { settlementLandmarkId } from './settlement-identity.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const appearance = 'aw:seed-trader';
const groundedWorkers = new Map(ELDERWOOD_WORKERS.map(({ id, species }) =>
  [id, { ...species, movement: { ...species.movement, stepHeight: 0 } }]));

// Exact Builder rooms and portals. These routes use the native mounted floor.
const workplaces = [
  {
    key: 'saltwind-threshing-store', canonicalId: 'r1:farm-barn:desert:medium:001',
    sourceVersion: '62f4d20c7d167e1000331b68c227dca707a8a03af9fc05af2cdc9cca864298be',
    extents: { x: 25, z: 29 }, turns: 0, building: 'Saltwind Courtyard Threshing Store',
    displayName: 'Saltwind Barn Worker', occupation: 'barn-worker',
    route: [[12, 1, 3], [12, 1, 8], [12, 1, 9], [12, 1, 13], [12, 1, 17]], publicCell: [14, 1, 4],
    publicShift: 1,
    intents: { travel: ['walk-to-threshing-pad', 'return-to-cart-receiving'],
      rest: ['thresh-at-pad', 'attend-cart-receiving'] },
  },
  {
    key: 'saffron-court-bathhouse', canonicalId: 'r1:bathhouse:desert:medium:001',
    sourceVersion: '819f017cbe1057b9b16bc9d2eabd2072f72cdbd9a126a8294f90ef02550319f0',
    extents: { x: 21, z: 23 }, turns: 0, building: 'Saffron Court Bathhouse',
    displayName: 'Saffron Court Bath Attendant', occupation: 'bath-attendant',
    route: [[5, 1, 5], [5, 1, 7], [5, 1, 10], [5, 1, 12]], publicCell: [7, 1, 10], publicShift: 0,
    intents: { travel: ['walk-to-warm-room', 'return-to-changing-room'],
      rest: ['attend-warm-room', 'attend-changing-room'] },
  },
  {
    key: 'siltarch-lantern-court', canonicalId: 'r1:inn:desert:small:003',
    sourceVersion: '11266ba0d7921545e0c7caf0a5ed0b17307784a3ae0ad364fb604d0ef85a8152',
    extents: { x: 39, z: 33 }, turns: 0, building: 'Siltarch Lantern Court Inn',
    displayName: 'Siltarch Innkeeper', occupation: 'innkeeper',
    route: [[12, 1, 3], [12, 1, 4], [13, 1, 4], [13, 1, 5]],
    publicCell: [12, 1, 5], publicShift: 0,
    fixture: { at: [14, 1, 5], numericId: 171, orientation: 0 },
    intents: { travel: ['walk-to-guest-reception', 'walk-to-arrival-hall'],
      rest: ['staff-guest-reception', 'attend-arrival-hall'] },
  },
  brassfanWorkplace,
  ...originalDesertHearthWorkplaces,
  originalDunewellBath,
];

function supportedFloor(world, point, floor) {
  const [x, feet, z] = point;
  return matchesServiceFloor(world, point, floor) && !collides(world, x, feet, z) &&
    collides(world, x, feet - .002, z) && waterImmersion(world, { x, feet, z }) === 0;
}

export const inspectDesertVillageWorkplaces = (world, plots) => inspectVillageWorkplaces(world, plots, workplaces);

export function inspectVillageWorkplaces(world, plots, contracts, {onRefusal}={}) {
  const query = createWorldQuery(createM7MobCollisionReader(world), {
    resident: () => true, sectionAt: runtimeSectionForY,
    observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }),
  });
  return contracts.flatMap(contract => {
    const refuse=(reason,details={})=>{onRefusal?.({canonicalId:contract.canonicalId,reason,...details});return [];};
    const plot = plots.find(candidate => candidate.canonicalId === contract.canonicalId);
    const worker = groundedWorkers.get(contract.appearance ?? appearance);
    if (!worker || plot?.sourceVersion !== contract.sourceVersion || plot.turns !== contract.turns) return refuse('source-or-worker');
    const at = tradePlacementTransform(contract, plot);
    for (const fixture of contract.fixtures ?? (contract.fixture ? [contract.fixture] : [])) {
      const { asset, block, pack2, open, variant, numericId, orientation } = fixture;
      const point = at(fixture.at), facing = (orientation + plot.turns) % 4;
      if (Number.isInteger(block)) {
        if (world.get(...point) !== block) return refuse('block-fixture',{fixture,point,actual:world.get(...point)});
      } else if (pack2) {
        const state = world.getPack2State(...point);
        if (state?.id !== numericId || state.rotation !== facing || open !== undefined && state.open !== open) return refuse('pack2-fixture',{fixture,point,facing,actual:state});
      } else if (asset?.startsWith('pack5:')) {
        const original = world.pack5Layer?.cell(point);
        if (original?.symbolicId !== asset || original.variant !== variant || original.rotation !== facing ||
          !original.anchor?.every((coordinate, axis) => coordinate === point[axis])) return refuse('pack5-fixture',{fixture,point,facing,actual:original});
      } else {
        const original = world.manual14Layer?.get(point);
        if (original?.numericId !== numericId || original.orientation !== facing ||
            variant !== undefined && original.variant !== variant) return refuse('manual14-fixture',{fixture,point,facing,actual:original});
      }
    }
    const center = ([x, feet, z]) => [x + .5, feet, z + .5];
    let route = contract.routeOffset ? contract.routeOffset.map(point => at(point, 0)) :
      contract.route.map(local => center(at(local)));
    const publicCell = contract.publicCell && at(contract.publicCell);
    const floor = contract.floor ?? BLOCK.STONE;
    const pairedStore=[...generalStoreSources,...villageBakeries].find(s=>s.paired&&s.canonicalId===contract.canonicalId&&s.sourceVersion===contract.sourceVersion);
    if(pairedStore){
      if(contract.routeOffset||plot.turns!==0||JSON.stringify(contract.route)!==JSON.stringify(pairedStore.route)||JSON.stringify(contract.paired)!==JSON.stringify(pairedStore.paired)||JSON.stringify(contract.extents)!==JSON.stringify(pairedStore.extents))return refuse('unverified-paired-merchant-route');
      const local=contract.route.map(center),doorways=pairedStore.paired.doors.filter(d=>local.some(p=>p.map(Math.floor).join(',')===d.at.join(','))).map(d=>({...d,plannedClosure:'pack2:020'}));
      const fitted=fitAuthoredWorkerDoorways(world,{local,doorways,turns:plot.turns,at,playerAt:p=>at(p,0),check:p=>supportedFloor(world,p,floor)&&query.grounded(p,worker.body)});
      if(!fitted)return refuse('paired-merchant-doorway-fit',{doors:doorways});route=fitted;
      if(pairedStore.sourceLocalBearing==="graniteglow-exact-mounted-v2"){const exact=graniteglowCourse(world,plot,contract,local,at,p=>supportedFloor(world,p,floor)&&query.grounded(p,worker.body));if(!exact)return refuse("graniteglow-exact-mounted-course");route=exact;}
    }
    const unsupported=route.find(point=>!supportedFloor(world,point,floor))??(publicCell&&!supportedFloor(world,center(publicCell),floor)?center(publicCell):null);
    if(unsupported)return refuse('worker-floor',{point:unsupported,expectedFloor:floor,actualFloor:world.get(Math.floor(unsupported[0]),Math.ceil(unsupported[1])-1,Math.floor(unsupported[2])),floorMatches:matchesServiceFloor(world,unsupported,floor),bodyClear:!collides(world,...unsupported),grounded:collides(world,unsupported[0],unsupported[1]-.002,unsupported[2])});
    const traversable = (from, to) => {
      const leg = findRoute(query, worker, from, to, { quota: 8, radius: 5 });
      const ok=leg.status==='complete'&&leg.nodes.length===1;if(!ok)onRefusal?.({canonicalId:contract.canonicalId,reason:'worker-route-leg',from,to,status:leg.status,nodes:leg.nodes,fromGrounded:query.grounded(from,worker.body),toGrounded:query.grounded(to,worker.body)});return ok;
    };
    if (!route.slice(1).every((point, index) => traversable(route[index], point) && traversable(point, route[index]))) return [];
    return [{ contract, route, publicCell }];
  });
}

export const openDesertVillageWorkplaces = (ports, receipts) => openVillageWorkplaces(ports, receipts, { biome: 'desert', contracts: workplaces });

export async function openVillageWorkplaces(ports, { scope, placement, placementSha256, extension }, { biome, contracts }) {
  const { getWorld, isCurrent, readPlayer, readCitizen } = ports;
  const world = getWorld();
  const reference = placement.request.evidence;
  if (!/^[a-f0-9]{64}$/.test(placementSha256 ?? '') || reference !== villagePlacementReceiptReference(scope, placementSha256,
    extension ? 'extension' : 'placement', extension)) return [];
  const readPlots = extension ? readVillageExtensionPlacements : readVillageCohortPlacements;
  const plots = readPlots(reference, placement.outcome);
  if (!plots || !isCurrent()) return [];
  const ownerScope = { worldId: 'world:' + scope.seed, profileId: scope.generator };
  const revision = createMobSourceRevision(world);
  const active = await Promise.all(inspectVillageWorkplaces(world, plots, contracts).map(async ({ contract, route, publicCell }) => {
    const { key, displayName, occupation, intents, building, publicShift, canonicalId, sourceVersion } = contract;
    const id = scope.site + ':' + key + ':' + occupation;
    const inspecting = inventoryInspectionFor(contract) === contract;
    const hostedVisit = seedSortingFor(contract) === contract || inspecting;
    const tracksCycles = hostedVisit || occupation === 'barn-worker' || contract.stall !== undefined || contract.stockPolicyRevision !== undefined;
    const station = route.at(-1);
    const publicStation = publicShift === 0 ? station : route[0];
    let checkedRevision = revision(), clear = true;
    function routeClear() {
      if (!isCurrent()) return false;
      const before = revision();
      if (checkedRevision !== before) {
        clear = inspectVillageWorkplaces(world, plots, [contract]).length === 1;
        checkedRevision = before;
      }
      return clear && revision() === before;
    }
    const readPublic = () => publicCell && observeGroundedService({
      getWorld, readPlayer, isCurrent, point: publicCell, floor: contract.floor ?? BLOCK.STONE,
      source: { id: settlementLandmarkId(scope.site, key), label: building, canonicalId, sourceVersion,
        ...(contract.publicService && { service: contract.publicService }),
        ...(contract.stall && { stall: contract.stall }) },
    })?.read();
    // A long greenhouse can extend past the player's surface window. Keep the
    // stock clock there, but a distant worker can never confirm a handoff.
    const distant = hostedVisit && route.some(point => [0, 2].some(axis =>
      Math.abs(chunkCoord(point[axis]) - chunkCoord(publicCell[axis])) > sectionChunkRadius(0, 0)));
    const registration = openWorkplaceCitizen({ ...ports, indexedDB: mountainV8DatabaseFactory(ports.indexedDB),
      scope: ownerScope, placement: { scope, digest: placementSha256 }, placementReceipt: placement, reference,
      scopeToSite: true, registryGeneration: contract.registryGeneration ?? 'civ-' + biome + '-village-' + occupation,
      workplace: scope.site + ':' + key,
      biome, appearance: contract.appearance ?? appearance, displayName, participates: routeClear, trackCycles: tracksCycles,
      ...(distant && { continueUnloaded: true }),
      ...(hostedVisit && { visitorHandoff: { canonicalId, sourceVersion, point: publicCell,
        ...(inspecting && { inspection: { kind: contract.recordKind,
          tables: contract.inspectionStations.map(s => contract.fixtures[s.fixture].at) } }),
        observe: () =>
        ports.canTrade?.() === true ? observe() : null } }),
      serviceShift: publicShift, servesAtStation: () => ports.canTrade?.() === true && Boolean(readPublic()) &&
        (!tracksCycles || (citizen.readCompletedCycles() ?? 0) > (citizen.readHandoff?.()?.cycle ?? 0)),
      assignment: { id, occupation, home: route[0], station, placement: placementSha256 },
      shifts: [route.slice(1), route.slice(0, -1).reverse()], intents,
    });
    // Independently scoped workers can fail or retry without losing another workplace.
    const citizen = contract.registryGeneration === undefined ? await registration : await registration.catch(error => {
      console.warn('Original workplace registration failed for ' + id, error);
      return null;
    });
    if (!citizen) return null;
    const observe = publicCell ? () => {
      const status = readCitizen(id), actor = status?.actor;
      if (!routeClear() || status?.registrationRevision !== citizen.registrationRevision ||
          status.placementRevision !== citizen.placementRevision || status.intent !== intents.rest[publicShift] ||
          actor?.grounded !== true || (hostedVisit && !['active', 'idle'].includes(actor.state)) || Math.abs(actor.position[1] - publicStation[1]) > .025 ||
          Math.hypot(actor.position[0] - publicStation[0], actor.position[2] - publicStation[2]) > .18) return null;
      return readPublic() ?? null;
    } : null;
    return { citizen, observe, occupation, canonicalId, sourceVersion };
  }));
  return active.filter(Boolean);
}
