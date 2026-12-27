import { frostwardTempleSource } from './frostward-temple.mjs';
import { snowHospitalSource } from './avalanche-hospital.mjs';
import { snowCivicHallSource } from './original-civic-hall.mjs';
import { snowBlacksmithSource, snowBlacksmithSupportedSource } from './original-blacksmith-hearth.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { inspectSettlementCatalogCapacity, representedSettlementFunctions } from './settlement-catalog-offer.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { snowLibrary } from './snow-library-librarian.mjs';
import { hasWalkableSettlementEntrance } from './village-connection.mjs';

const workingRoles = ['market', 'industry', 'civic', 'education', 'religion'];

/* Snow City originals the game can operate, one slot per role: { canonicalId, sourceVersion, turns, inspect, open }.
 * `turns` holds each quarter turn proven on the real building. `inspect(world, blueprint, plot)` checks a placed draft.
 * `open(ports, receipts, [plot], catalog)` starts the service and names what it adds to the City: `citizens`, trade
 * `venues`, `observe`, and any field the game reads, such as `libraryLesson`. Null refuses. Catalog approval is separate.
 * Fill only your own slot and import its module inside the row, so separate service patches never meet. */

// Education
// The original library and its recorded v45 librarian.
const education = [{
  canonicalId: snowLibrary.canonicalId, sourceVersion: snowLibrary.sourceVersion, turns: [0, 1, 2, 3],
  async inspect(...draft) {
    const { inspectPlacedSnowLibrary } = await import('./original-library-service.mjs');
    return inspectPlacedSnowLibrary(...draft);
  },
  async open(...city) {
    const { openPlacedSnowLibrary } = await import('./original-library-service.mjs');
    const library = await openPlacedSnowLibrary(...city);
    return library && { citizens: [library.citizen], libraryLesson: library.lesson, observe: library.lesson.observe };
  },
}];

// The original municipal clerk and its records/council course.
const civic = [{
  ...snowCivicHallSource, turns: [0, 2],
  async inspect(...draft) {
    const { inspectOriginalCivicHall } = await import('./original-civic-hall.mjs');
    return inspectOriginalCivicHall(...draft);
  },
  async open(...city) {
    const { openPlacedSnowCivicHall } = await import('./original-civic-hall.mjs');
    const civic = await openPlacedSnowCivicHall(...city);
    return civic && { citizens: [civic.citizen], civicLesson: civic.lesson, observe: civic.lesson.observe };
  },
}];

// The exact medium Snow forge, backed by its authored fixtures and stock workday.
const industry = [snowBlacksmithSource, snowBlacksmithSupportedSource].map(source => ({
  ...source, turns: [0],
  async inspect(...draft) {
    const { inspectOriginalBlacksmithWorkplace } = await import('./original-blacksmith-workplace.mjs');
    return inspectOriginalBlacksmithWorkplace(...draft);
  },
  async open(...city) {
    const { openPlacedSnowBlacksmith } = await import('./original-blacksmith-workplace.mjs');
    const blacksmith = await openPlacedSnowBlacksmith(...city);
    return blacksmith && { citizens: [blacksmith.citizen], venues: [blacksmith.commerce],
      blacksmith, observe: blacksmith.observe };
  },
}));

// Market
// The Four-Winds Winter Trade Lodge: four authored stalls, each with its own attendant and daily stock.
const market = [{
  canonicalId: 'r2:market-square:snow:medium:01',
  sourceVersion: '25d9fea5d2a6aebfe58ed136b7aa324b28fcb8df4d55bc05d6dafdc137be5aaa', turns: [0],
  async inspect(...draft) {
    const { inspectPlacedFourWindsMarket } = await import('./original-four-winds-market.mjs');
    return inspectPlacedFourWindsMarket(...draft);
  },
  async open(ports, receipts, plots) {
    const { openFourWindsMarketStaff } = await import('./original-four-winds-market.mjs');
    const stalls = await openFourWindsMarketStaff(ports, receipts, plots);
    return stalls.length ? { citizens: stalls.map(({ citizen }) => citizen), venues: stalls.map(({ commerce }) => commerce).filter(Boolean),
      observe: () => stalls.reduce((visit, stall) => visit ?? stall.observe(), null) } : null;
  },
}];

// Exact source only; discovery is self-service and does not register a temple worker.
const religion = [{
  canonicalId:frostwardTempleSource.canonicalId,sourceVersion:frostwardTempleSource.sourceVersion,turns:[0],
  async inspect(...draft) {
    const {inspectPlacedFrostwardTemple}=await import('./frostward-temple.mjs');
    return inspectPlacedFrostwardTemple(...draft);
  },
  async open(...city) {
    const {openFrostwardSelfService}=await import('./frostward-temple.mjs');
    return openFrostwardSelfService(...city);
  },
}];

// The Avalanche field hospital is optional and never stands in for another City role.
const health = [{
  ...snowHospitalSource, turns: [0, 1],
  async inspect(...draft) {
    const { inspectPlacedSnowHospital } = await import('./avalanche-hospital.mjs');
    return inspectPlacedSnowHospital(...draft);
  },
  async open(...city) {
    const { openPlacedSnowHospital } = await import('./avalanche-hospital.mjs');
    const clinic = await openPlacedSnowHospital(...city);
    return clinic && { citizens: [clinic.citizen], clinic };
  },
}];

