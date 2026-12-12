import { review } from '../../assets/civilization/seed27193-v55-temperate-town/review.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const { scope, placementSha256 } = review;
const reference = villagePlacementReceiptReference(scope, placementSha256);
const library = 'r4:library:temperate:medium:01';
const sourceVersion = 'f6265cbc23984cb8f5503cbee7d18076e06ef390ca2b9bf4631b31fe4d97c25c';
const origin = [-911, 9, -2476];
const librarianId = 'citizen:temperate-town-library:27193:-2:-4:librarian';
const course = [
  [-897.5, 11, -2470.5], [-897.5, 11, -2469.5], [-896.5, 11, -2469.5], [-895.5, 11, -2469.4],
  [-894.5, 11, -2469.5], [-893.5, 11, -2469.5], [-892.5, 11, -2469.5], [-891.5, 11, -2469.5],
  [-890.5, 11, -2469.5],
];

export async function openReviewedTemperateTownLibrary({ indexedDB, storage, getWorld, readPlayer, readCitizen, isCurrent },
  { placement }) {
  const world = getWorld();
  if (world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator || !isCurrent()) return null;
  const plot = readVillageCohortPlacements(reference, placement?.outcome)?.find(row => row.canonicalId === library);
  if (plot?.sourceVersion !== sourceVersion || plot.turns !== 0 ||
      !plot.origin.every((coordinate, axis) => coordinate === origin[axis])) return null;
  const current = () => getWorld() === world && isCurrent() &&
    world.manual14Layer?.get([-908, 12, -2475])?.numericId === 159 &&
    world.manual14Layer?.get([-897, 11, -2474])?.numericId === 172;
  const readingRoom = course.at(-1);
  const citizen = await openWorkplaceCitizen({ indexedDB, storage,
    scope: { worldId: 'world:' + scope.seed, profileId: scope.generator },
    placement: { scope, digest: placementSha256 }, placementReceipt: placement, reference, isCurrent: current,
    registryGeneration: librarianId, workplace: librarianId, displayName: 'Twin-Wing Athenaeum Librarian',
    appearance: 'aw:root-archivist', biome: 'plains',
    assignment: { id: librarianId, occupation: 'librarian', home: course[0], readingRoom, placement: placementSha256 },
    shifts: [course.slice(1), course.slice(0, -1).reverse()],
    intents: { travel: ['walk-to-reading-room', 'walk-to-catalogue'], rest: ['tend-reading-room', 'tend-catalogue'] },
  });
  if (!citizen || !current()) return null;
  return { citizen, observe() {
    const librarian = readCitizen(librarianId);
    const actor = librarian?.actor;
    if (librarian?.registrationRevision !== citizen.registrationRevision ||
        librarian.intent !== 'tend-reading-room' || actor?.grounded !== true ||
        !['active', 'idle'].includes(actor.state) ||
        Math.hypot(...actor.position.map((coordinate, axis) => coordinate - readingRoom[axis])) > .18) return null;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current,
      point: readingRoom.map(Math.floor), floor: BLOCK.WOOD,
      source: { id: 'temperate-town-athenaeum', label: 'Twin-Wing Athenaeum' } })?.read() ?? null;
  } };
}
