import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { prepareHearthCityCohort, prepareHearthTownCohort, prepareHearthVillageCohort } from './cohort-placement.mjs';
import { openSettlementCatalogOffer } from './settlement-catalog-offer.mjs';
import { scanNaturalSettlementOasis } from './settlement-oasis-access.mjs';
import { discoverSettlementSite, readSettlementBearingColumn, surveyMountainSettlementAlternate } from './site-discovery.mjs';
import { scanVillageConnection } from './village-connection.mjs';
import { hearthPlotReservation, scanHearthPlot } from './village-plot.mjs';
import { canStepFromPaving } from './village-road.mjs';

const prepareCohort = {
  village: prepareHearthVillageCohort,
  town: prepareHearthTownCohort,
  city: prepareHearthCityCohort,
};
const villageDistricts = [[0, 0], [0, -1], [1, 0], [0, 1], [1, -1], [-1, 0], [1, 1], [-1, -1]];
const townDistricts = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [1, 1], [-1, -1]];
const maxSurveyBearingColumns = 32768;

function defaultPlotOptions(entry, site) {
  if (site.classification === 'city') return {};
  const town = site.classification === 'town';
  // The site radius measures the natural center. The district offsets give
  // full-size buildings separate areas to fit without altering that terrain.
  const [x, y, z] = site.center;
  const spacing = site.radius * (town ? 5 : 4);
  const districts = town ? townDistricts : villageDistricts;
  const hearthApproach = entry.category === 'house' ||
    (entry.canonicalId.startsWith('r1:') && ['tavern', 'stable'].includes(entry.category));
  const woodlandTheater = site.biome === 'enchanted-forest' && entry.category === 'theater';
  return {
    centers: districts.map(([dx, dz]) => [x + dx * spacing, y, z + dz * spacing]),
    radius: town ? 48 : site.radius * 2, stride: 2,
    supportApproach: hearthApproach || woodlandTheater, tradeApproach: !hearthApproach,
  };
}

/** Find a complete set of plots and walkable connections without changing the save. */
export function surveySettlement(options) {
  const survey = scanSettlement(options);
  let step = survey.next();
  while (!step.done) step = survey.next();
  return step.value;
}

/** Suspend planning between groups of plot attempts and before native route checks. */
export async function surveySettlementBatched(options, {
  yieldToHost, posesPerBatch = 8,
} = {}) {
  if (yieldToHost !== undefined && typeof yieldToHost !== 'function' ||
      !Number.isSafeInteger(posesPerBatch) || posesPerBatch < 1 || posesPerBatch > 32)
    throw TypeError('Invalid settlement survey scheduling options');
  const host = yieldToHost === undefined ? openSettlementHostYield() : null;
  const yieldNow = yieldToHost ?? host.schedule;
  const survey = scanSettlement(options);
  let poses = 0;
  try {
    let step = survey.next();
    while (!step.done) {
      if (step.value || ++poses === posesPerBatch) {
        await yieldNow(step.value ?? 'plot');
        poses = 0;
      }
      step = survey.next();
    }
    return step.value;
  } finally {
    survey.return();
    host?.close?.();
  }
}

function openSettlementHostYield() {
  const scheduler = globalThis.scheduler;
  if (typeof scheduler?.yield === 'function') return { schedule: () => scheduler.yield() };
  if (typeof globalThis.MessageChannel !== 'function')
    return { schedule: () => new Promise(resolve => setTimeout(resolve, 0)) };
  // Safari can give rendering and input a task boundary without the
  // nested timer delay that accumulates over a full district survey.
  const { port1, port2 } = new MessageChannel();
  return {
    schedule: () => new Promise(resolve => {
      port1.onmessage = () => resolve();
      port2.postMessage(null);
    }),
    close() { port1.close(); port2.close(); },
  };
}

