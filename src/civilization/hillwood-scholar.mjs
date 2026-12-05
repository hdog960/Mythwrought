import { privateWillowchoirPlacement } from './willowchoir-altar.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const placement = Object.freeze({ scope: privateWillowchoirPlacement.scope,
  digest: 'deccda23af1dcfb31c87411885cfec3fa8099122d45ec54337a82229c324a9e6' });
export const hillwoodReceipt = villagePlacementReceiptReference(placement.scope, placement.digest, 'extension', 'city-hillwood');
const home = Object.freeze([-1978.5, 9, -1078.37]);
// The sleeping and study doors are open along their original leaf edges.
// Approach them from the clear side of each leaf and turn inside the spine.
const shifts = [
  [
    [-1977.5, 9, -1078.37], [-1976.5, 9, -1078.37], [-1975.37, 9, -1078.37],
    [-1975.37, 9, -1077.5], [-1975.37, 9, -1076.5], [-1975.37, 9, -1075.5],
    [-1975.37, 9, -1074.5], [-1975.37, 9, -1073.5], [-1975.37, 9, -1072.5],
    [-1975.37, 9, -1071.5], [-1974.5, 9, -1070.5],
  ],
  [
    [-1975.37, 9, -1071.5], [-1975.37, 9, -1072.5], [-1975.37, 9, -1073.5],
    [-1975.37, 9, -1074.5], [-1975.37, 9, -1075.5], [-1975.37, 9, -1076.5],
    [-1975.37, 9, -1077.5], [-1975.37, 9, -1078.37], [-1976.5, 9, -1078.37],
    [-1977.5, 9, -1078.37], [-1978.5, 9, -1078.37],
  ],
].map(path => Object.freeze(path.map(point => Object.freeze(point))));

export async function openHillwoodScholar(ports) {
  const study = shifts[0].at(-1);
  const scholar = await openWorkplaceCitizen({ ...ports, placement, reference: hillwoodReceipt, shifts,
    displayName: 'Hillwood Scholar', appearance: 'aw:canopy-healer', biome: 'meadow', workplace: 'hillwood',
    registryGeneration: 'civ-host-fixture-hillwood-scholar',
    assignment: { id: 'citizen:hillwood:2026:scholar', occupation: 'resident-scholar', home,
      study, placement: placement.digest },
    intents: { travel: ['walk-to-study', 'walk-to-sleeping-wing'], rest: ['study', 'rest-at-home'] },
  });
  return scholar && Object.freeze({ ...scholar, study });
}
