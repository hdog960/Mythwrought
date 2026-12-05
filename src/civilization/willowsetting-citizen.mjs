import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

// The original secured work hall connects to the exhibition crossing through
// one side of the double doorway. Both directions use the same native floor.
const walk = [
  [3397, 511], [3398, 511], [3398, 512], [3398, 513], [3398, 514],
  [3398, 515], [3398, 516], [3398, 517], [3398, 518], [3398, 519],
  [3397, 519], [3397, 520], [3397, 521], [3397, 522], [3397, 523],
].map(([x, z]) => Object.freeze([x + .5, 12, z + .5]));
const shifts = Object.freeze([Object.freeze(walk.slice(1)), Object.freeze(walk.toReversed().slice(1))]);

export function openWillowsettingCitizen(ports, placement) {
  const reference = villagePlacementReceiptReference(placement.scope, placement.digest, 'extension', placement.extension);
  return openWorkplaceCitizen({ ...ports, placement, reference, shifts, displayName: 'Willowsetting Jeweler',
    appearance: 'aw:leaf-weaver', biome: 'meadow', workplace: 'willowsetting',
    registryGeneration: 'civ-host-fixture-willowsetting-citizen',
    assignment: { id: 'citizen:willowsetting:180:jeweler', occupation: 'jeweler', home: walk[0],
      exhibition: walk.at(-1), placement: placement.digest },
    intents: { travel: ['walk-to-exhibition', 'walk-to-work-hall'], rest: ['tend-exhibition', 'prepare-orders'] },
  });
}
