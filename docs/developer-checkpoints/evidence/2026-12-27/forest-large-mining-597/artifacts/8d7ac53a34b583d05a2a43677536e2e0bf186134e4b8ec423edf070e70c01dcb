import { speciesEligibility } from '../age-of-discovery/owner-observations.mjs';
import { resolvePack3BuilderAsset } from '../builder-assets/pack3.mjs';
import { WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { originalRegionalStableShelters } from './original-stable-shelters.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';

const stableId = 'r1:stable:snow:small:004';
const stableVersion = '6911280dc0fbba4aa2e007b9cf1412467b99196a457899ef1ab1192a46c5fdec';
const label = 'Icetrail Hollow Windbreak Stable';

// These four authored pens share the same transverse wood roof heights.
// The draft's wagon aisle and provision barn are outside the animal pens.
const penRoof = [0, 0, 7, 8, 8, 9, 9, 0, 0, 0, 0, 0, 9, 9, 8, 8, 7];
const penColumns = x => x >= 2 && x < 7 || x >= 12 && x < 17;
const penRows = z => z >= 3 && z < 9 || z >= 10 && z < 17;
const originalStable = plots => plots.find(plot => plot.canonicalId === stableId && plot.sourceVersion === stableVersion && plot.turns === 0);
const nativeCanopies = { 'live:wood': BLOCK.WOOD, 'live:stone': BLOCK.STONE };

export function inspectIcetrailShelter(world, plots) {
  const stable = originalStable(plots);
  if (!stable) return null;
  const [x, floor, z] = stable.origin;
  for (let column = 0; column < penRoof.length; column++) for (let row = 3; row < 17; row++) {
    if (penColumns(column) && penRows(row) &&
        (world.get(x + column, floor, z + row) !== BLOCK.STONE ||
         world.get(x + column, floor + penRoof[column], z + row) !== BLOCK.WOOD)) return null;
  }
  return stable;
}

export function openPlacedIcetrailShelter(world, plots, isCurrent) {
  const stable = originalStable(plots);
  if (!stable) return null;
  return (mob, query) => isCurrent() ? observeIcetrailRoof(world, stable.origin, mob, query) : null;
}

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
  const { readReviewedSettlementReceipts } = await import('./reviewed-settlement-startup.mjs');
  if (!current()) return null;
  const receipts = await readReviewedSettlementReceipts({ indexedDB, seed: world.seed, generator,
    site, verifyCurrent: current });
  if (!receipts || !current()) return null;
  const { placement } = receipts;
  const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  return plots ? openPlacedIcetrailShelter(world, plots, current) : null;
}

export function observeIcetrailRoof(world, [originX, floorY, originZ], mob, query) {
  const covered = (x, z) => {
    const column = x - originX;
    return penColumns(column) && penRows(z - originZ) && world.get(x, floorY, z) === BLOCK.STONE &&
      world.get(x, floorY + penRoof[column], z) === BLOCK.WOOD;
  };
  return shelteredAt(mob, query, floorY, footprint => footprint.every(([x, z]) => covered(x, z)))
    ? { id: stableId, label } : null;
}

