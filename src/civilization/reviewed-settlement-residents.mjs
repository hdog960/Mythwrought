import { collides } from '../voxel.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

export async function openReviewedSettlementResidents({ indexedDB, storage, getWorld, isCurrent }, receipts,
  { review, homes, displayName, biome = 'desert', workday, scopeToSite = false }) {
  const { scope, placementSha256: digest, pavedStageSha256 } = review;
  const placementReference = villagePlacementReceiptReference(scope, digest);
  const pavingReference = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  const pavingRoute = villagePlacementReceiptRoute(pavingReference);
  const world = getWorld();
  if (world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator ||
      !world.pack5Layer || !isCurrent()) return [];
  const { placement, paving } = receipts;
  if (placement?.revision !== 1 || placement.claim !== scope.site ||
      placement.request?.source !== 'civ:placement' || placement.request.evidence !== placementReference ||
      paving?.revision !== 2 || paving.claim !== pavingRoute.claim || paving.request?.source !== pavingRoute.source ||
      paving.request.evidence !== pavingReference || paving.outcome !== pavingReference) return [];
  const plots = readVillageCohortPlacements(placementReference, placement.outcome);
  if (!plots) return [];
  return registerSettlementResidents({ indexedDB, storage, getWorld, isCurrent }, {
    scope, placement, placementReference, plots, homes, displayName, biome, workday, scopeToSite,
  });
}

export function settlementResidentWorkday(route) {
  return {
    shifts: [route.toReversed().slice(1), route.slice(1)],
    intents: { travel: ['walk-to-home-door', 'return-to-bedside'], rest: ['pause-at-home-door', 'rest-at-bedside'] },
  };
}

export async function registerSettlementResidents({ indexedDB, storage, getWorld, isCurrent },
  { scope, placement, placementReference, plots, homes, displayName, biome, workday, scopeToSite }) {
  const world = getWorld();
  const digest = JSON.parse(placementReference).digest;
  const current = () => getWorld() === world && isCurrent();
  const residentScope = { worldId: 'world:' + scope.seed, profileId: scope.generator };
  const residents = await Promise.allSettled(homes.map(({ id, house, sourceVersion, origin, turns, room,
    bed, bedVariant, bedRotation, route }) => {
    const plot = plots.find(({ canonicalId }) => canonicalId === house);
    if (plot?.sourceVersion !== sourceVersion || plot.turns !== turns ||
        !plot.origin.every((value, axis) => value === origin[axis])) return null;
    const home = route.at(-1);
    const atOriginalBed = () => {
      if (!current()) return false;
      const cell = world.pack5Layer?.cell(bed);
      const [x, y, z] = home;
      return cell?.symbolicId === 'pack5:082' && cell.variant === bedVariant &&
        cell.rotation === bedRotation && !collides(world, x, y, z) && collides(world, x, y - .002, z);
    };
    if (!atOriginalBed()) return null;
    const occupation=workday?.(id);
    return openWorkplaceCitizen({ indexedDB, storage, scope: residentScope, placement: { scope, digest },
      placementReceipt: placement, reference: placementReference, isCurrent: atOriginalBed,
      scopeToSite,
      registryGeneration: id, workplace: id, displayName, appearance: 'aw:seed-trader', biome,
      ...settlementResidentWorkday(route),
      ...occupation,
      assignment: { id, occupation: 'resident', home, bed, room, placement: digest, ...occupation?.assignment } });
  }));
  return current() ? residents.flatMap(result => result.status === 'fulfilled' && result.value ? [result.value] : []) : [];
}
