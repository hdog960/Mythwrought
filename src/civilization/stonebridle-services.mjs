import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { openRegionalAnimalShelter } from './icetrail-animal-shelter.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { openReviewedSettlementResidents } from './reviewed-settlement-residents.mjs';

const stableId = 'r1:stable:mountain:small:003';

export async function openStonebridleServices(ports, receipts) {
  const { indexedDB, getWorld, isCurrent } = ports;
  const world = getWorld();
  const { placement } = receipts;
  const east = receipts.scope.seed === 28473;
  const [{ review }, { stonebridleHomes }] = await Promise.all(east ? [
    import('../../assets/civilization/seed28473-v55-stonebridle/review.mjs'),
    import('../../assets/civilization/seed28473-v55-stonebridle/residents.mjs'),
  ] : [
    import('../../assets/civilization/negative757-v55-stonebridle/review.mjs'),
    import('../../assets/civilization/negative757-v55-stonebridle/residents.mjs'),
  ]);
  if (receipts.scope.site !== review.scope.site || receipts.scope.seed !== review.scope.seed || !isCurrent()) return null;
  const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  const expected = review.selection.find(({ canonicalId }) => canonicalId === stableId);
  const stable = plots?.find(({ canonicalId, sourceVersion, origin, turns }) =>
    canonicalId === stableId && sourceVersion === expected.sourceVersion && turns === expected.turns &&
    origin.every((value, axis) => value === expected.origin[axis]));
  if (!stable || !isCurrent()) return null;

  const citizens = await openReviewedSettlementResidents(
    { ...ports, indexedDB: mountainV8DatabaseFactory(indexedDB) }, receipts,
    { review, homes: stonebridleHomes, displayName: 'Stonebridle Resident', biome: 'mountain' },
  );
  return isCurrent() ? { citizens, readAnimalShelter: openRegionalAnimalShelter(world, [stable], isCurrent) } : null;
}
