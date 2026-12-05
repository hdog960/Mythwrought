import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { settlementClassAtRegion } from './site-discovery.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const market = 'r2:market-square:desert:medium:04';
const sourceVersion = '24773dc5d7bb6dffa2fcc0d5332cf88555d07a05dd18af671bf8fbd7874abe38';
const label = 'Cinnabar Split Yard Exchange';
// The original arrival arcade leads to the low red court along the open aisle.
const course = [
  [28, 8], [28, 9], [28, 10], [28, 11], [28, 12], [28, 13], [28, 14], [27, 14], [27, 15], [27, 16], [27, 17],
  [27, 18], [26, 18], [25, 18], [24, 18], [23, 18], [22, 18], [21, 18], [20, 18], [19, 18], [18, 18],
];

export function readCinnabarWorkday(receipt) {
  const reference = receipt?.request?.evidence;
  if (receipt?.request?.source !== 'civ:placement' || typeof reference !== 'string') return null;
  const placements = readVillageCohortPlacements(reference, receipt.outcome);
  const plot = placements?.find(building =>
    building.canonicalId === market && building.sourceVersion === sourceVersion);
  if (!plot) return null;
  const { site, seed, generator, digest } = JSON.parse(reference);
  if (generator !== WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR ||
      !/^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(site) || !site.startsWith('civ:surface-v1:' + seed + ':')) return null;
  const location = site.slice('civ:surface-v1:'.length);
  const orient = tradePlacementTransform({ extents: { x: 38, z: 34 } }, plot);
  return { placement: { scope: { site, seed, generator }, digest }, reference, plot, placementCount: placements.length,
    course: course.map(([x, z]) => orient([x + .5, 2, z + .5], 0)),
    markerId: 'cinnabar-market-' + location.replaceAll(':', '-'), citizenId: 'citizen:cinnabar:' + location + ':market-worker',
    workplace: 'cinnabar:' + location };
}

export function readCinnabarMarket(workday) {
  return { id: workday.markerId, label, point: workday.course.at(-1).map(Math.floor), floor: BLOCK.WOOD };
}

export function readCinnabarTown(workday) {
  const { site, seed } = workday.placement.scope;
  const [, regionX, regionZ] = site.split(':').slice(2).map(Number);
  if (workday.placementCount < 12 || settlementClassAtRegion(seed, regionX, regionZ) !== 'town') return null;
  return { id: 'settlement-' + [seed, regionX, regionZ].join('-'), label: 'Cinnabar Town',
    point: workday.course[0].map(Math.floor), floor: BLOCK.WOOD };
}

export function openCinnabarWorker(ports, workday) {
  const { placement, reference, course, citizenId, workplace } = workday;
  const shifts = [course.slice(1), course.slice(0, -1).reverse()];
  return openWorkplaceCitizen({ ...ports, placement, reference, shifts,
    displayName: 'Cinnabar Market Worker', appearance: 'aw:seed-trader', biome: 'desert', workplace,
    registryGeneration: 'civ-host-fixture-cinnabar-worker',
    assignment: { id: citizenId, occupation: 'market-worker', home: course[0], court: course.at(-1),
      placement: placement.digest },
    intents: { travel: ['walk-to-market-court', 'return-to-arrival-arcade'], rest: ['staff-market-court', 'rest-in-arrival-arcade'] },
  });
}
