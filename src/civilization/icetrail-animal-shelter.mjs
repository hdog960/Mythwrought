import { speciesEligibility } from '../age-of-discovery/owner-observations.mjs';
import { WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { readReviewedSettlementReceipts } from './reviewed-settlement-startup.mjs';

const stableId = 'r1:stable:snow:small:004';
const stableVersion = '6911280dc0fbba4aa2e007b9cf1412467b99196a457899ef1ab1192a46c5fdec';
const label = 'Icetrail Hollow Windbreak Stable';

// These four authored pens share the same transverse wood roof heights.
// The draft's wagon aisle and provision barn are outside the animal pens.
const penRoof = [0, 0, 7, 8, 8, 9, 9, 0, 0, 0, 0, 0, 9, 9, 8, 8, 7];
const penColumns = x => x >= 2 && x < 7 || x >= 12 && x < 17;
const penRows = z => z >= 3 && z < 9 || z >= 10 && z < 17;

export async function openIcetrailAnimalShelter({ indexedDB, getWorld, isCurrent }) {
  const world = getWorld();
  const generator = world?.base?.generationProfile?.generator;
  if (!isCurrent()) return null;
  const site = world?.seed === 27193 &&
    [WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR].includes(generator)
    ? 'civ:surface-v1:27193:-8:-5'
    : world?.seed === 38612 && generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR
      ? 'civ:surface-v1:38612:-4:2' : null;
  if (!site) return null;
  const current = () => getWorld() === world && isCurrent();
  const receipts = await readReviewedSettlementReceipts({ indexedDB, seed: world.seed, generator,
    site, verifyCurrent: current });
  if (!receipts || !current()) return null;
  const { placement } = receipts;
  const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  const stable = plots?.find(plot => plot.canonicalId === stableId && plot.sourceVersion === stableVersion && plot.turns === 0);
  if (!stable) return null;
  return (mob, query) => current() ? observeIcetrailRoof(world, stable.origin, mob, query) : null;
}

export function observeIcetrailRoof(world, [originX, floorY, originZ], mob, query) {
  if (!speciesEligibility(mob?.species.id)?.breeding) return null;
  const [x, feet, z] = mob.position;
  const { radius } = mob.species.body;
  if (Math.abs(feet - floorY - 1) > .025 || !query.grounded(mob.position, mob.species.body)) return null;
  for (let px = Math.floor(x - radius); px <= Math.floor(x + radius); px++) {
    for (let pz = Math.floor(z - radius); pz <= Math.floor(z + radius); pz++) {
      const column = px - originX;
      if (!penColumns(column) || !penRows(pz - originZ) || world.get(px, floorY, pz) !== BLOCK.STONE ||
          world.get(px, floorY + penRoof[column], pz) !== BLOCK.WOOD) return null;
    }
  }
  return { id: stableId, label };
}
