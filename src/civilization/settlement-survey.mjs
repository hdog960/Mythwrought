import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { prepareHearthCityCohort, prepareHearthTownCohort, prepareHearthVillageCohort } from './cohort-placement.mjs';
import { openSettlementCatalogOffer } from './settlement-catalog-offer.mjs';
import { scanNaturalSettlementOasis } from './settlement-oasis-access.mjs';
import { discoverProceduralSettlementSite, readSettlementBearingColumn, settlementBiomeAt } from './site-discovery.mjs';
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

function* scanCityPlotOptions(entry, site, seed, isReserved, bearingColumnAt, isCurrent) {
  const { dimensions: [width, , depth], orientations, setbacks } = entry.placement;
  const shapes = [...new Set(orientations.map(turn => turn % 2))]
    .map(quarterTurn => quarterTurn ? [depth, width] : [width, depth]);
  const [siteX, , siteZ] = site.center;
  const spacing = Math.ceil(site.radius / 2), reach = site.radius * 5;
  const ranked = [];
  for (let dz = -reach; dz <= reach; dz += spacing) {
    for (let dx = -reach; dx <= reach; dx += spacing) {
      const x = siteX + dx, z = siteZ + dz;
      if (isReserved(x, z) || settlementBiomeAt(x, z, seed) !== site.biome) continue;
      const center = bearingColumnAt(x, z);
      if (!center || center.water) continue;
      let relief = Infinity;
      for (const [w, d] of shapes) {
        const hx = Math.floor(w / 2) + setbacks, hz = Math.floor(d / 2) + setbacks;
        const corners = [[x - hx, z - hz], [x + hx, z - hz], [x - hx, z + hz], [x + hx, z + hz]];
        const top = [center.topY];
        for (const [px, pz] of corners) {
          if (isReserved(px, pz) || settlementBiomeAt(px, pz, seed) !== site.biome) break;
          const column = bearingColumnAt(px, pz);
          if (!column || column.water) break;
          top.push(column.topY);
        }
        if (top.length === 5) relief = Math.min(relief, Math.max(...top) - Math.min(...top));
      }
      if (Number.isFinite(relief)) ranked.push({ x, z, y: center.topY + 1, relief, distance: Math.abs(dx) + Math.abs(dz) });
    }
    yield 'city-district';
    if (!isCurrent()) return null;
  }
  const centers = [];
  for (const point of ranked.sort((a, b) => a.relief - b.relief || a.distance - b.distance)) {
    const { x, y, z } = point;
    if (centers.every(([px, , pz]) => Math.abs(px - x) + Math.abs(pz - z) >= spacing * 2)) centers.push([x, y, z]);
    if (centers.length === 8) break;
  }
  // Settlement placement still checks the full rotated footprint and original
  // approaches. The sparse district survey only places promising areas first.
  const hearth = entry.canonicalId.startsWith('r1:');
  return { centers, radius: 8, stride: 2, supportApproach: hearth, tradeApproach: !hearth };
}

/** Find plots and walkable connections without changing the save.
 * The host can refuse poses or supply a fallback search after the first stall. */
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
  isReserved = () => false, plotOptions, fallbackPlotOptions, plotPriority, candidatesPerPlot = 16,
  observeBearingColumn = readSettlementBearingColumn, preserveOasisAccess = false, verifyPlot = () => true,
  requireFunctionalComposition = false }) {
  const world = getWorld();
  if (!world) return { ok: false, state: 'world-unavailable' };
  const sourceRevision = createMobSourceRevision(world);
  const revision = sourceRevision();
  let revoked = false;
  const isCurrent = () => {
    revoked ||= getWorld() !== world || sourceRevision() !== revision;
    return !revoked;
  };
  const site = discoverProceduralSettlementSite(world, regionX, regionZ);
  if (!site) return { ok: false, state: 'unsuitable-site' };

  const offer = openSettlementCatalogOffer({ catalog, site, isGeographicallyEligible, requireFunctionalComposition });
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

  let searchOptions = plotOptions;
  for (let slot = 0; slot < offer.count;) {
    let placed = false;
    const candidates = offer.candidates(slot, selected, candidatesPerPlot);
    if (plotPriority) candidates.sort((a, b) => plotPriority(b) - plotPriority(a));
    const retryPriority = fallbackPlotOptions && searchOptions !== fallbackPlotOptions &&
      plotPriority && candidates.length > 0 && plotPriority(candidates[0]) > 0;
    for (const entry of candidates) {
      // Exhaust the wider search for a priority plot before lower-priority
      // infill can reserve the remaining terrain.
      if (retryPriority && plotPriority(entry) <= 0) break;
      const options = searchOptions ? searchOptions(entry, site) : site.classification === 'city'
        ? yield* scanCityPlotOptions(entry, site, world.seed, reservedPlot, bearingColumnAt, isCurrent)
        : defaultPlotOptions(entry, site);
      if (!isCurrent()) return { ok: false, state: 'stale-world' };
      const search = scanHearthPlot(world, site, entry.placement,
        (_contract, pose, terrain) => planFor(entry, pose, terrain), site.classification, {
          ...options, isReserved: reservedPlot, bearingColumnAt,
          acceptPlacement(candidate) {
            return Boolean(candidate.approaches[0]?.length) && (options.acceptPlacement?.(candidate) ?? true) &&
              verifyPlot(entry, candidate) === true;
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
      const { tradeApproach, supportApproach, detourApproach } = options;
      placementOptions.push({ contract: entry.placement, candidate: structuredClone(candidate), tradeApproach, supportApproach, detourApproach });
      selected.push(entry.canonicalId);
      reservations.push(hearthPlotReservation(candidate));
      placed = true;
      break;
    }
    if (placed) {
      slot++;
    } else {
      if (!fallbackPlotOptions || searchOptions === fallbackPlotOptions) break;
      searchOptions = fallbackPlotOptions;
      yield 'fallback-district';
      if (!isCurrent()) return { ok: false, state: 'stale-world' };
    }
  }
  if (plots.length < offer.minimum) {
    return { ok: false, state: 'incomplete-settlement', site, plotsFound: plots.length, minimum: offer.minimum };
  }
  const missing = offer.missingFunctions?.(selected);
  if (missing?.length) return { ok: false, state: 'incomplete-settlement-functions', site, missing };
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
