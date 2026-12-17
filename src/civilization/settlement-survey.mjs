import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { chunkCoord } from '../voxel.mjs';
import { runtimeSectionForY } from '../world-height.mjs';
import { STEP_HEIGHT } from '../physics.mjs';
import { prepareHearthCityCohort, prepareHearthTownCohort, prepareHearthVillageCohort } from './cohort-placement.mjs';
import { openSettlementCatalogOffer } from './settlement-catalog-offer.mjs';
import { scanNaturalSettlementOasis } from './settlement-oasis-access.mjs';
import { createIndexedFoundationScreen, rankExactVillageFoundationCenters, scanVillageBearingTerrain,
  scanVillageFoundationPlot, scarceVillageResidentialFootprints, screenIndexedFoundation } from './settlement-foundation-centers.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementBiomeAt, settlementRegionContains } from './site-discovery.mjs';
import { scanVillageConnection } from './village-connection.mjs';
import { createPlotClearanceCache, hearthPlotReservation, scanHearthPlot } from './village-plot.mjs';
import { canStepFromPaving } from './village-road.mjs';
import { maxSettlementFootprintCuts, prepareSettlementVegetationColumn } from './settlement-footprint-cuts.mjs';
import { maxSettlementFootingFills } from './settlement-footing-fills.mjs';

const prepareCohort = {
  village: prepareHearthVillageCohort,
  town: prepareHearthTownCohort,
  city: prepareHearthCityCohort,
};
const villageDistricts = [[0, 0], [0, -1], [1, 0], [0, 1], [1, -1], [-1, 0], [1, 1], [-1, -1]];
const townDistricts = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [1, 1], [-1, -1]];
const maxSurveyBearingColumns = 32768;
const layoutRewindDepths = [1, 1, 2, 1, 2, 3, 1, 4];
const scarceVillageRewindDepths = [1, 2, 3, 4, 5, 2, 5, 8];
const roadDirections = [[1, 0], [0, -1], [-1, 0], [0, 1]];
const poseKey = ({ plan: { origin, turns } }) => origin.join(',') + ':' + turns;
const plannedFootingCells = (sum, { candidate }) => sum + (candidate.footingFills?.length ?? 0);
const plannedFootprintCuts = (sum, { candidate }) => sum + (candidate.footprintCuts?.length ?? 0);

function lastPlotInSection(plots, sectionKey) {
  if (typeof sectionKey !== 'string' || !/^-?\d+,-?\d+,-?\d+$/.test(sectionKey)) return -1;
  const [cx, cz, section] = sectionKey.split(',').map(Number);
  return plots.findLastIndex(({ candidate: { plan: { bounds: { min, max } } } }) => {
    const bottom = runtimeSectionForY(min[1]), top = runtimeSectionForY(max[1] - 1);
    return bottom !== null && top !== null && bottom <= section && top >= section &&
      chunkCoord(min[0]) <= cx && chunkCoord(max[0] - 1) >= cx &&
      chunkCoord(min[2]) <= cz && chunkCoord(max[2] - 1) >= cz;
  });
}

function defaultPlotOptions(entry, site) {
  const town = site.classification === 'town';
  // The site radius measures the natural center. The district offsets give
  // full-size buildings separate areas to fit without altering that terrain.
  const [x, y, z] = site.center;
  const spacing = site.radius * (town ? 5 : 4);
  const districts = town ? townDistricts : villageDistricts;
  const hearthApproach = entry.category === 'house' ||
    (entry.canonicalId.startsWith('r1:') && (['tavern', 'stable'].includes(entry.category) || town && entry.category === 'inn'));
  const woodlandTheater = site.biome === 'enchanted-forest' && entry.category === 'theater';
  return {
    centers: districts.map(([dx, dz]) => [x + dx * spacing, y, z + dz * spacing]),
    radius: town ? 48 : site.radius * 2, stride: 2,
    supportApproach: hearthApproach || woodlandTheater, tradeApproach: !hearthApproach,
  };
}

