import { deliveryStockForPolicy, desertBlacksmithStockPolicy } from '../age-of-discovery/commerce-settlement.mjs';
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
import { hasOriginalBlacksmithHearth } from './original-blacksmith-hearth.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';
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

/** Derive the stockroom, smith's anvil stance and visitor's stance from the authored workshop deck. */
export function inspectOriginalBlacksmithWorkplace(world, blueprint, plot) {
  if (blueprint.id !== plot.canonicalId || !hasOriginalBlacksmithHearth(blueprint.id, plot.sourceVersion)) return null;
  const { modules, features, navigation, spaces, envelope } = blueprint;
  const forge = spaces.find(space => space.kind === 'forge');
  const store = spaces.find(space => space.kind === 'storage');
  const stock = navigation.nodes.find(node => node.id === store?.accessNode);
  const work = navigation.nodes.find(node => node.id === forge?.accessNode);
  if (!stock || !work || !navigation.edges.some(edge => edge.kind === 'level' && edge.from === work.id && edge.to === stock.id) ||
      stock.y !== work.y || stock.x !== work.x && stock.z !== work.z) return null;
  const at = tradePlacementTransform({ extents: { x: envelope.width, z: envelope.depth } }, plot);
  const center = ([x, z]) => at([x + .5, stock.y - .5, z + .5], 0);
  const feature = (name, asset) => features.find(row => row.name === name && row.assetRef === asset)?.position;
  const sourceAnvil = feature('anvil', 'pack5:088'), sourceHearth = feature('forge-mouth', 'pack4:064');
  if (!sourceAnvil || !sourceHearth) return null;
  const anvil = at(sourceAnvil), hearth = at(sourceHearth);
  const anvilShape = world.pack5Layer?.cell(anvil), hearthShape = world.manual14Layer?.get(hearth);
  if (anvilShape?.symbolicId !== 'pack5:088' || anvilShape.variant !== 'blackiron-horn' ||
      !anvilShape.anchor.every((value, axis) => value === anvil[axis]) ||
      world.manual14Layer?.get([anvil[0], anvil[1] - 1, anvil[2]])?.variant !== PAIRED_STONE_SLAB ||
      hearthShape?.asset !== 'pack4:064' || hearthShape.variant !== OPEN_FLUE_MASONRY) return null;

  const deck = new Set(modules.flatMap(({ cells }) => cells.filter(([, y, , asset]) => y === stock.y - 1 && asset === floor.asset)
    .map(([x, , z]) => pointKey([x, z]))));
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true,
    observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }) });
  const usable = local => {
    if (!deck.has(pointKey(local))) return false;
    const point = center(local);
    return matchesServiceFloor(world, point, floor) && query.grounded(point, smith.body) &&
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
  const { x, z, width, depth } = forge.bounds;
  for (let index = 0; index < queue.length; index++) {
    const point = queue[index];
    for (const [dx, dz] of moves) {
      const next = [point[0] + dx, point[1] + dz], [nx, nz] = next;
      const key = pointKey(next);
      if (prior.has(key) || nx < x || nz < z || nx >= x + width || nz >= z + depth || !usable(next) ||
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
  return { anvil, hearth, floor, local: stitched.map(([px, pz]) => [px, stock.y - .5, pz]),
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
  indexedDB, servesAtStation) {
  const { course: { route }, current, participates } = mounted;
  const id = scope.site + ':blacksmith';
  return openWorkplaceCitizen({ ...ports, indexedDB,
    scope: { worldId: 'world:' + scope.seed, profileId: scope.generator },
    placement: { scope, digest: placementSha256 }, placementReceipt: placement, reference: placement.request.evidence,
    isCurrent: current, participates, scopeToSite: true, registryGeneration: 'civ-desert-blacksmith', workplace: id,
    displayName: 'Blacksmith', appearance: 'aw:seed-trader', biome: 'desert',
    assignment: { id, occupation: 'blacksmith', home: route[0], station: route.at(-1), placement: placementSha256 },
    shifts: [route.slice(1), route.slice(0, -1).reverse()], intents, trackCycles: true, servesAtStation,
  });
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
  const { scope, placement } = receipts;
  const plot = plots.find(({ canonicalId, sourceVersion }) => desertBlacksmithStockPolicy(canonicalId) &&
    hasOriginalBlacksmithHearth(canonicalId, sourceVersion));
  const mounted = await openOriginalBlacksmithCourse(ports, plot, (id, version) => catalog?.loadBlueprint(id, { settlement: 'city', version }));
  if (!mounted) return null;
  const { canonicalId, sourceVersion } = plot;
  const { course: { route, publicCell, anvil }, current, participates } = mounted;
  const { getWorld, readPlayer, readCitizen } = ports;
  const label = catalog.get(canonicalId)?.name ?? 'Desert Blacksmith';
  const id = scope.site + ':blacksmith';
  const stockPolicyRevision = desertBlacksmithStockPolicy(canonicalId);
  const supply = deliveryStockForPolicy(stockPolicyRevision);
  if (!supply) return null;
  const readPublic = () => observeGroundedService({ getWorld, readPlayer, isCurrent: participates, point: publicCell, floor,
    source: { id: settlementLandmarkId(scope.site, 'blacksmith'), label, canonicalId, sourceVersion, anvil },
  })?.read();
  const indexedDB = mountainV8DatabaseFactory(ports.indexedDB);
  const citizen = await registerOriginalBlacksmith(ports, receipts, mounted, indexedDB,
    () => ports.canTrade?.() === true && readSupplyCycle() > 0 && Boolean(readPublic()));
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
      catalogRevision: 'civ:desert-blacksmith:wares-v1', valuationRevision: 'adventure:ad5:desert-blacksmith-v1',
      stockPolicyRevision, stockCapacity: supply.capacity, stock: 0 } });
  return commerce ? { citizen, observe, commerce } : null;
}
