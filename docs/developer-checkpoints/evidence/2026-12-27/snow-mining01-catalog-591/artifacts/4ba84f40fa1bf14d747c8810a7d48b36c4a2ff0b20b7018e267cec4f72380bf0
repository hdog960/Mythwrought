import { inspectVillageWorkplaces, openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { originalRegionalInns } from './original-regional-inns.mjs';
import { hasWalkableSettlementEntrance } from './village-connection.mjs';
import { inspectVillageGuestRooms, openVillageLodging } from './village-lodging.mjs';

const mountainInns = originalRegionalInns.filter(({ canonicalId }) => canonicalId.startsWith('r1:inn:mountain:'));
// Only Hawthorn and Willowbrook predate explicit Town registration here.
// Other unclassified rows (including Elmguard) remain outside Town service.
const registeredTownInns = (biome, legacyKey) => originalRegionalInns.filter(({ key, canonicalId, settlement }) =>
  canonicalId.startsWith('r1:inn:' + biome + ':') &&
  (settlement === 'town' || (settlement === undefined && legacyKey !== undefined && key === legacyKey)));
const forestTownInns = registeredTownInns('enchanted-forest', 'hawthorn');
const temperateTownInns = registeredTownInns('temperate', 'willowbrook');
const snowTownInns = registeredTownInns('snow');
const townInns = Object.freeze({ mountain: mountainInns, 'enchanted-forest': forestTownInns,temperate:temperateTownInns, snow: snowTownInns });

/** Exact registered source, version and orientation. */
export const isForestTownInnPlot = plot => forestTownInns.some(({ canonicalId, sourceVersion, turns }) =>
  plot?.canonicalId === canonicalId && plot.sourceVersion === sourceVersion && plot.turns === turns);

export const isTemperateTownInnPlot=plot=>temperateTownInns.some(({canonicalId,sourceVersion,turns})=>plot?.canonicalId===canonicalId&&plot.sourceVersion===sourceVersion&&plot.turns===turns);
/** An exact registered Snow Town inn at its one pinned version and turn. */
export const isSnowTownInnPlot = plot => snowTownInns.some(({ canonicalId, sourceVersion, turns }) =>
  plot?.canonicalId === canonicalId && plot.sourceVersion === sourceVersion && plot.turns === turns);
function inspectTownLodging(world, plots, catalog, surveyedPlots, biome) {
  const inns = townInns[biome];
  const eligible = plots.filter(plot => {
    const entry = catalog.get(plot.canonicalId);
    return entry?.biome === biome && entry.category === 'inn' && entry.sourceVersion === plot.sourceVersion &&
      entry.settlements?.includes('town') && entry.placement?.orientations.includes(plot.turns);
  });
  if (!eligible.length) return null;
  for (const { contract, publicCell, route } of inspectVillageWorkplaces(world, eligible, inns)) {
    const plot = eligible.find(({ canonicalId }) => canonicalId === contract.canonicalId);
    const lodging = inspectVillageGuestRooms(world, plot);
    if (!lodging) continue;
    if (surveyedPlots) {
      const surveyed = surveyedPlots.find(({ candidate: { plan } }) =>
        plan.canonicalId === plot.canonicalId && plan.sourceVersion === plot.sourceVersion && plan.turns === plot.turns &&
        plan.origin.length === plot.origin.length && plan.origin.every((coordinate, axis) => coordinate === plot.origin[axis]));
      if (!surveyed || !hasWalkableSettlementEntrance(world, surveyed.candidate)) continue;
    }
    return Object.freeze({ plot, contract, publicCell, route, rooms: lodging.rooms });
  }
  return null;
}

/** Inspect a Town-admitted Mountain inn on the caller's verified terrain and placement. */
export function inspectMountainTownLodging(world, plots, catalog, surveyedPlots) {
  return inspectTownLodging(world, plots, catalog, surveyedPlots, 'mountain');
}

/** Inspect a registered Forest Town inn on the caller's verified terrain and placement. */
export function inspectForestTownLodging(world, plots, catalog, surveyedPlots) {
  return inspectTownLodging(world, plots.filter(isForestTownInnPlot), catalog, surveyedPlots, 'enchanted-forest');
}

async function openTownLodging(ports, receipts, plots, catalog, biome, inspect) {
  if (!catalog || !ports.isCurrent()) return null;
  const inn = inspect(ports.getWorld(), plots, catalog);
  if (!inn) return null;
  const [reception] = await openVillageWorkplaces(ports, receipts, { biome, contracts: [inn.contract] });
  if (!reception || !ports.isCurrent()) return null;
  const lodging = await openVillageLodging(ports, receipts, [inn.plot], reception);
  return lodging && ports.isCurrent() ? { citizen: reception.citizen, lodging } : null;
}

/** Bind a received Town inn to the existing resident and paid lodging owners. */
export function openMountainTownLodging(ports, receipts, plots, catalog) {
  return openTownLodging(ports, receipts, plots, catalog, 'mountain', inspectMountainTownLodging);
}

/** Bind a registered Forest Town inn to the existing innkeeper and paid lodging owners. */
export function openForestTownLodging(ports, receipts, plots, catalog) {
  return openTownLodging(ports, receipts, plots, catalog, 'enchanted-forest', inspectForestTownLodging);
}

export function inspectTemperateTownLodging(world,plots,catalog,surveyedPlots){return inspectTownLodging(world,plots.filter(isTemperateTownInnPlot),catalog,surveyedPlots,'temperate');}
export function openTemperateTownLodging(ports,receipts,plots,catalog){return openTownLodging(ports,receipts,plots,catalog,'temperate',inspectTemperateTownLodging);}

/** Inspect a registered Snow Town inn on the caller's verified terrain and placement. */
export function inspectSnowTownLodging(world, plots, catalog, surveyedPlots) {
  return inspectTownLodging(world, plots.filter(isSnowTownInnPlot), catalog, surveyedPlots, 'snow');
}

/** The same innkeeper and paid lodging owners, for a registered Snow inn in a Snow Town only. */
export function openSnowTownLodging(ports, receipts, plots, catalog) {
  return openTownLodging(ports, receipts, plots, catalog, 'snow', inspectSnowTownLodging);
}
