import { readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

export const hillwoodReceipt = ({ scope, digest }) => villagePlacementReceiptReference(scope, digest, 'extension', 'city-hillwood');
const hillwoodSource = 'b5f1de6a37c7d4a93d089dfaf92b7a87c58c000bfea5c1ca429e9798f0a9f894';
// Local lower leaves and yaws from the authenticated Hillwood door successor.
const doorLeaves = [[10, 1, 1, 0], [8, 1, 5, 1], [13, 1, 6, 1], [10, 1, 11, 0]];

export function openHillwoodDoors(receipt, placement, isCurrent) {
  const homes = readVillageExtensionPlacements(hillwoodReceipt(placement), receipt.outcome);
  const hillwood = homes?.find(home => home.canonicalId === 'r1:house:temperate:medium:003' &&
    home.sourceVersion === hillwoodSource && home.turns === 0 &&
    home.origin[0] === -1986 && home.origin[1] === 8 && home.origin[2] === -1084);
  if (!hillwood) return null;
  const [x, y, z] = hillwood.origin;
  const index = new Map();
  for (const [dx, dy, dz, rotation] of doorLeaves) {
    const lower = Object.freeze([x + dx, y + dy, z + dz]);
    const upper = Object.freeze([x + dx, y + dy + 1, z + dz]);
    index.set(lower.join(','), { mate: upper, rotation });
    index.set(upper.join(','), { mate: lower, rotation });
  }
  return (cell, state, readState) => {
    const pair = index.get(cell.join(','));
    if (!pair || state.id !== 67 || state.rotation !== pair.rotation || !isCurrent()) return null;
    const mate = readState(...pair.mate);
    return mate?.id === state.id && mate.rotation === state.rotation && mate.variant === state.variant ?
      pair.mate : null;
  };
}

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

export async function openHillwoodScholar(ports, placement) {
  const study = shifts[0].at(-1);
  const scholar = await openWorkplaceCitizen({ ...ports, placement, reference: hillwoodReceipt(placement), shifts,
    displayName: 'Hillwood Scholar', appearance: 'aw:canopy-healer', biome: 'meadow', workplace: 'hillwood',
    registryGeneration: 'civ-host-fixture-hillwood-scholar',
    assignment: { id: 'citizen:hillwood:2026:scholar', occupation: 'resident-scholar', home,
      study, placement: placement.digest },
    intents: { travel: ['walk-to-study', 'walk-to-sleeping-wing'], rest: ['study', 'rest-at-home'] },
  });
  return scholar && Object.freeze({ ...scholar, study });
}
