import { saffroncupStockPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { isEnvironmentGenerator } from '../manual-biomes/profile-world.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { openCinnabarWorker, readCinnabarCityArcade, readCinnabarMarket, readCinnabarWorkday } from './cinnabar-citizen.mjs';
import { openSaffroncupStreetGuard } from './city-street-guard.mjs';
import { desertCityHomes } from './desert-city-homes.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements, validVillagePlacementReceiptOutcome, villagePlacementReceiptReference,
  villagePlacementReceiptRoute } from './placement-stage.mjs';
import { combinedVillagePlacementScope, readCombinedVillagePlacementReceipt } from './service-placement.mjs';
import { saffroncupCommute } from './saffroncup-city-commute.mjs';
import { readSaffroncupWorkday } from './saffroncup-publican.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const scope = Object.freeze({ site: 'civ:surface-v1:-88:-3:-1', seed: -88, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR });
const digest = '753e01aa7b8224faa2cb142a6dae2b122af291f6489f9c929875a3bbd6af83a3';
const reference = villagePlacementReceiptReference(scope, digest);
export const saffroncupCommuteReference = villagePlacementReceiptReference(scope, saffroncupCommute.pavedStageSha256, 'road');
const workRoad = villagePlacementReceiptRoute(saffroncupCommuteReference);
export const saffroncupLedgerWorkdaySuffix = ':saffroncup-ledger-publican';
const saffroncupTradeTerms = Object.freeze({
  itemId: 'artifice:material:dry-twig',
  currencyRef: 'adventure:coin',
  currencyLabel: 'coins',
  catalogRevision: 'civ:saffroncup:wares-v1',
  valuationRevision: 'adventure:ad5:saffroncup-v1',
  stockPolicyRevision: saffroncupStockPolicy,
  stockCapacity: 10,
  stock: 8,
  items: 0,
  playerFunds: 1000,
  merchantFunds: 1000,
  baseUnits: 100,
  regionBps: 10000,
  rarityBps: 10000,
  conditionBps: 10000,
  productionFunding: Object.freeze({
    recipeId: 'artifice:recipe:splitwood-slat',
    revision: 'adventure:ad7:saffroncup-v1',
    fundRef: 'civ:saffroncup:production-treasury',
    treasury: 50,
    units: 50,
  }),
});
const existingGenerations = new Map([
  ['citizen:desert-city:-88:-3:-1:medium-011-bedroom-west', 'civ-desert-city-resident-bedroom-west'],
  ['citizen:desert-city:-88:-3:-1:medium-014-west-bedroom', 'civ-desert-city-resident-medium-014-west-bedroom'],
]);
const priorResidents = [...existingGenerations.keys()];
const residences = [
  ...priorResidents.map(id => desertCityHomes.find(home => home.id === id)),
  ...desertCityHomes.filter(({ id }) => !existingGenerations.has(id)),
].map(({ route, bed, ...home }) => ({ ...home, bed: Object.freeze(bed),
  route: Object.freeze(route.map(point => Object.freeze(point))) }));

function readSignedDesertCityPlots(receipt) {
  if (receipt?.claim !== scope.site || receipt.request?.source !== 'civ:placement' ||
      receipt.request.evidence !== reference) return null;
  return readVillageCohortPlacements(reference, receipt.outcome);
}

export function readDesertCityBathhouseLandmark(receipt) {
  const canonicalId = 'r1:bathhouse:desert:large:001';
  const sourceVersion = '07cf6befd8e57c83d4e0562e0e89e02e0dd474918c6fd4a7f7f1aa0e5e742e1e';
  const origin = [-1959, 10, -291];
  const plot = readSignedDesertCityPlots(receipt)?.find(building => building.canonicalId === canonicalId);
  if (plot?.sourceVersion !== sourceVersion || plot.turns !== 0 ||
      !plot.origin.every((value, axis) => value === origin[axis])) return null;
  const point = [13, 1, 2].map((value, axis) => value + plot.origin[axis]);
  return { canonicalId, id: 'qasr-sun-arcade-baths', label: 'Qasr Sun-Arcade Baths', point, floor: BLOCK.STONE };
}

