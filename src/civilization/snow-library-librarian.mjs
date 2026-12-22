import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { readVillageExtensionPlacements, villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const origin = [5296, 9, 4332];
const canonicalId = 'r4:library:snow:medium:01';
const sourceVersion = '2c80c30e7d6e27954e9006f9e27cdf6309f7443339302a063f5cdc23758ea611';
const scope = Object.freeze({ site: 'civ:surface-v1:19777:7:5', seed: 19777,
  generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR });
const digest = '65393ad9df944f7c1a4cb915d4f92c3c7b890708109547cd38d417d02573d6fc';
const placement = Object.freeze({ scope, digest });
const reference = villagePlacementReceiptReference(scope, digest, 'extension', 'snow-signed-library');
const { source, claim } = villagePlacementReceiptRoute(reference);
const citizenId = 'citizen:snow-library:19777:librarian';

/** The exact original and its librarian's recorded day, in the building's own coordinates. */
export const snowLibrary = Object.freeze({
  canonicalId, sourceVersion, biome: 'snow', label: 'Snow Library', displayName: 'Snow Librarian',
  // Both original doorways need the open leaf's crossing offset.
  course: Object.freeze([
    [6.5, 2, 15.5], [6.5, 2, 14.5], [6.5, 2, 13.5], [6.5, 2, 12.5], [7.5, 2, 12.5],
    [7.6, 2, 11.5], [7.5, 2, 10.5], [7.5, 2, 9.5], [7.5, 2, 8.5], [7.5, 2, 7.5],
    [8.5, 2, 7.5], [9.5, 2, 7.5], [10.5, 2, 7.6], [11.5, 2, 7.5], [11.5, 2, 6.5],
    [12.5, 2, 6.5], [13.5, 2, 6.5], [14.5, 2, 6.5], [15.5, 2, 6.5], [16.5, 2, 6.5],
  ].map(point => Object.freeze(point))),
  intents: Object.freeze({ travel: ['walk-to-reading-hall', 'walk-to-catalogue'], rest: ['tend-reading-hall', 'tend-catalogue'] }),
});
const course = Object.freeze(snowLibrary.course.map(point =>
  Object.freeze(point.map((coordinate, axis) => coordinate + origin[axis]))));
const landmark = Object.freeze({ id: 'snow-library', label: 'Snow Library', point: Object.freeze([5306, 11, 4334]) });

export function readSnowLibraryWorkday(receipt) {
  if (receipt?.claim !== claim || receipt.request?.source !== source || receipt.request.evidence !== reference) return null;
  const plots = readVillageExtensionPlacements(reference, receipt.outcome), library = plots?.at(-1);
  if (plots?.length !== 5 || library.canonicalId !== canonicalId || library.sourceVersion !== sourceVersion || library.turns !== 0 ||
      !library.origin.every((coordinate, axis) => coordinate === origin[axis])) return null;
  return Object.freeze({ canonicalId, citizenId, course, landmark, placement, reference });
}

export function openSnowLibraryLibrarian(ports, { course, placement, reference, citizenId }) {
  return openWorkplaceCitizen({ ...ports, placement, reference,
    shifts: [course.slice(1), course.slice(0, -1).reverse()],
    displayName: snowLibrary.displayName, appearance: 'aw:root-archivist', biome: snowLibrary.biome, workplace: 'snow-library',
    registryGeneration: 'civ-host-fixture-snow-librarian',
    assignment: { id: citizenId, occupation: 'librarian', home: course[0], readingHall: course.at(-1), placement: placement.digest },
    intents: snowLibrary.intents,
  });
}