function* scanSettlement({ getWorld, regionX, regionZ, catalog, isGeographicallyEligible,
  isReserved = () => false, plotOptions = defaultPlotOptions, candidatesPerPlot = 16,
  observeBearingColumn = readSettlementBearingColumn, preserveOasisAccess = false }) {
  const world = getWorld();
  if (!world) return { ok: false, state: 'world-unavailable' };
  const sourceRevision = createMobSourceRevision(world);
  const revision = sourceRevision();
  let revoked = false;
  const isCurrent = () => {
    revoked ||= getWorld() !== world || sourceRevision() !== revision;
    return !revoked;
  };
  const site = discoverSettlementSite(world, regionX, regionZ) ?? surveyMountainSettlementAlternate(world, regionX, regionZ);
  if (!site) return { ok: false, state: 'unsuitable-site' };

  const offer = openSettlementCatalogOffer({ catalog, site, isGeographicallyEligible });
  if (!offer.ok) return { ...offer, site };
  if (!Number.isSafeInteger(candidatesPerPlot) || candidatesPerPlot < 1) return { ok: false, state: 'invalid-survey-limit' };

  let oasisAccess;
  if (preserveOasisAccess && site.biome === 'desert') {
    yield 'oasis-access';
    const access = yield* scanNaturalSettlementOasis(world, site, { isCurrent, isReserved });
    oasisAccess = access.oasis;
    if (!isCurrent()) return { ok: false, state: 'stale-world' };
  }
  const oasisApproach = new Set(oasisAccess?.route.map(([x, , z]) => x + ',' + z));
  const reservedGround = (x, z) => isReserved(x, z) || oasisApproach.has(x + ',' + z);
  const plots = [], selected = [], reservations = [], placementOptions = [];
  const reservedPlot = (x, z) => reservedGround(x, z) || reservations.some(reserves => reserves(x, z));
  const planFor = (entry, pose, terrain) => offer.plan(entry, pose, terrain) ?? { ok: false, reason: 'catalog-ineligible' };
  // Share only the original terrain observations during this revision-checked
  // survey. Reservations and the later write preflight still use fresh checks.
  const bearingColumns = new Map();
  const bearingColumnAt = (x, z) => {
    const key = x + ',' + z;
    if (!bearingColumns.has(key)) {
      if (bearingColumns.size === maxSurveyBearingColumns) bearingColumns.clear();
      bearingColumns.set(key, observeBearingColumn(world, x, z));
    }
    return bearingColumns.get(key);
  };

  for (let slot = 0; slot < offer.count; slot++) {
    let placed = false;
    for (const entry of offer.candidates(slot, selected, candidatesPerPlot)) {
      const options = plotOptions(entry, site);
      const search = scanHearthPlot(world, site, entry.placement,
        (_contract, pose, terrain) => planFor(entry, pose, terrain), site.classification, {
          ...options, isReserved: reservedPlot, bearingColumnAt,
          acceptPlacement(candidate) {
            return Boolean(candidate.approaches[0]?.length) && (options.acceptPlacement?.(candidate) ?? true);
          },
        });
      let step = search.next();
      while (!step.done) {
        yield;
        if (!isCurrent()) return { ok: false, state: 'stale-world' };
        step = search.next();
      }
      if (!isCurrent()) return { ok: false, state: 'stale-world' };
      const { candidate } = step.value;
      if (!candidate) continue;
      yield;
      if (!isCurrent()) return { ok: false, state: 'stale-world' };
      plots.push({ entry, candidate });
      const { tradeApproach, supportApproach } = options;
      placementOptions.push({ contract: entry.placement, candidate: structuredClone(candidate), tradeApproach, supportApproach });
      selected.push(entry.canonicalId);
      reservations.push(hearthPlotReservation(candidate));
      placed = true;
      break;
    }
    if (!placed) break;
  }
  if (plots.length < offer.minimum) {
    return { ok: false, state: 'incomplete-settlement', site, plotsFound: plots.length, minimum: offer.minimum };
  }
  const links = yield* connectSettlementPlots(world, site, plots, reservedPlot, isCurrent, bearingColumnAt);
  if (!isCurrent()) return { ok: false, state: 'stale-world' };
  if (!links) return { ok: false, state: 'disconnected-settlement', site, plotsFound: plots.length };
  const byContract = new Map(plots.map(({ entry }) => [entry.placement, entry]));
  const preparePlacement = () => prepareCohort[site.classification]({ getWorld, site, plots: placementOptions,
    planBuildingPlacement: (contract, pose, terrain) => planFor(byContract.get(contract), pose, terrain),
    sourceIsCurrent: isCurrent, isReserved: reservedGround });
  return { ok: true, site, plots, links, isCurrent, preparePlacement, ...(oasisAccess ? { oasisAccess } : {}) };
}

function* connectSettlementPlots(world, site, plots, reserved, isCurrent, bearingColumnAt) {
  // Reserve every chosen plot before routing so an early path cannot claim
  // the footprint of a building later in the catalog order.
  const endpoints = plots.map(({ candidate }) => candidate.approaches[0].at(-1));
  const pairs = [];
  for (const [i, [x, , z]] of endpoints.entries()) {
    for (let j = i + 1; j < endpoints.length; j++) {
      const [a, , b] = endpoints[j];
      pairs.push({ i, j, distance: Math.abs(x - a) + Math.abs(z - b) });
    }
  }
  pairs.sort((a, b) => a.distance - b.distance);

  const connected = new Set([0]), checked = new Set(), links = [];
  while (connected.size < endpoints.length) {
    let joined = false;
    for (const pair of pairs) {
      const { i, j } = pair;
      if (checked.has(pair) || connected.has(i) === connected.has(j)) continue;
      checked.add(pair);
      yield 'route';
      if (!isCurrent()) return null;
      const start = endpoints[i], end = endpoints[j];
      const found = yield* scanVillageConnection(world, site, start, end, reserved, { bearingColumnAt, isCurrent });
      if (!isCurrent()) return null;
      if (!found?.forward.ok || !found.reverse.ok) continue;
      let { route } = found;
      if (site.classification !== 'city' &&
          (!canStepFromPaving(route[1][1], start[1]) || !canStepFromPaving(route.at(-2)[1], end[1]))) {
        // Cobble slightly lowers the lower step. Keep a native footpath if
        // neither approach can be connected by another supported paving lane.
        yield 'route';
        if (!isCurrent()) return null;
        const alternate = yield* scanVillageConnection(world, site, start, end, reserved, {
          bearingColumnAt, isCurrent,
          canUseStep: (from, to) =>
            (from !== start || canStepFromPaving(to[1], start[1])) &&
            (to[0] !== end[0] || to[2] !== end[2] || canStepFromPaving(from[1], end[1])),
        });
        if (!isCurrent()) return null;
        if (alternate?.forward.ok && alternate.reverse.ok) route = alternate.route;
      }
      links.push(route);
      connected.add(i);
      connected.add(j);
      joined = true;
      break;
    }
    if (!joined) return null;
  }
  return links;
}
