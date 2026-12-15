import { inspectVillageWorkplaces, openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { originalRegionalInns } from './original-regional-inns.mjs';
import { hasWalkableSettlementEntrance } from './village-connection.mjs';
import { inspectVillageGuestRooms, openVillageLodging } from './village-lodging.mjs';

const mountainInns = originalRegionalInns.filter(({ canonicalId }) => canonicalId.startsWith('r1:inn:mountain:'));

/** Inspect a Town-admitted Mountain inn on the caller's verified terrain and placement. */
export function inspectMountainTownLodging(world, plots, catalog, surveyedPlots) {
  const eligible = plots.filter(plot => {
    const entry = catalog.get(plot.canonicalId);
    return entry?.biome === 'mountain' && entry.category === 'inn' && entry.sourceVersion === plot.sourceVersion &&
      entry.settlements?.includes('town') && entry.placement?.orientations.includes(plot.turns);
  });
  if (!eligible.length) return null;
  for (const { contract, publicCell, route } of inspectVillageWorkplaces(world, eligible, mountainInns)) {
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

/** Bind a received Town inn to the existing resident and paid lodging owners. */
export async function openMountainTownLodging(ports, receipts, plots, catalog) {
  if (!catalog || !ports.isCurrent()) return null;
  const inn = inspectMountainTownLodging(ports.getWorld(), plots, catalog);
  if (!inn) return null;
  const [reception] = await openVillageWorkplaces(ports, receipts, { biome: 'mountain', contracts: [inn.contract] });
  if (!reception || !ports.isCurrent()) return null;
  const lodging = await openVillageLodging(ports, receipts, [inn.plot], reception);
  return lodging && ports.isCurrent() ? { citizen: reception.citizen, lodging } : null;
}