export const snowCityServices = Object.freeze([...education, ...civic, ...industry, ...market, ...religion, ...health]);

const isOperable = ({ inspect, open }) => typeof inspect === 'function' && typeof open === 'function';
const provesTurn = (service, turn) => [service?.turns].flat().includes(turn);
const findService = (services, { canonicalId, sourceVersion }) => services.find(service =>
  service.canonicalId === canonicalId && service.sourceVersion === sourceVersion && isOperable(service));

/** Known without the catalog, so an unstaffed biome adds no download or survey during play. */
export function staffsEveryCityRole(services) {
  const present = representedSettlementFunctions('city', services.filter(isOperable)
    .map(({ canonicalId }) => canonicalId.split(':')[1]));
  return workingRoles.every(role => present.includes(role));
}

/** Apply the stock City size, role and housing rules to approved homes and operated originals only. */
export function inspectCityCapability({ catalog, residentCapacity, allowsNewAlphaBuilding }, biome, services) {
  const capacity = inspectSettlementCatalogCapacity({ catalog, residentCapacity, biome, classification: 'city',
    allowsNewAlphaBuilding: entry => allowsNewAlphaBuilding(entry) && (entry.category === 'house' ||
      entry.placement.orientations.some(turn => provesTurn(findService(services, entry), turn))) });
  return { ...capacity, ready: capacity.byCount.some(({ state }) => state === 'ready-for-terrain-survey') };
}

/** Check every selected building against the cold, paved draft before the City is committed. */
export async function inspectCityDraftServices(world, plots, { catalog, beds, minimumResidents, surveyedPlots, services }) {
  const missing = [], operated = [];
  for (const plot of plots) {
    const { canonicalId, sourceVersion, turns } = plot;
    const category = catalog.get(canonicalId)?.category;
    if (category !== 'house') {
      const service = findService(services, plot);
      const blueprint = provesTurn(service, turns) &&
        await catalog.loadBlueprint(canonicalId, { settlement: 'city', version: sourceVersion });
      if (!blueprint || !await service.inspect(world, blueprint, plot)) {
        missing.push(canonicalId);
        continue;
      }
    }
    operated.push(category);
  }
  const present = representedSettlementFunctions('city', operated);
  missing.push(...['housing', ...workingRoles].filter(role => !present.includes(role)));
  for (const { entry, candidate } of surveyedPlots ?? []) {
    if (entry.category !== 'house' && !hasWalkableSettlementEntrance(world, candidate)) missing.push(entry.canonicalId + ':entrance');
  }
  return { ok: beds >= minimumResidents && missing.length === 0, beds, minimumResidents, missing };
}

/** Open every service whose exact building this City committed, and combine what they add.
 * Each one is bound to its own source version, turn, City approval and this site. A refusal or failure costs only that role. */
export async function openCityServices(ports, receipts, catalog, { biome, services }) {
  const { scope, placement, placementSha256 } = receipts ?? {}, evidence = placement?.request?.evidence;
  if (!ports.isCurrent() || settlementClassForSite(scope?.site) !== 'city' ||
      placement?.revision !== 1 || placement.claim !== scope.site || placement.request?.source !== 'civ:placement' ||
      evidence !== villagePlacementReceiptReference(scope, placementSha256, 'placement')) return null;
  const plots = readVillageCohortPlacements(evidence, placement.outcome);
  if (!plots || plots.some(({ canonicalId }) => canonicalId.split(':')[2] !== biome)) return null;
  const citizens = [], venues = [], visits = [], fields = {};
  // The catalog loads at most two buildings at once. Opening in turn keeps one service from refusing another.
  for (const plot of readVillageCohortPlacements(evidence, placement.outcome) ?? []) {
    const { canonicalId, sourceVersion, turns } = plot, service = findService(services, plot), entry = catalog?.get(canonicalId);
    if (!provesTurn(service, turns) || canonicalId.split(':')[2] !== biome || entry?.sourceVersion !== sourceVersion ||
        !entry.settlements?.includes('city') || !entry.placement?.orientations.includes(turns)) continue;
    let role;
    try {
      role = await service.open(ports, receipts, [plot], catalog);
    } catch (error) {
      console.warn('City service failed to open: ' + canonicalId, error);
    }
    if (!ports.isCurrent()) return null;
    if (!role) continue;
    const { citizens: staff = [], venues: counters = [], observe, ...added } = role;
    const ids = [...citizens, ...staff].map(({ id }) => id);
    if (new Set(ids).size !== ids.length || !staff.every(({ id }) => (id + ':').includes(scope.site + ':')) ||
        Object.keys(added).some(name => Object.hasOwn(fields, name))) {
      console.warn('City service refused, because it repeats another role or belongs to another site: ' + canonicalId);
      continue;
    }
    citizens.push(...staff);
    venues.push(...counters);
    if (observe) visits.push(observe);
    Object.assign(fields, added);
  }
  if (!citizens.length && !visits.length) return null;
  return { citizens, venues, fields, observe: () => visits.reduce((visit, read) => visit ?? read(), null) };
}