function regionalShelters(world, plots, policies = originalRegionalStableShelters) {
  return policies.flatMap(policy => {
    const stable = plots.find(plot => plot.canonicalId === policy.canonicalId && plot.sourceVersion === policy.sourceVersion && plot.turns === policy.turns);
    if (!stable || !policy.columns.length) return [];
    const [originX, floorY, originZ] = stable.origin;
    const columns = new Map();
    const materials = new Map();
    for (const [pen, group] of (policy.columnsByPen ?? [policy.columns]).entries()) {
      for (const [x, z, height, asset = policy.roofAsset, yaw = policy.turns] of group) {
        if (![x, z, height, yaw].every(Number.isSafeInteger) || height < 3 || yaw < 0 || yaw > 3) return [];
        const column = [x + originX, z + originZ].join(',');
        if (columns.has(column)) return [];
        const materialKey = [asset, yaw].join(',');
        if (!materials.has(materialKey)) {
          const block = Object.hasOwn(nativeCanopies, asset) ? nativeCanopies[asset] : undefined;
          if (block === undefined && !/^pack3:\d{3}$/.test(asset)) return [];
          let pack3Id;
          if (block === undefined) {
            try { pack3Id = resolvePack3BuilderAsset(asset, yaw).blockId; }
            catch { return []; }
          }
          materials.set(materialKey, { block, pack3Id, yaw });
        }
        columns.set(column, { roofY: floorY + height, pen, ...materials.get(materialKey) });
      }
    }
    const covered = (x, z) => {
      const column = columns.get([x, z].join(','));
      if (!column || world.get(x, floorY, z) !== policy.floor) return false;
      const { roofY, block, pack3Id, yaw } = column;
      if (block !== undefined) return world.get(x, roofY, z) === block;
      const roof = world.pack3Runtime?.get([x, roofY, z]);
      return roof?.id === pack3Id && roof.yaw === yaw;
    };
    // A named internal bay loses its shelter when its rail is removed
    // or its original doorless gate is obstructed.
    const intactBay = ({gate:[u,y,v]}) => {
      const x = originX + u, z = originZ + v;
      return world.get(x,floorY,z) === policy.floor &&
        world.get(x,floorY+y,z) === BLOCK.AIR && world.get(x,floorY+y+1,z) === BLOCK.AIR &&
        [-1,0,1].every(dx => world.get(x+dx,floorY+y,z-2) === BLOCK.WOOD);
    };
    const intact = () => (!policy.bays || policy.bays.every(intactBay)) &&
      policy.columns.every(([x, z]) => covered(x + originX, z + originZ));
    const coveredFootprint = footprint => {
      const pen = columns.get(footprint[0].join(','))?.pen;
      return footprint.every(([x, z]) => columns.get([x, z].join(','))?.pen === pen && covered(x, z));
    };
    return [{ coveredFootprint, floorY, id: policy.canonicalId, label: policy.label, intact }];
  });
}

export function inspectRegionalStableShelter(world, plots) {
  return regionalShelters(world, plots).some(shelter => shelter.intact());
}

/** One signed stable without a settlement owner must retain its entire certified canopy and floor. */
export function openStandaloneStableShelter(world, plot, isCurrent, reviewedPolicy) {
  const [shelter] = regionalShelters(world, [plot], reviewedPolicy ? [reviewedPolicy] : undefined);
  if (!shelter || !isCurrent() || !shelter.intact()) return null;
  const { id, label, floorY, coveredFootprint } = shelter;
  return (mob, query) => isCurrent() && shelteredAt(mob, query, floorY, coveredFootprint) &&
    shelter.intact() && isCurrent() ? { id, label } : null;
}

export function openRegionalAnimalShelter(world, plots, isCurrent) {
  const shelters = regionalShelters(world, plots);
  return shelters.length ? (mob, query) => {
    if (!isCurrent()) return null;
    const shelter = shelters.find(({ coveredFootprint, floorY }) => shelteredAt(mob, query, floorY, coveredFootprint));
    return shelter ? { id: shelter.id, label: shelter.label } : null;
  } : null;
}

function shelteredAt(mob, query, floorY, covered) {
  if (!speciesEligibility(mob?.species.id)?.breeding) return false;
  const [x, feet, z] = mob.position;
  const { radius } = mob.species.body;
  if (Math.abs(feet - floorY - 1) > .025 || !query.grounded(mob.position, mob.species.body)) return false;
  const footprint = [];
  for (let px = Math.floor(x - radius); px <= Math.floor(x + radius); px++) {
    for (let pz = Math.floor(z - radius); pz <= Math.floor(z + radius); pz++) footprint.push([px, pz]);
  }
  return covered(footprint);
}