export const isOriginalDesertCity = world => world?.seed === scope.seed &&
  world.base?.generationProfile?.generator === scope.generator;

export async function openCombinedDesertCityVisits({ indexedDB, getWorld, readPlayer, isCurrent }) {
  const world = getWorld();
  if (!isOriginalDesertCity(world) || !isCurrent()) return null;
  const current = () => getWorld() === world && isCurrent();
  const result = await readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: current });
  const receipt = result?.ok && result.replayed ? result.receipt : null;
  if (!receipt || !current()) return null;
  const baths = readDesertCityBathhouseLandmark(receipt);
  const workday = readCinnabarWorkday(receipt);
  const arrival = workday && readCinnabarCityArcade(workday);
  const market = arrival && readCinnabarMarket(workday);
  const institutions = [baths, arrival, market].filter(Boolean);
  function observe() {
    const pose = readPlayer();
    if (pose?.onGround !== true) return null;
    const x = Math.floor(pose.x), z = Math.floor(pose.z);
    const visit = institutions.find(({ point }) => x === point[0] && z === point[2]);
    if (!visit) return null;
    const { id, label, point, floor = BLOCK.WOOD } = visit;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point, floor, source: { id, label } })?.read() ?? null;
  }
  const connectCinnabarQuest = arrival && market ? async (readVisit, available) => {
    const { openCinnabarQuest } = await import('../age-of-integration/private-cinnabar-quest.mjs');
    return openCinnabarQuest({ indexedDB: mountainV8DatabaseFactory(indexedDB),
      scope: { worldId: 'world:' + scope.seed, profileId: scope.generator }, placementReceipt: receipt, readVisit,
      isCurrent: () => current() && available() });
  } : null;
  return { observe, connectCinnabarQuest };
}

export function readDesertCityHomes(receipt) {
  const plots = readSignedDesertCityPlots(receipt);
  if (!plots) return [];
  return residences.flatMap(({ house, sourceVersion, origin, turns, id, bed, room, route, bedVariant }) => {
    const plot = plots.find(({ canonicalId }) => canonicalId === house);
    if (plot?.sourceVersion !== sourceVersion || plot.turns !== turns ||
        !plot.origin.every((value, axis) => value === origin[axis])) return [];
    const assignment = Object.freeze({ id, occupation: 'resident', home: route.at(-1), bed, room, placement: digest });
    return [{ assignment, house, route, placement: { scope, digest }, reference, bedVariant,
      registryGeneration: existingGenerations.get(id) ?? id }];
  });
}

export function readDesertCityWorkdays(placementReceipt, roadReceipt) {
  const homes = readDesertCityHomes(placementReceipt);
  if (saffroncupCommute.placementSha256 !== digest || roadReceipt?.claim !== workRoad.claim ||
      roadReceipt.request?.source !== workRoad.source || roadReceipt.request.evidence !== saffroncupCommuteReference ||
      !validVillagePlacementReceiptOutcome(saffroncupCommuteReference, roadReceipt.outcome)) return homes;
  const tavern = readSaffroncupWorkday(placementReceipt);
  if (!tavern || !tavern.ledgerWorker.every((value, axis) => value === saffroncupCommute.counter[axis])) return homes;
  return homes.map(home => {
    const { assignment } = home;
    if (home.house !== saffroncupCommute.houseId || assignment.room !== saffroncupCommute.room ||
        !assignment.home.every((value, axis) => value === saffroncupCommute.route[0][axis])) return home;
    return { ...home, commute: saffroncupCommute, tavernVersion: tavern.sourceVersion, tavernLandmark: tavern.landmark,
      assignment: Object.freeze({ ...assignment, occupation: 'publican', counter: saffroncupCommute.counter }),
      registryGeneration: assignment.id + saffroncupLedgerWorkdaySuffix };
  });
}

