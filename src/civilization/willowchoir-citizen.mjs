import { privateWillowchoirPlacement as placement } from './willowchoir-altar.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

// Native routes on opposite sides of the public choir-court and altar cells.
const home = Object.freeze([-1965.5, 10, -1159.5]);
const shifts = [
  [
    [-1964.5, 10, -1159.5], [-1963.5, 10, -1159.5], [-1962.5, 10, -1159.5],
    [-1961.5, 10, -1159.5], [-1960.5, 10, -1159.5], [-1959.5, 10, -1159.5],
    [-1958.5, 10, -1159.5], [-1958.5, 10, -1160.5], [-1957.5, 10, -1160.5],
    [-1956.5, 10, -1160.5], [-1956.5, 10, -1159.5],
  ],
  [
    [-1956.5, 10, -1158.5], [-1957.5, 10, -1158.5], [-1958.5, 10, -1158.5],
    [-1959.5, 10, -1158.5], [-1960.5, 10, -1158.5], [-1961.5, 10, -1158.5],
    [-1962.5, 10, -1158.5], [-1963.5, 10, -1158.5], [-1964.5, 10, -1158.5],
    [-1964.5, 10, -1159.5], [-1965.5, 10, -1159.5],
  ],
].map(path => Object.freeze(path.map(point => Object.freeze(point))));

export function openWillowchoirCitizen(ports) {
  const reference = villagePlacementReceiptReference(placement.scope, placement.digest, 'extension', placement.extension);
  return openWorkplaceCitizen({ ...ports, placement, reference, shifts, displayName: 'Willowchoir Attendant',
    appearance: 'aw:root-archivist', biome: 'meadow', workplace: 'willowchoir',
    assignment: { id: 'citizen:willowchoir:2026:attendant', occupation: 'temple-attendant', home,
      altar: shifts[0].at(-1), placement: placement.digest },
    intents: { travel: ['walk-to-altar', 'walk-to-choir-court'], rest: ['tend-altar', 'attend-choir-court'] },
  });
}
