import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { review as extendedSnow } from '../../assets/civilization/seed27070-snow/review.mjs';
import { review as rootMazeSnow } from '../../assets/civilization/seed27193-v52-snow/review.mjs';
import { review as gleamstepSnow } from '../../assets/civilization/seed27193-v55-snow/review.mjs';
import { review as proceduralSnow } from '../../assets/civilization/seed27193-v55-snow/procedural-review.mjs';
import { review as alternateSnow } from '../../assets/civilization/seed38612-v55-snow/review.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements, readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { readReviewedSettlementReceipts } from './reviewed-settlement-startup.mjs';
import { settlementClassAtRegion } from './site-discovery.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const placement = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:180:-3:0', seed: 180, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR }),
  digest: '6ff450dd830043414fba2f851cad0e8b202ed1d52a2819d069f946d0eed357ef',
});
export const frostmugInnkeeperReference = villagePlacementReceiptReference(placement.scope, placement.digest, 'extension', 'frostmug-hearth');
const generatedSnowRegions = [extendedSnow, rootMazeSnow, gleamstepSnow, proceduralSnow, alternateSnow];
const generatedFrostmugReferences = new Set(generatedSnowRegions.map(({ scope, placementSha256 }) =>
  villagePlacementReceiptReference(scope, placementSha256)));
const tavern = Object.freeze({
  canonicalId: 'r1:tavern:snow:small:001',
  sourceVersion: 'b8c5ce3276c99413493356438de6e5253a12f94e4fec4a924802919c099f4224',
  origin: Object.freeze([-1830, 8, 425]),
  turns: 0,
});
const landmark = Object.freeze({
  id: 'frostmug-hearth', label: 'Frostmug Hearth', point: Object.freeze([-1825, 9, 427]), floor: BLOCK.WOOD,
});

// The serving station and back table share the original taproom floor.
const route = [
  [8.5, 1, 5.5], [7.5, 1, 5.5], [6.5, 1, 5.5], [5.5, 1, 5.5],
  [4.5, 1, 5.5], [3.5, 1, 5.5], [3.5, 1, 4.5], [3.5, 1, 3.5],
];
const workdayCourse = origin => Object.freeze(route.map(point =>
  Object.freeze(point.map((coordinate, axis) => coordinate + origin[axis]))));
export const frostmugWorkdayCourse = workdayCourse(tavern.origin);

export function readFrostmugVisit(receipt) {
  if (receipt?.claim !== placement.scope.site + ':extension:frostmug-hearth' ||
      receipt.request?.source !== 'civ:extension' || receipt.request.evidence !== frostmugInnkeeperReference) return null;
  const buildings = readVillageExtensionPlacements(frostmugInnkeeperReference, receipt.outcome);
  return buildings?.some(building => building.canonicalId === tavern.canonicalId &&
    building.sourceVersion === tavern.sourceVersion && building.turns === tavern.turns &&
    building.origin.every((coordinate, axis) => coordinate === tavern.origin[axis])) ? landmark : null;
}

export function readFrostmugWorkday(receipt) {
  const reference = receipt?.request?.evidence;
  if (readFrostmugVisit(receipt)) {
    return { placement, reference, landmark, course: frostmugWorkdayCourse,
      citizenId: 'citizen:frostmug:180:innkeeper', workplace: 'frostmug', registryGeneration: 'civ-host-fixture-frostmug-innkeeper' };
  }
  if (receipt?.request?.source !== 'civ:placement' || typeof reference !== 'string') return null;
  const buildings = readVillageCohortPlacements(reference, receipt.outcome);
  if (!buildings || buildings.length < 6) return null;
  const plot = buildings.find(building => building.canonicalId === tavern.canonicalId &&
    building.sourceVersion === tavern.sourceVersion && building.turns === tavern.turns);
  if (!plot) return null;
  const { site, seed, generator, digest } = JSON.parse(reference);
  if ((generator !== WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR &&
      !generatedFrostmugReferences.has(reference)) || receipt.claim !== site ||
      !/^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(site)) return null;
  const [siteSeed, rx, rz] = site.split(':').slice(2).map(Number);
  if (seed !== siteSeed || seed !== (seed | 0) || Math.max(Math.abs(rx), Math.abs(rz)) > 1000000 ||
      site !== 'civ:surface-v1:' + [seed, rx, rz].join(':') || settlementClassAtRegion(seed, rx, rz) !== 'village') return null;

  const scope = { site, seed, generator };
  if (reference !== villagePlacementReceiptReference(scope, digest)) return null;
  const district = [rx, rz].join(':');
  return {
    placement: { scope, digest }, reference, course: workdayCourse(plot.origin),
    landmark: { ...landmark, id: 'frostmug-hearth-' + [seed, rx, rz].join('-'),
      point: [5, 1, 2].map((coordinate, axis) => coordinate + plot.origin[axis]) },
    citizenId: 'citizen:frostmug:' + [seed, rx, rz].join(':') + ':innkeeper',
    workplace: 'frostmug:' + district, registryGeneration: 'civ-frostmug-innkeeper:' + district,
  };
}

export function openFrostmugInnkeeper(ports) {
  const workday = readFrostmugWorkday(ports.placementReceipt);
  if (!workday) return null;
  const { placement, reference, course, citizenId, workplace, registryGeneration } = workday;
  const shifts = [course.slice(1), course.slice(0, -1).reverse()];
  return openWorkplaceCitizen({ ...ports, placement, reference, shifts,
    displayName: 'Frostmug Innkeeper', appearance: 'aw:seed-trader', biome: 'snow', workplace, registryGeneration,
    assignment: { id: citizenId, occupation: 'innkeeper', home: course[0], counter: course.at(-1), placement: placement.digest },
    intents: { travel: ['walk-to-counter', 'walk-to-back-table'], rest: ['serve-at-counter', 'rest-at-back-table'] },
  });
}

export async function openCombinedFrostmugInnkeeper({ indexedDB, storage, getWorld, readPlayer, isCurrent }) {
  const world = getWorld();
  const generator = world?.base?.generationProfile?.generator;
  const region = [placement, ...generatedSnowRegions].find(({ scope }) =>
    world?.seed === scope.seed && generator === scope.generator);
  if (!region || !isCurrent()) return null;
  const current = () => getWorld() === world && isCurrent();
  const receipts = await readReviewedSettlementReceipts({ indexedDB, seed: world.seed,
    generator, site: region.scope.site, verifyCurrent: current });
  if (!receipts) return null;
  const { scope, placement: placementReceipt } = receipts;
  const workday = readFrostmugWorkday(placementReceipt);
  if (!workday) return null;

  const citizen = await openFrostmugInnkeeper({ indexedDB: mountainV8DatabaseFactory(indexedDB), storage,
    scope: { worldId: 'world:' + scope.seed, profileId: scope.generator }, placementReceipt, isCurrent: current });
  if (!citizen || !current()) return null;
  const { id, label, point, floor } = workday.landmark;
  function observe() {
    const pose = readPlayer();
    if (pose?.onGround !== true || Math.floor(pose.x) !== point[0] || Math.floor(pose.z) !== point[2]) return null;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point, floor, source: { id, label } })?.read() ?? null;
  }
  return { citizens: [citizen], observe };
}
