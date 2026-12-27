import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { readVillageCohortPlacements, readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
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

export function originalCinnabarMarketCourse(plot) {
  const orient = tradePlacementTransform({ extents: { x: 38, z: 34 } }, plot);
  return course.map(([x, z]) => orient([x + .5, 2, z + .5], 0));
}

export function readCinnabarWorkday(receipt) {
  const reference = receipt?.request?.evidence;
  const source = receipt?.request?.source;
  if (typeof reference !== 'string' || !['civ:placement', 'civ:extension'].includes(source)) return null;
  const city = source === 'civ:extension';
  const placements = city ? readVillageExtensionPlacements(reference, receipt.outcome) :
    readVillageCohortPlacements(reference, receipt.outcome);
  const plot = placements?.find(building =>
    building.canonicalId === market && building.sourceVersion === sourceVersion);
  if (!plot) return null;
  const { site, seed, generator, digest } = JSON.parse(reference);
  const nativeCohort = generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR && !city;
  if ((!nativeCohort && generator !== WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR) ||
      !/^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(site) || !site.startsWith('civ:surface-v1:' + seed + ':')) return null;
  const scope = { site, seed, generator };
  if (nativeCohort) {
    const [siteSeed, rx, rz] = site.split(':').slice(2).map(Number);
    if (receipt.claim !== site || receipt.request.attemptId !== site || receipt.request.expectedRevision !== 0 ||
        receipt.revision !== 1 || seed !== siteSeed || seed !== (seed | 0) || Math.max(Math.abs(rx), Math.abs(rz)) > 1000000 ||
        site !== 'civ:surface-v1:' + [seed, rx, rz].join(':') || reference !== villagePlacementReceiptReference(scope, digest)) return null;
    const classification = settlementClassAtRegion(seed, rx, rz);
    const minimum = { town: 12, city: 20 }[classification];
    if (!minimum || placements.length < minimum) return null;
  }
  if (city) {
    const [siteSeed, rx, rz] = site.split(':').slice(2).map(Number);
    const extension = 'duneclasp-trade-district';
    if (placements.length < 8 || receipt.claim !== site + ':extension:' + extension ||
        seed !== siteSeed || seed !== (seed | 0) || Math.max(Math.abs(rx), Math.abs(rz)) > 1000000 ||
        site !== 'civ:surface-v1:' + [seed, rx, rz].join(':') || settlementClassAtRegion(seed, rx, rz) !== 'city' ||
        reference !== villagePlacementReceiptReference(scope, digest, 'extension', extension)) return null;
  }
  const location = site.slice('civ:surface-v1:'.length);
  return { placement: { scope, digest }, reference, plot, placementCount: placements.length,
    course: originalCinnabarMarketCourse(plot),
    markerId: 'cinnabar-market-' + location.replaceAll(':', '-'), citizenId: 'citizen:cinnabar:' + location + ':market-worker',
    workplace: 'cinnabar:' + location,
    registryGeneration: nativeCohort ? 'civ-cinnabar-worker:' + location :
      city ? 'civ-cinnabar-city-worker:' + location : 'civ-host-fixture-cinnabar-worker' };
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

export function readCinnabarCityArcade(workday) {
  const { site, seed } = workday.placement.scope;
  const [, regionX, regionZ] = site.split(':').slice(2).map(Number);
  if (workday.placementCount < 20 || settlementClassAtRegion(seed, regionX, regionZ) !== 'city') return null;
  return { id: 'cinnabar-arrival-' + [seed, regionX, regionZ].join('-'), label: 'Cinnabar Arrival Arcade',
    point: workday.course[0].map(Math.floor), floor: BLOCK.WOOD };
}

export function openCinnabarWorker(ports, workday) {
  const { placement, reference, course, citizenId, workplace, registryGeneration } = workday;
  const shifts = [course.slice(1), course.slice(0, -1).reverse()];
  return openWorkplaceCitizen({ ...ports, placement, reference, shifts,
    displayName: 'Cinnabar Market Worker', appearance: 'aw:seed-trader', biome: 'desert', workplace,
    registryGeneration,
    assignment: { id: citizenId, occupation: 'market-worker', home: course[0], court: course.at(-1),
      placement: placement.digest },
    intents: { travel: ['walk-to-market-court', 'return-to-arrival-arcade'], rest: ['staff-market-court', 'rest-in-arrival-arcade'] },
  });
}
