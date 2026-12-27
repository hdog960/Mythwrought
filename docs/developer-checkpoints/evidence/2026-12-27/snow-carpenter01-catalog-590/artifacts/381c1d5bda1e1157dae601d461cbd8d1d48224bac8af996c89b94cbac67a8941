import { openWorkplaceCitizen } from './workplace-citizen.mjs';

export const athenaeumLibrarianId = 'citizen:twin-wing-athenaeum:-88:librarian';
// The catalogue and public reading hall use the original east doorway.
// Its open leaf requires the tenth-cell offset across the sill.
export const athenaeumLibrarianRoute = Object.freeze([
  [13.5, 2, 5.5], [13.5, 2, 6.5], [14.5, 2, 6.5], [15.5, 2, 6.6], [16.5, 2, 6.5],
  [17.5, 2, 6.5], [18.5, 2, 6.5], [19.5, 2, 6.5], [20.5, 2, 6.5],
].map(point => Object.freeze(point)));

export function openAthenaeumLibrarian(ports, { origin, placement, reference }) {
  const course = athenaeumLibrarianRoute.map(point => Object.freeze(point.map((coordinate, axis) => coordinate + origin[axis])));
  const shifts = [course.slice(1), course.slice(0, -1).reverse()];
  return openWorkplaceCitizen({ ...ports, placement, reference, shifts,
    displayName: 'Twin-Wing Librarian', appearance: 'aw:root-archivist', biome: 'meadow', workplace: 'twin-wing-athenaeum',
    registryGeneration: ports.registryGeneration ?? 'civ-host-fixture-athenaeum-librarian',
    assignment: { id: athenaeumLibrarianId, occupation: 'librarian', home: course[0], readingHall: course.at(-1),
      placement: placement.digest },
    intents: { travel: ['walk-to-reading-hall', 'walk-to-catalogue'], rest: ['tend-reading-hall', 'tend-catalogue'] },
  });
}