export function desertCityWorkdayMovement({ commute, route }) {
  const away = commute?.route ?? route.toReversed();
  return {
    shifts: [away.slice(1), away.toReversed().slice(1)],
    intents: { travel: [commute ? 'walk-to-tavern-counter' : 'walk-to-home-door', 'return-to-bedside'],
      rest: [commute ? 'serve-in-taproom' : 'pause-at-home-door', 'rest-at-bedside'] },
    ...(commute ? { workplaceSeconds: 60 } : {}),
  };
}

/** Indices of authored commute route points where the publican's body cannot stand. */
export function blockedCommuteRoute(query, route, body) {
  return route.flatMap((point, index) =>
    query.volume(point, body) === 'clear' && query.grounded(point, body) ? [] : [index]);
}

const routeChecks = new WeakMap();
// Owner validation, like the street guard's patrol: the whole authored route is re-read only when the
// world's collision source changes, so a saved player edit anywhere on it is found, loaded or not.
const publicanBody = () => ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader').species.body;
function routeQuery(world) {
  const generator = world.base?.generationProfile?.generator ?? world.generationProfile?.generator;
  return createWorldQuery(isEnvironmentGenerator(generator) ? createM7MobCollisionReader(world) : world, { resident: () => true });
}

export function readSaffroncupRouteBlocked(world) {
  let check = routeChecks.get(world);
  if (!check) {
    check = { query: routeQuery(world), readRevision: createMobSourceRevision(world), revision: undefined, blocked: null,
      body: publicanBody(), runs: 0, totalMs: 0, maxMs: 0 };
    routeChecks.set(world, check);
  }
  const revision = check.readRevision();
  if (revision !== check.revision) {
    const started = performance.now();
    check.blocked = Object.freeze(blockedCommuteRoute(check.query, saffroncupCommute.route, check.body));
    check.revision = revision;
    const elapsed = performance.now() - started;
    check.runs++;
    check.totalMs += elapsed;
    check.maxMs = Math.max(check.maxMs, elapsed);
  }
  return check.blocked;
}

/** How often the live route check ran in this world and how long it took. */
export function readSaffroncupRouteCheckCost(world) {
  const check = routeChecks.get(world);
  return check ? { runs: check.runs, totalMs: check.totalMs, maxMs: check.maxMs } : null;
}

/** Time the full 196-point check with a new reader (first) and the same reader (repeats). Reads only. */
export function measureSaffroncupRouteCheck(world, repeats = 20) {
  const body = publicanBody(), route = saffroncupCommute.route;
  let started = performance.now();
  const query = routeQuery(world);
  const blocked = blockedCommuteRoute(query, route, body);
  const firstMs = performance.now() - started;
  const samples = [];
  for (let index = 0; index < repeats; index++) {
    started = performance.now();
    blockedCommuteRoute(query, route, body);
    samples.push(performance.now() - started);
  }
  samples.sort((a, b) => a - b);
  return { points: route.length, blocked, firstMs, repeats, medianMs: samples[Math.floor(samples.length / 2)],
    maxMs: samples.at(-1) };
}

function isOriginalPublicStance(observer, [x, feet, z]) {
  return observer?.length === 3 && Math.floor(observer[0]) === x &&
    Math.abs(observer[1] - feet) <= .025 && Math.floor(observer[2]) === z;
}

function hasOriginalLedger(world, { fixture, asset, variant, rotation }) {
  const ledger = world.pack5Layer?.cell(fixture);
  return ledger?.symbolicId === asset && ledger.variant === variant && ledger.rotation === rotation &&
    ledger.anchor.every((value, axis) => value === fixture[axis]);
}

