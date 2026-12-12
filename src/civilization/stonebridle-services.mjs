import { stonebridlePens } from '../../assets/civilization/seed28473-v55-stonebridle/shelter.mjs';
import { speciesEligibility } from '../age-of-discovery/owner-observations.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK } from '../voxel.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { openReviewedSettlementResidents } from './reviewed-settlement-residents.mjs';

const penRoofs = stonebridlePens.map(({ covered }) =>
  new Map(covered.map(([x, roof, z]) => [x + ',' + z, roof])));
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
  return isCurrent() ? { citizens, readAnimalShelter: (mob, query) =>
    isCurrent() ? observeStonebridleRoof(world, stable.origin, mob, query) : null } : null;
}

function observeStonebridleRoof(world, [originX, floorY, originZ], mob, query) {
  if (!speciesEligibility(mob?.species.id)?.breeding) return null;
  const [x, feet, z] = mob.position;
  const { radius } = mob.species.body;
  if (Math.abs(feet - floorY - 1) > .025 || !query.grounded(mob.position, mob.species.body)) return null;
  const footprint = [];
  for (let px = Math.floor(x - radius); px <= Math.floor(x + radius); px++) {
    for (let pz = Math.floor(z - radius); pz <= Math.floor(z + radius); pz++) {
      if (world.get(px, floorY, pz) !== BLOCK.STONE) return null;
      footprint.push({ px, pz, column: (px - originX) + ',' + (pz - originZ) });
    }
  }
  const covered = penRoofs.some(pen => footprint.every(({ px, pz, column }) => {
    const roof = pen.get(column);
    return roof !== undefined && world.get(px, floorY + roof, pz) === BLOCK.WOOD;
  }));
  return covered ? { id: stableId, label: 'Stonebridle Switch Yard Stable' } : null;
}