function* scanCityPlotOptions(entry, site, seed, isReserved, bearingColumnAt, isCurrent, outerDistrict = false) {
  const { dimensions: [width, , depth], orientations, setbacks } = entry.placement;
  const shapes = [...new Set(orientations.map(turn => turn % 2))]
    .map(quarterTurn => quarterTurn ? [depth, width] : [width, depth]);
  const [siteX, , siteZ] = site.center;
  const spacing = Math.ceil(site.radius / 2);
  const reach = site.radius * (outerDistrict ? 8 : 5);
  const ranked = [];
  for (let dz = -reach; dz <= reach; dz += spacing) {
    for (let dx = -reach; dx <= reach; dx += spacing) {
      if (outerDistrict && Math.max(Math.abs(dx), Math.abs(dz)) <= site.radius * 5) continue;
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
  return { centers, radius: outerDistrict ? 16 : 8, stride: 2, supportApproach: hearth, tradeApproach: !hearth,
    ...(outerDistrict && { outsideBearingIndex: true, includeFineAlignments: true, detourApproach: true }) };
}

/** Find plots and walkable connections without changing the save.
 * The host can refuse poses or supply a fallback search after the first stall.
 * Plot options can read live survey reservations through their third argument.
 * Layout retries require pose verifiers that can be called across branches. */
export function surveySettlement(options) {
  const survey = scanSettlement(options);
  let step = survey.next();
  while (!step.done) step = survey.next();
  return step.value;
}

/** Suspend between pose batches and optionally verify an entire linked layout. */
export async function surveySettlementBatched(options, {
  yieldToHost, posesPerBatch = 8, verifyLayout, preparePlot,
} = {}) {
  if (yieldToHost !== undefined && typeof yieldToHost !== 'function' ||
      verifyLayout !== undefined && typeof verifyLayout !== 'function' ||
      preparePlot !== undefined && typeof preparePlot !== 'function' ||
      !Number.isSafeInteger(posesPerBatch) || posesPerBatch < 1 || posesPerBatch > 32)
    throw TypeError('Invalid settlement survey scheduling options');
  const host = yieldToHost === undefined ? openSettlementHostYield() : null;
  const yieldNow = yieldToHost ?? host.schedule;
  const survey = scanSettlement(options, Boolean(verifyLayout), Boolean(preparePlot));
  let poses = 0;
  try {
    let step = survey.next();
    while (!step.done) {
      let verification;
      if (typeof step.value === 'object') {
        const { layout, entry, site, isCurrent } = step.value;
        await yieldNow(layout ? 'layout-preflight' : 'plot-source');
        try {
          if (layout?.isCurrent()) verification = await verifyLayout(layout);
          else if (isCurrent?.()) verification = await preparePlot(entry, site);
        } catch (error) {
          if (layout?.isCurrent() || isCurrent?.()) throw error;
        }
        poses = 0;
      } else if (step.value || ++poses === posesPerBatch) {
        await yieldNow(step.value ?? 'plot');
        poses = 0;
      }
      step = survey.next(verification);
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

function* scanSettlement({ getWorld, regionX, regionZ, siteCandidate = 0, catalog, isGeographicallyEligible,
  isReserved = () => false, plotOptions, fallbackPlotOptions, plotPriority, candidatesPerPlot = 16,
  observeBearingColumn, readBearingTerrain, preserveOasisAccess = false, verifyPlot = () => true, screenPlotPose,
  onPlotSurvey, onRoadSurvey, onLayoutRefusal, requireFunctionalComposition = false, preserveBuildingCount = false, retryObstructedLayouts = false,
  residentCapacity, populationBeforeInfill = false, rankVillageFoundations = false, rankExactVillageFoundations = false, rankTownFoundations = false,
  rankCityFoundations = false, surveyForestDistricts = false, retryDisconnectedTownPlot = false,
  retryCityResidentialReservations = false, surveyOuterCityHousing = false,
  adaptEntranceTerrain = false, adaptFootingTerrain = false, adaptFootprintTerrain = false },
  checkLayout = false, loadPlotSource = false) {
  const world = getWorld();
  if (!world) return { ok: false, state: 'world-unavailable' };
  const sourceRevision = createMobSourceRevision(world);
  const revision = sourceRevision();
  let revoked = false;
  const isCurrent = () => {
    revoked ||= getWorld() !== world || sourceRevision() !== revision;
    return !revoked;
  };
  const site = discoverProceduralSettlementSite(world, regionX, regionZ, siteCandidate);
  if (!site) return { ok: false, state: 'unsuitable-site' };

  const offer = openSettlementCatalogOffer({ catalog, site, isGeographicallyEligible, requireFunctionalComposition,
    preserveBuildingCount, residentCapacity, populationBeforeInfill });
  if (!offer.ok) return { ...offer, site };
  const minimum = preserveBuildingCount ? offer.count : offer.minimum;
  if (!Number.isSafeInteger(candidatesPerPlot) || candidatesPerPlot < 1) return { ok: false, state: 'invalid-survey-limit' };

  let oasisAccess;
  if (preserveOasisAccess && site.biome === 'desert') {
    yield 'oasis-access';
    const access = yield* scanNaturalSettlementOasis(world, site, { isCurrent, isReserved });
    oasisAccess = access.oasis;
    if (!isCurrent()) return { ok: false, state: 'stale-world' };
  }
  const oasisApproach = new Set(oasisAccess?.route.map(([x, , z]) => x + ',' + z));
  const forestDistricts = surveyForestDistricts && rankExactVillageFoundations && site.biome === 'enchanted-forest' && site.classification === 'village';
  const rankedCity = rankCityFoundations && site.classification === 'city' && !plotOptions;
  const preserveRegion = forestDistricts || rankedCity || rankTownFoundations && site.classification === 'town';
  const authored = world.base?.authoredTerrain;
  const earthworks = authored?.kind === 'settlement-earthworks-preview' ? authored : null;
  const reservedGround = (x, z) => preserveRegion && !settlementRegionContains(regionX, regionZ, x, z) ||
    Boolean(earthworks && !earthworks.permitsTerrain(x, z)) ||
    isReserved(x, z) || oasisApproach.has(x + ',' + z);
  const plots = [], selected = [], reservations = [], placementOptions = [], roadExits = [];
  let cityReservations;
  const openCityReservations = () => cityReservations ??= indexSettlementReservations(plots, reservations, roadExits);
  const reservedOwner = (x, z) => reservedGround(x, z) || (rankedCity ? openCityReservations().road(x, z) :
    reservations.some(reserves => reserves(x, z)));
  const reservedRoad = (x, z) => reservedOwner(x, z) || Boolean(earthworks && !earthworks.permitsRoad(x, z));
  const reservedPlot = (x, z) => reservedOwner(x, z) || (rankedCity ? openCityReservations().exit(x, z) :
    roadExits.some(exit => exit?.has(x + ',' + z)));
  const surveyGround = Object.freeze({ isReserved: reservedPlot });
  const rankedVillage = rankVillageFoundations && site.classification === 'village' && !plotOptions;
  const rankedTown = rankTownFoundations && site.classification === 'town' && !plotOptions;
  const villageSamples = new Map();
  const exactVillage = rankedVillage && rankExactVillageFoundations;
  const rankedFoundations = rankedVillage || rankedTown || rankedCity;
  const screenIndexedPoses = rankedTown || rankedCity || exactVillage && site.biome === 'enchanted-forest';
  const bearingReach = rankedCity || forestDistricts ? 256 : 192;
  const maxDistrictDistance = rankedCity || forestDistricts ? 320 : 240;
  let foundationTerrain, screenFoundation, residentialClearings;
  const rankWithMountainVegetation = adaptFootprintTerrain && site.biome === 'mountain';
  const rankProtection = { reservedAt: (x, _y, z) => reservedGround(x, z) };
  const rankBearingColumnAt = (x, z) => bearingColumnAt(x, z) ??
    prepareSettlementVegetationColumn(world, site, x, z, rankProtection)?.bearing;
  const screenFootingFoundation = (entry, x, z, turns, limit) =>
    screenIndexedFoundation(foundationTerrain, entry.placement, x, z, turns, limit);
  function* foundationOptions(entry, fallback, denseInfillOffset) {
    if (rankedTown && fallback) return { ...defaultPlotOptions(entry, site), includeFineAlignments: retryObstructedLayouts };
    if (!exactVillage && !rankedTown && !rankedCity)
      return yield* scanVillageFoundationPlot(world, site, entry, villageSamples, reservedPlot, isCurrent, fallback);
    foundationTerrain ??= readBearingTerrain && !rankWithMountainVegetation
      ? yield* readBearingTerrain(site, isCurrent, bearingReach)
      : yield* scanVillageBearingTerrain(world, site, rankWithMountainVegetation ? rankBearingColumnAt : bearingColumnAt, isCurrent, bearingReach);
    if (!foundationTerrain) return { centers: [], radius: 2, stride: 1 };
    if (screenIndexedPoses) screenFoundation ??= createIndexedFoundationScreen(foundationTerrain);
    if (residentCapacity && entry.category !== 'house' && residentialClearings === undefined) {
      residentialClearings = scarceVillageResidentialFootprints(site, foundationTerrain,
        catalog.query({ biome: site.biome, settlement: site.classification }), residentCapacity, maxDistrictDistance);
    }
    const conflicts = entry.category === 'house' ? undefined : residentialClearings;
    const ranked = rankExactVillageFoundationCenters(site, entry.placement, foundationTerrain, reservedPlot, conflicts, maxDistrictDistance,
      rankedCity, screenFoundation, denseInfillOffset === undefined ? 16 : 32);
    const hearth = entry.canonicalId.startsWith('r1:');
    const start = denseInfillOffset ?? (fallback ? 8 : 0);
    const centers = ranked.slice(start, start + 8);
    return { centers, radius: denseInfillOffset === undefined ? 4 : 16, stride: 1,
      supportApproach: hearth, tradeApproach: !hearth, detourApproach: true };
  }
  const primary = rankedFoundations ? entry => foundationOptions(entry, false) : plotOptions;
  const secondary = rankedFoundations ? entry => foundationOptions(entry, true) : fallbackPlotOptions;
  const outerCityDistrict = entry => scanCityPlotOptions(entry, site, world.seed, reservedPlot, bearingColumnAt, isCurrent, true);
  const planFor = (entry, pose, terrain) => offer.plan(entry, pose, terrain) ?? { ok: false, reason: 'catalog-ineligible' };
  // Share only the original terrain observations during this revision-checked
  // survey. Reservations and the later write preflight still use fresh checks.
  const bearingColumns = new Map();
  // Layout reservations change between candidates. The clearance cache covers
  // only source cells and is discarded with this revision-checked survey.
  const reusePlotClearance = site.biome === 'enchanted-forest' || site.biome === 'temperate' &&
    !adaptEntranceTerrain && !adaptFootingTerrain && !adaptFootprintTerrain;
  const plotClearance = exactVillage && reusePlotClearance ? createPlotClearanceCache(world) : undefined;
  const sampleBearing = observeBearingColumn ?? readSettlementPlotBearing;
  const bearingColumnAt = (x, z) => {
    const key = x + ',' + z;
    if (!bearingColumns.has(key)) {
      if (bearingColumns.size === maxSurveyBearingColumns) bearingColumns.clear();
      bearingColumns.set(key, sampleBearing(world, x, z, site.biome));
    }
    return bearingColumns.get(key);
  };

  function roadExit(candidate, roadReserved = reservedRoad) {
    const approach = candidate.approaches[0], start = approach.at(-1);
    const distance = Math.min(4, approach.length - 1);
    const structure = hearthPlotReservation(candidate);
    const key = (x, z) => x + ',' + z;
    const seen = new Set([key(start[0], start[2])]);
    const queue = [{ point: start, prior: null }];
    for (const current of queue) {
      const [x, feet, z] = current.point;
      // Protect the lane past the immediate entrance until roads are planned.
      // A dry adjacent cell can still be trapped by the building and its own approach.
      if (current.prior && Math.abs(x - start[0]) + Math.abs(z - start[2]) >= distance) {
        const outlet = new Set();
        for (let step = current; step.prior; step = step.prior) outlet.add(key(step.point[0], step.point[2]));
        return outlet;
      }
      for (const [dx, dz] of roadDirections) {
        const nx = x + dx, nz = z + dz, id = key(nx, nz);
        if (seen.has(id) || structure(nx, nz) || roadReserved(nx, nz) || settlementBiomeAt(nx, nz, world.seed) !== site.biome) continue;
        const surface = bearingColumnAt(nx, nz);
        if (!surface || surface.water || Math.abs(surface.topY + 1 - feet) > STEP_HEIGHT) continue;
        seen.add(id);
        queue.push({ point: [nx, surface.topY + 1, nz], prior: current });
      }
    }
    return null;
  }

  const usedSearchOptions = [], skippedPoses = [];
  function rememberPlot(entry, candidate, options, exit, searchOptions) {
    const { tradeApproach, supportApproach, detourApproach } = options;
    plots.push({ entry, candidate });
    selected.push(entry.canonicalId);
    reservations.push(hearthPlotReservation(candidate));
    placementOptions.push({ contract: entry.placement, candidate: structuredClone(candidate), tradeApproach, supportApproach, detourApproach,
      adaptEntranceTerrain, adaptFootingTerrain, adaptFootprintTerrain,
      ...(screenPlotPose ? { screenPose: pose => screenPlotPose(entry, pose) } : {}) });
    roadExits.push(exit);
    usedSearchOptions.push(searchOptions);
    cityReservations = null;
  }

  function* scanSlot(slot, searchOptions, retainedEntry, housingOnly = false) {
    const skipped = skippedPoses[slot];
    const candidates = retainedEntry ? [retainedEntry] : offer.candidates(slot, selected, candidatesPerPlot);
    if (plotPriority || skipped) candidates.sort((a, b) =>
      (plotPriority?.(b) ?? 0) - (plotPriority?.(a) ?? 0) ||
      Number(skipped?.has(a.canonicalId) ?? false) - Number(skipped?.has(b.canonicalId) ?? false));
    const retryPriority = secondary && searchOptions !== secondary &&
      plotPriority && candidates.length > 0 && plotPriority(candidates[0]) > 0;
    for (const entry of candidates) {
      if (housingOnly && entry.category !== 'house') continue;
      // Exhaust the wider search for a priority plot before lower-priority
      // infill can reserve the remaining terrain.
      if (retryPriority && plotPriority(entry) <= 0) break;
      const prepareWall = loadPlotSource && entry.category === 'city-wall';
      if (prepareWall) {
        const qualification = yield { entry, site, isCurrent };
        if (!isCurrent()) return null;
        if (qualification?.sourceRefusal) {
          onPlotSurvey?.({ canonicalId: entry.canonicalId, slot, selectedCount: offer.count,
            placed: false, centers: 0, attempts: 0, refusals: { [qualification.sourceRefusal]: 1 } });
          continue;
        }
      }
      const options = rankedFoundations ? yield* searchOptions(entry) : searchOptions ? searchOptions(entry, site, surveyGround) : site.classification === 'city'
        ? yield* scanCityPlotOptions(entry, site, world.seed, reservedPlot, bearingColumnAt, isCurrent)
        : defaultPlotOptions(entry, site);
      if (!isCurrent()) return null;
      if (loadPlotSource && !prepareWall && options.centers?.length) {
        yield { entry, site, isCurrent };
        if (!isCurrent()) return null;
      }
      const skippedForEntry = skipped?.get(entry.canonicalId);
      let exit;
      const search = scanHearthPlot(world, site, entry.placement,
        (_contract, pose, terrain) => planFor(entry, pose, terrain), site.classification, {
          ...options, isReserved: reservedPlot, bearingColumnAt, clearance: plotClearance,
          adaptEntranceTerrain, adaptFootingTerrain, adaptFootprintTerrain,
          ...(adaptFootingTerrain || adaptFootprintTerrain ?
            { maxGradeCells: maxSettlementFootingFills - plots.reduce(plannedFootingCells, 0) } : {}),
          ...(adaptFootprintTerrain ?
            { maxFootprintCuts: maxSettlementFootprintCuts - plots.reduce(plannedFootprintCuts, 0) } : {}),
          ...(screenPlotPose ? { screenPose: pose => screenPlotPose(entry, pose) } : {}),
          ...(screenFoundation && !options.outsideBearingIndex ? {
            screenFoundation: (x, z, turns) => screenFoundation(entry.placement, x, z, turns),
            ...(adaptFootingTerrain && { screenFootingFoundation: (x, z, turns, limit) =>
              screenFootingFoundation(entry, x, z, turns, limit) }),
          } : {}),
          includeFineAlignments: options.includeFineAlignments ?? (retryObstructedLayouts && !searchOptions),
          acceptPlacement(candidate) {
            if (skippedForEntry?.has(poseKey(candidate))) return 'already-refused-pose';
            if (earthworks && !earthworks.permitsLot(candidate.plan.bounds, entry, candidate.plan.turns)) return 'outside-earthworks-parcel';
            if (!candidate.approaches[0]?.length || !(options.acceptPlacement?.(candidate) ?? true)) return false;
            if (verifyPlot(entry, candidate) !== true) return 'plot-render-budget';
            exit = exactVillage || rankedCity ? roadExit(candidate) : null;
            return !exactVillage && !rankedCity || exit !== null;
          },
        });
      let step = search.next();
      while (!step.done) {
        yield;
        if (!isCurrent()) return null;
        step = search.next();
      }
      if (!isCurrent()) return null;
      const { candidate, attempts, refusals, indexedRefusals, screenedPoseRefusals } = step.value;
      onPlotSurvey?.({ canonicalId: entry.canonicalId, slot, selectedCount: offer.count, placed: Boolean(candidate),
        centers: options.centers?.length, attempts, refusals,
        ...(indexedRefusals ? { indexedRefusals } : {}), ...(screenedPoseRefusals ? { screenedPoseRefusals } : {}) });
      if (!candidate) continue;
      yield;
      if (!isCurrent()) return null;
      rememberPlot(entry, candidate, options, exit, searchOptions);
      return true;
    }
    return false;
  }

  function* reserveCityHousing(layout) {
    const keys = layout.map(({ entry }) => entry.canonicalId);
    const vacancies = offer.count - keys.length;
    const bedDeficit = offer.minimumResidents - offer.placedHousing(keys);
    const homes = offer.candidates(keys.length, keys, candidatesPerPlot).filter(entry => entry.category === 'house' && residentCapacity(entry) > 0)
      .sort((a, b) => residentCapacity(b) - residentCapacity(a)).slice(0, vacancies);
    if (homes.reduce((beds, entry) => beds + residentCapacity(entry), 0) < bedDeficit) return false;

    const reservedHomes = [], displaced = new Set();
    const newRoad = (x, z) => reservedGround(x, z) || reservedHomes.some(home => home.reservation(x, z));
    const newPlot = (x, z) => newRoad(x, z) || reservedHomes.some(home => home.exit.has(x + ',' + z));
    for (const entry of homes) {
      const centers = rankExactVillageFoundationCenters(site, entry.placement, foundationTerrain, newPlot, [], maxDistrictDistance,
        true, screenFoundation);
      if (loadPlotSource && centers.length) yield { entry, site, isCurrent };
      if (!isCurrent()) return false;
      let home;
      for (let start = 0; start < centers.length && !home; start += 8) {
        const options = { centers: centers.slice(start, start + 8), radius: 16, stride: 1,
          supportApproach: true, tradeApproach: false, detourApproach: true };
        const search = scanHearthPlot(world, site, entry.placement,
          (_contract, pose, terrain) => planFor(entry, pose, terrain), site.classification, {
            ...options, isReserved: newPlot, bearingColumnAt, adaptEntranceTerrain, adaptFootingTerrain, adaptFootprintTerrain,
            ...(adaptFootingTerrain || adaptFootprintTerrain ? { maxGradeCells: maxSettlementFootingFills -
              layout.reduce(plannedFootingCells, 0) - reservedHomes.reduce(plannedFootingCells, 0) } : {}),
            ...(adaptFootprintTerrain ? { maxFootprintCuts: maxSettlementFootprintCuts -
              layout.reduce(plannedFootprintCuts, 0) - reservedHomes.reduce(plannedFootprintCuts, 0) } : {}),
            ...(screenPlotPose ? { screenPose: pose => screenPlotPose(entry, pose) } : {}),
            screenFoundation: (x, z, turns) => screenFoundation(entry.placement, x, z, turns),
            ...(adaptFootingTerrain && { screenFootingFoundation: (x, z, turns, limit) =>
              screenFootingFoundation(entry, x, z, turns, limit) }),
            acceptPlacement(candidate) {
              if (!candidate.approaches[0]?.length || verifyPlot(entry, candidate) !== true) return false;
              const exit = roadExit(candidate, newRoad);
              if (!exit) return false;
              const reservation = hearthPlotReservation(candidate);
              const conflicts = layout.filter(lot => !displaced.has(lot) && (
                cityPlotsOverlap(candidate, reservation, lot.candidate, lot.reservation) ||
                pathTouchesReservation(exit, lot.reservation) || pathTouchesReservation(lot.exit, reservation)));
              if (displaced.size + conflicts.length > 2) return 'housing-reservation-displacement';
              for (const lot of conflicts) displaced.add(lot);
              home = { entry, candidate, options, exit, reservation };
              return true;
            },
          });
        let step = search.next();
        while (!step.done) {
          yield;
          if (!isCurrent()) return false;
          step = search.next();
        }
        const { attempts, refusals, indexedRefusals, screenedPoseRefusals } = step.value;
        onPlotSurvey?.({ canonicalId: entry.canonicalId, slot: keys.length + reservedHomes.length, selectedCount: offer.count,
          placed: Boolean(home), centers: options.centers.length, attempts, refusals, indexedRefusals, screenedPoseRefusals });
      }
      if (!home) return false;
      reservedHomes.push(home);
    }
    // Reuse exact surveyed positions. The displaced roles and beds must pass
    // the normal weighted offer, terrain, road and complete draft checks.
    plots.length = selected.length = reservations.length = placementOptions.length = usedSearchOptions.length = roadExits.length = skippedPoses.length = 0;
    cityReservations = null;
    for (const { entry, candidate, options, exit } of [...layout.filter(lot => !displaced.has(lot)), ...reservedHomes])
      rememberPlot(entry, candidate, options, exit, primary);
    return true;
  }

  const refusedCityPoses = new Map();
  function* relocateCityPlot(sectionKey) {
    const index = lastPlotInSection(plots, sectionKey);
    if (index < 0) return false;
    const { entry, candidate } = plots[index];
    const refused = refusedCityPoses.get(entry.canonicalId) ?? new Set();
    refused.add(poseKey(candidate));
    refusedCityPoses.set(entry.canonicalId, refused);
    const slots = [plots, selected, reservations, placementOptions, roadExits, usedSearchOptions];
    for (const list of slots) list.splice(index, 1);
    cityReservations = null;
    skippedPoses[plots.length] = new Map([[entry.canonicalId, refused]]);
    const moved = (yield* scanSlot(plots.length, primary, entry)) || (yield* scanSlot(plots.length, secondary, entry));
    if (moved) for (const list of slots) list.splice(index, 0, list.pop());
    return moved;
  }

  function proposal(links) {
    const byContract = new Map(plots.map(({ entry }) => [entry.placement, entry]));
    const proposedPlots = plots.slice(), positions = placementOptions.slice();
    const preparePlacement = () => prepareCohort[site.classification]({ getWorld, site, plots: positions,
      planBuildingPlacement: (contract, pose, terrain) => planFor(byContract.get(contract), pose, terrain),
      sourceIsCurrent: isCurrent, isReserved: reservedGround });
    return { ok: true, site, plots: proposedPlots, links, isCurrent, preparePlacement, ...(oasisAccess ? { oasisAccess } : {}) };
  }

  let searchOptions = primary, firstFailure, nativeRefusal, fallbackAttempt = 0, mostPlaced = 0;
  let reservationLayout, reservationAttempted = false, cityRelocations = 0, outerHousingAttempts = 0;
  const rewinds = retryObstructedLayouts ? (exactVillage || rankedCity ? scarceVillageRewindDepths : layoutRewindDepths) : [];
  const targetedSections = new Set();
  const targetedRoadPlots = new Set();
  for (let attempt = 0; ; attempt++) {
    while (plots.length < offer.count) {
      const placed = yield* scanSlot(plots.length, searchOptions);
      if (!isCurrent()) return { ok: false, state: 'stale-world' };
      if (placed) {
        // A wide search for one building does not imply the next
        // original footprint needs the wider districts as well.
        if ((rankedTown || rankedCity) && searchOptions === secondary) searchOptions = primary;
        continue;
      }
      if (!secondary || searchOptions === secondary) {
        const nearCapacity = offer.count - plots.length <= 4;
        if (surveyOuterCityHousing && rankedCity && nearCapacity && outerHousingAttempts < 4 &&
            offer.placedHousing?.(selected) < offer.minimumResidents && offer.missingFunctions?.(selected).length === 0) {
          // Try spare residential lots beyond the crowded early district after
          // the required roles are placed. Normal region boundaries still apply.
          outerHousingAttempts++;
          const placed = yield* scanSlot(plots.length, outerCityDistrict, undefined, true);
          if (!isCurrent()) return { ok: false, state: 'stale-world' };
          if (placed) {
            searchOptions = primary;
            continue;
          }
        }
        if (reservationAttempted && plots.length === offer.count - 1 && searchOptions === secondary) {
          // The last exact residence may need a wider alignment search once
          // required services and the scarce housing lots have reserved land.
          let fitted;
          for (const offset of [0, 8, 16, 24]) {
            fitted = yield* scanSlot(plots.length, entry => foundationOptions(entry, false, offset));
            if (!isCurrent()) return { ok: false, state: 'stale-world' };
            if (fitted) break;
          }
          if (!fitted) {
            yield* scanSlot(plots.length, outerCityDistrict);
            if (!isCurrent()) return { ok: false, state: 'stale-world' };
          }
        }
        break;
      }
      searchOptions = secondary;
      yield 'fallback-district';
      if (!isCurrent()) return { ok: false, state: 'stale-world' };
    }

    const missing = offer.missingFunctions?.(selected);
    let failure, connectedPlots;
    if (plots.length < minimum) {
      failure = { state: 'incomplete-settlement', plotsFound: plots.length, minimum };
    } else if (missing?.length) {
      failure = { state: 'incomplete-settlement-functions', missing };
    } else if (offer.placedHousing && offer.placedHousing(selected) < offer.minimumResidents) {
      failure = { state: 'incomplete-settlement-housing', beds: offer.placedHousing(selected), minimumResidents: offer.minimumResidents };
    } else {
      const connection = yield* connectSettlementPlots(world, site, plots, reservedRoad, isCurrent, bearingColumnAt, onRoadSurvey);
      if (!isCurrent()) return { ok: false, state: 'stale-world' };
      if (connection.connected.size < plots.length) {
        failure = { state: 'disconnected-settlement', plotsFound: plots.length };
        connectedPlots = connection.connected;
      } else {
        const layout = proposal(connection.links);
        if (!checkLayout) return layout;
        const verified = yield { layout };
        if (!isCurrent()) return { ok: false, state: 'stale-world' };
        if (verified?.ok === true) return layout;
        if (verified?.ok !== false || typeof verified.state !== 'string')
          throw TypeError('Settlement layout verification returned no decision');
        if (verified.retry !== true) return { ...verified, site };
        nativeRefusal = failure = verified;
      }
    }

    onLayoutRefusal?.({ attempt, state: failure.state, selectedCount: offer.count, missingFunctions: missing,
      residents: offer.placedHousing?.(selected), minimumResidents: offer.minimumResidents,
      disconnected: connectedPlots ? plots.flatMap(({ entry }, index) => connectedPlots.has(index) ? [] : [entry.canonicalId]) : [],
      plots: plots.map(({ entry, candidate }) => ({ canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion,
        origin: [...candidate.plan.origin], turns: candidate.plan.turns, foundations: candidate.plan.foundationCells })) });
    if (!firstFailure || (exactVillage || rankedCity) && plots.length > mostPlaced) {
      firstFailure = failure;
      mostPlaced = plots.length;
    }
    if (retryCityResidentialReservations && rankedCity && !reservationAttempted && offer.placedHousing &&
        failure.state === 'incomplete-settlement' && !missing?.length && plots.length >= offer.count - 2 &&
        offer.placedHousing(selected) < offer.minimumResidents &&
        (!reservationLayout || plots.length > reservationLayout.length || plots.length === reservationLayout.length &&
          offer.placedHousing(selected) > offer.placedHousing(reservationLayout.map(({ entry }) => entry.canonicalId)))) {
      reservationLayout = plots.map((plot, index) => ({ ...plot, options: placementOptions[index],
        reservation: reservations[index], exit: roadExits[index] }));
    }
    if (attempt >= rewinds.length && reservationLayout && !reservationAttempted) {
      reservationAttempted = true;
      yield 'residential-reservations';
      if (yield* reserveCityHousing(reservationLayout)) {
        searchOptions = primary;
        continue;
      }
      if (!isCurrent()) return { ok: false, state: 'stale-world' };
    }
    if (reservationAttempted && failure.state === 'construction-layout-refused' && cityRelocations < 3) {
      cityRelocations++;
      yield 'city-render-relocation';
      if (yield* relocateCityPlot(failure.sectionKey)) continue;
      if (!isCurrent()) return { ok: false, state: 'stale-world' };
    }
    if (!plots.length || attempt >= rewinds.length) {
      const { retry, ...refusal } = nativeRefusal ?? firstFailure;
      return { ok: false, ...refusal, site };
    }
    // Keep the verified prefix. A replacement may need the ground or lane
    // held by any of the withdrawn plots. Drop their reservations together.
    const sectionKey = failure.state === 'construction-layout-refused' ? failure.sectionKey : undefined;
    const conflictingPlot = sectionKey && !targetedSections.has(sectionKey) ? lastPlotInSection(plots, sectionKey) : -1;
    const isolatedPlot = (retryDisconnectedTownPlot && site.classification === 'town' || rankedCity) && connectedPlots
      ? plots.findIndex(({ entry }, index) => !connectedPlots.has(index) && !targetedRoadPlots.has(entry.canonicalId)) : -1;
    // Try replacing a contributor to the exact overfull render section
    // before moving unrelated lots. Later refusals can visit earlier plots.
    if (conflictingPlot >= 0) {
      targetedSections.add(sectionKey);
      fallbackAttempt = 0;
    }
    if (isolatedPlot >= 0) {
      targetedRoadPlots.add(plots[isolatedPlot].entry.canonicalId);
      fallbackAttempt = 0;
    }
    const target = Math.max(conflictingPlot, isolatedPlot);
    const rewind = target >= 0 ? target : Math.max(0, plots.length - rewinds[fallbackAttempt++]);
    const { entry, candidate } = plots[rewind];
    const refused = skippedPoses[rewind] ?? new Map();
    const poses = refused.get(entry.canonicalId) ?? new Set();
    poses.add(poseKey(candidate));
    refused.set(entry.canonicalId, poses);
    skippedPoses.length = rewind + 1;
    skippedPoses[rewind] = refused;
    searchOptions = usedSearchOptions[rewind];
    plots.length = selected.length = reservations.length = placementOptions.length = usedSearchOptions.length = roadExits.length = rewind;
    cityReservations = null;
    yield 'alternate-layout';
    if (!isCurrent()) return { ok: false, state: 'stale-world' };
  }
}

/** Index only which exact placement predicates can cover a chunk. */
export function indexSettlementReservations(plots, reservations, roadExits) {
  const chunks = new Map(), exits = new Map();
  function add(reserves, cx, cz) {
    if (!chunks.has(cx)) chunks.set(cx, new Map());
    const column = chunks.get(cx);
    if (!column.has(cz)) column.set(cz, new Set());
    column.get(cz).add(reserves);
  }
  for (const [index, { candidate }] of plots.entries()) {
    const reserves = reservations[index];
    const { min, max } = candidate.plan.bounds;
    for (let cx = chunkCoord(min[0]); cx <= chunkCoord(max[0] - 1); cx++) {
      for (let cz = chunkCoord(min[2]); cz <= chunkCoord(max[2] - 1); cz++) add(reserves, cx, cz);
    }
    for (const lane of candidate.approaches) {
      for (const [x, , z] of lane) add(reserves, chunkCoord(x), chunkCoord(z));
    }
  }
  for (const keys of roadExits) {
    for (const key of keys ?? []) {
      const [x, z] = key.split(',').map(Number);
      if (!exits.has(x)) exits.set(x, new Set());
      exits.get(x).add(z);
    }
  }
  return {
    road(x, z) {
      if (!Number.isInteger(x) || !Number.isInteger(z)) return reservations.some(reserves => reserves(x, z));
      const candidates = chunks.get(chunkCoord(x))?.get(chunkCoord(z));
      if (candidates) for (const reserves of candidates) if (reserves(x, z)) return true;
      return false;
    },
    exit: (x, z) => exits.get(x)?.has(z) === true,
  };
}

function pathTouchesReservation(path, reservation) {
  for (const key of path ?? []) {
    const separator = key.indexOf(',');
    if (reservation(Number(key.slice(0, separator)), Number(key.slice(separator + 1)))) return true;
  }
  return false;
}

function cityPlotsOverlap(first, firstReserves, second, secondReserves) {
  const a = first.plan.bounds, b = second.plan.bounds;
  return a.min[0] < b.max[0] && b.min[0] < a.max[0] && a.min[2] < b.max[2] && b.min[2] < a.max[2] ||
    first.approaches.some(lane => lane.some(([x, , z]) => secondReserves(x, z))) ||
    second.approaches.some(lane => lane.some(([x, , z]) => firstReserves(x, z)));
}

function* connectSettlementPlots(world, site, plots, reserved, isCurrent, bearingColumnAt, onRoadSurvey) {
  // Reserve every chosen plot before routing so an early path cannot claim
  // the footprint of a building later in the catalog order.
  const endpoints = plots.map(({ candidate }) => candidate.approaches[0].at(-1));
  const checks = onRoadSurvey ? [] : null;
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
      let detourMargin = 12;
      let found = yield* scanVillageConnection(world, site, start, end, reserved, { bearingColumnAt, isCurrent });
      if (!isCurrent()) return null;
      if ((!found?.forward.ok || !found.reverse.ok) && site.biome === 'snow') {
        detourMargin = 32;
        found = yield* scanVillageConnection(world, site, start, end, reserved, { bearingColumnAt, isCurrent, detourMargin });
        if (!isCurrent()) return null;
      }
      checks?.push({ pair: [i, j], detourMargin, length: found?.route.length ?? 0,
        forward: found?.forward, reverse: found?.reverse });
      if (!found?.forward.ok || !found.reverse.ok) continue;
      let { route } = found;
      if (site.classification !== 'city' &&
          (!canStepFromPaving(route[1][1], start[1]) || !canStepFromPaving(route.at(-2)[1], end[1]))) {
        // Cobble slightly lowers the lower step. Keep a native footpath if
        // neither approach can be connected by another supported paving lane.
        yield 'route';
        if (!isCurrent()) return null;
        const alternate = yield* scanVillageConnection(world, site, start, end, reserved, {
          bearingColumnAt, isCurrent, detourMargin,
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
    if (!joined) break;
  }
  const complete = connected.size === endpoints.length;
  if (onRoadSurvey) onRoadSurvey({ complete, endpoints, connected: [...connected], checks,
    plots: plots.map(({ candidate: { plan, approaches }, entry }) => ({ canonicalId: entry.canonicalId, origin: plan.origin,
      turns: plan.turns, bounds: plan.bounds, approaches })) });
  return { links, connected };
}