export function openDesertCityPublicanCounter({ placementReceipt, roadReceipt, isCurrent, getWorld, readPlayer, readCitizen }) {
  const publican = readDesertCityWorkdays(placementReceipt, roadReceipt).find(home => home.commute);
  const world = getWorld();
  if (!publican || !isCurrent() || world?.seed !== scope.seed ||
      world.base?.generationProfile?.generator !== scope.generator) return null;
  const { id } = publican.assignment;
  const { counter, publicCounter, tavernId } = publican.commute;
  const readRevision = createMobSourceRevision(world);
  function checkCurrent() {
    return isCurrent() && getWorld() === world && hasOriginalLedger(world, publicCounter);
  }
  function read() {
    if (!checkCurrent()) return null;
    const citizen = readCitizen(id);
    const actor = citizen?.actor;
    if (citizen?.id !== id || citizen.registrationRevision !== 1 || citizen.placementRevision !== placementReceipt.revision ||
        citizen.intent !== 'serve-in-taproom' || actor?.grounded !== true ||
        !['active', 'idle'].includes(actor.state)) return null;
    const [x, y, z] = actor.position;
    if (!(Math.hypot(x - counter[0], z - counter[2]) <= .2 && Math.abs(y - counter[1]) <= .025)) return null;
    const visit = observeGroundedService({ getWorld, readPlayer, isCurrent: checkCurrent, point: publicCounter.point, floor: BLOCK.STONE,
      source: { canonicalId: tavernId, sourceVersion: publican.tavernVersion, citizenId: id } })?.read();
    return visit ? { ...visit, sourceRevision: readRevision() } : null;
  }
  return Object.freeze({ read, readSupplyCycle: () => readCitizen(id)?.completedCycles ?? null,
    readLandmark: () => read() ? publican.tavernLandmark : null });
}

export async function openCombinedDesertCityPopulation({ indexedDB, storage, locks, getWorld, readPlayer, readCitizen,
  observeCraft, isCurrent }) {
  const world = getWorld();
  if (!isOriginalDesertCity(world) || !world.pack5Layer || !isCurrent()) return null;
  const current = () => getWorld() === world && isCurrent();
  const [placement, paving] = await Promise.all([reference, saffroncupCommuteReference].map(reference =>
    readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: current })));
  if (!placement?.ok || !placement.replayed || !paving?.ok || !paving.replayed || !current()) return null;
  const ports = { indexedDB: mountainV8DatabaseFactory(indexedDB), storage,
    scope: { worldId: 'world:' + scope.seed, profileId: scope.generator }, isCurrent: current,
    placementReceipt: placement.receipt, roadReceipt: paving.receipt };
  const homes = readDesertCityWorkdays(ports.placementReceipt, ports.roadReceipt);
  const market = readCinnabarWorkday(ports.placementReceipt);
  const [residents, marketWorker, guard] = await Promise.all([
    openDesertCityResidents(ports, world, homes),
    market ? openCinnabarWorker(ports, market).catch(() => null) : null,
    openSaffroncupStreetGuard({ ...ports, placementReceipt: ports.roadReceipt }, world)?.catch(() => null),
  ]);
  const citizens = [...residents, ...[marketWorker, guard].filter(Boolean)];
  if (!citizens.length || !current()) return null;
  const publicanId = homes.find(home => home.commute)?.assignment.id;
  const publican = residents.find(citizen => citizen.id === publicanId);
  const counter = publican ? openDesertCityPublicanCounter({ ...ports, getWorld, readPlayer, readCitizen }) : null;
  const economyScope = combinedVillagePlacementScope(scope);
  const economy = counter ? await import('../age-of-integration/private-roster-adoption.mjs').catch(() => null) : null;
  const shared = { indexedDB: ports.indexedDB, scope: economyScope, seed: world.seed, isCurrent: current };
  const commercePorts = { ...shared, readCounter: counter?.read, readSupplyCycle: counter?.readSupplyCycle };
  let commerce = economy ? await economy.openSharedMerchantCommerce(commercePorts).catch(() => null) : null;
  const isTradeAvailable = () => commerce?.isAvailable() ?? Boolean(economy && counter.read());

  async function openCommerce() {
    if (commerce) return commerce;
    const access = economy && counter.read();
    if (!access) return null;
    // The counter verifies both signed city receipts, the original ledger,
    // the grounded publican and the player's exact public stance.
    const terms = { ...saffroncupTradeTerms, merchantId: access.canonicalId, placementVersion: access.sourceVersion };
    const admitted = await economy.adoptSharedMerchantOffer({ ...commercePorts, terms, placementReference: reference });
    if (!admitted.ok || !current()) return null;
    commerce = await economy.openSharedMerchantCommerce(commercePorts);
    return commerce;
  }

  // A craft committed before an interrupted payout is paid once here, before the player can craft again.
  const production = commerce?.craftRecipe ?
    await economy.reconcileSharedMerchantProduction(shared).catch(() => ({ ok: false, state: 'unavailable' })) : null;
  if (production?.funded?.length) await commerce.refresh();
  const revision = createMobSourceRevision(world);
  async function craft(recipeId) {
    if (commerce?.craftRecipe?.id !== recipeId || !current() || !observeCraft?.()) return false;
    const { openPrivateStarterCombat } = await import('../age-of-integration/private-starter-combat.mjs');
    const owner = await openPrivateStarterCombat({ scope: economyScope, locks, indexedDB: ports.indexedDB,
      world: { revision }, verifyLease: current, observeCraft, handcraftOnly: true });
    let crafted;
    try { crafted = await owner.craft(recipeId); }
    finally { await owner.close(); }
    if (!crafted.ok) return false;
    // The craft receipt stands on its own. A refused or interrupted payout leaves the item in place.
    const payout = await economy.fundSharedMerchantProduction({ ...shared, request: crafted.receipt.request })
      .catch(() => ({ ok: false, state: 'unavailable' }));
    return { receipt: crafted.receipt, payout };
  }
  return current() ? { citizens, residents, publican, counter, marketWorker, guard,
    get commerce() { return commerce; }, isTradeAvailable, openCommerce, production, craft,
    readBlockedRoute: () => readSaffroncupRouteBlocked(world), readRouteCheckCost: () => readSaffroncupRouteCheckCost(world),
    measureRouteCheck: repeats => measureSaffroncupRouteCheck(world, repeats) } : null;
}

