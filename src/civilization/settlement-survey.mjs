import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { prepareHearthCityCohort, prepareHearthTownCohort, prepareHearthVillageCohort } from './cohort-placement.mjs';
import { openSettlementCatalogOffer } from './settlement-catalog-offer.mjs';
import { discoverSettlementSite, surveyMountainSettlementAlternate } from './site-discovery.mjs';
import { findVillageConnection } from './village-connection.mjs';
import { hearthPlotReservation, surveyCityServicePlot, surveyHearthCityPlot, surveyHearthTownPlot, surveyHearthVillagePlot } from './village-plot.mjs';

const planners = {
  village: { survey: surveyHearthVillagePlot, prepare: prepareHearthVillageCohort },
  town: { survey: surveyHearthTownPlot, prepare: prepareHearthTownCohort },
  city: { survey: surveyHearthCityPlot, prepare: prepareHearthCityCohort },
};
const villageDistricts = [[0, 0], [0, -1], [1, 0], [0, 1], [1, -1], [-1, 0], [1, 1], [-1, -1]];

function defaultPlotOptions(entry, site) {
  if (site.classification !== 'village') return {};
  // The site radius measures the natural center. The district offsets give
  // full-size buildings separate areas to fit without altering that terrain.
  const [x, y, z] = site.center;
  const spacing = site.radius * 4;
  return {
    centers: villageDistricts.map(([dx, dz]) => [x + dx * spacing, y, z + dz * spacing]),
    radius: site.radius * 2, stride: 2,
    supportApproach: entry.category === 'house', tradeApproach: entry.category !== 'house',
  };
}

/** Find a complete set of plots and walkable connections without changing the save. */
export function surveySettlement({ getWorld, regionX, regionZ, catalog, isGeographicallyEligible,
  isReserved = () => false, plotOptions = defaultPlotOptions, candidatesPerPlot = 16 }) {
  const world = getWorld();
  if (!world) return { ok: false, state: 'world-unavailable' };
  const sourceRevision = createMobSourceRevision(world);
  const revision = sourceRevision();
  const isCurrent = () => getWorld() === world && sourceRevision() === revision;
  const site = discoverSettlementSite(world, regionX, regionZ) ?? surveyMountainSettlementAlternate(world, regionX, regionZ);
  if (!site) return { ok: false, state: 'unsuitable-site' };

  const offer = openSettlementCatalogOffer({ catalog, site, isGeographicallyEligible });
  if (!offer.ok) return { ...offer, site };
  if (!Number.isSafeInteger(candidatesPerPlot) || candidatesPerPlot < 1) return { ok: false, state: 'invalid-survey-limit' };

  const planner = planners[site.classification];
  const plots = [], selected = [], reservations = [], placementOptions = [];
  const reservedPlot = (x, z) => isReserved(x, z) || reservations.some(reserves => reserves(x, z));
  const planFor = (entry, pose, terrain) => offer.plan(entry, pose, terrain) ?? { ok: false, reason: 'catalog-ineligible' };

  for (let slot = 0; slot < offer.count; slot++) {
    let placed = false;
    for (const entry of offer.candidates(slot, selected).slice(0, candidatesPerPlot)) {
      const options = plotOptions(entry, site);
      const surveyPlot = site.classification === 'city' && options.tradeApproach ? surveyCityServicePlot : planner.survey;
      const result = surveyPlot(world, site, entry.placement,
        (_contract, pose, terrain) => planFor(entry, pose, terrain), {
          ...options, isReserved: reservedPlot,
          acceptPlacement(candidate) {
            return Boolean(candidate.approaches[0]?.length) && (options.acceptPlacement?.(candidate) ?? true);
          },
        });
      if (!isCurrent()) return { ok: false, state: 'stale-world' };
      if (!result.candidate) continue;
      const { candidate } = result;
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
  const links = connectSettlementPlots(world, site, plots, reservedPlot);
  if (!isCurrent()) return { ok: false, state: 'stale-world' };
  if (!links) return { ok: false, state: 'disconnected-settlement', site, plotsFound: plots.length };
  const byContract = new Map(plots.map(({ entry }) => [entry.placement, entry]));
  const preparePlacement = () => planner.prepare({ getWorld, site, plots: placementOptions,
    planBuildingPlacement: (contract, pose, terrain) => planFor(byContract.get(contract), pose, terrain),
    sourceIsCurrent: isCurrent, isReserved });
  return { ok: true, site, plots, links, isCurrent, preparePlacement };
}

function connectSettlementPlots(world, site, plots, reserved) {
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
      const found = findVillageConnection(world, site, endpoints[i], endpoints[j], reserved);
      if (!found?.forward.ok || !found.reverse.ok) continue;
      links.push(found.route);
      connected.add(i);
      connected.add(j);
      joined = true;
      break;
    }
    if (!joined) return null;
  }
  return links;
}