export async function openDesertCityResidents(ports, world, homes) {
  if (!isOriginalDesertCity(world)) return [];
  const authoredHomes = homes ?? readDesertCityWorkdays(ports.placementReceipt, ports.roadReceipt);
  const residents = await Promise.allSettled(authoredHomes.map(residence => openDesertCityResident(ports, world, residence)));
  return residents.flatMap(result => result.status === 'fulfilled' && result.value ? [result.value] : []);
}

async function openDesertCityResident(ports, world, residence) {
  const { assignment: { home: [x, y, z], bed, id }, bedVariant, commute } = residence;
  const isCurrent = () => {
    if (!ports.isCurrent()) return false;
    const cell = world.pack5Layer?.cell(bed);
    if (commute) {
      const [cx, cy, cz] = commute.counter;
      if (collides(world, cx, cy, cz) || !collides(world, cx, cy - .002, cz)) return false;
    }
    return cell?.symbolicId === 'pack5:082' && cell.variant === bedVariant &&
      !collides(world, x, y, z) && collides(world, x, y - .002, z);
  };
  if (!isCurrent()) return null;
  return openWorkplaceCitizen({ ...ports, ...residence, isCurrent, workplace: commute ? id + saffroncupLedgerWorkdaySuffix : id,
    displayName: commute ? 'Saffroncup Publican' : 'Desert City Resident', appearance: 'aw:seed-trader', biome: 'desert',
    ...desertCityWorkdayMovement(residence),
    // A blocked commute stands the publican down, as an edited patrol retires the street guard. She stays
    // registered, so a cold reopen keeps her saved schedule until the route clears.
    ...(commute ? { stepHeight: commute.stepHeight, trackCycles: true, continueUnloaded: true,
      participates: () => readSaffroncupRouteBlocked(world).length === 0,
      canStartAtWorkplace: observer => isOriginalPublicStance(observer, commute.publicCounter.point) &&
        hasOriginalLedger(world, commute.publicCounter) } : {}),
  });
}
