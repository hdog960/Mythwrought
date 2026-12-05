import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

export const cityStreetReceipt = ({ scope, digest }) => villagePlacementReceiptReference(scope, digest, 'road');
const pavedRun = Array.from({ length: 14 }, (_, index) => Object.freeze([-1956.5 - index, 8.93, -1093.5]));
const shifts = [pavedRun.slice(1), pavedRun.toReversed().slice(1)];

export function openCityStreetGuard(ports, placement) {
  return openWorkplaceCitizen({ ...ports, placement, reference: cityStreetReceipt(placement), shifts,
    displayName: 'City Street Guard', appearance: 'aw:leaf-weaver', biome: 'meadow', workplace: 'city-street-guard',
    registryGeneration: 'civ-host-fixture-city-street-guard', stepHeight: .6, watchHostiles: true,
    assignment: { id: 'citizen:city-street:2026:guard', occupation: 'street-guard', home: pavedRun[0],
      westStation: pavedRun.at(-1), placement: placement.digest },
    intents: { travel: ['patrol-west', 'patrol-east'], rest: ['watch-west', 'watch-east'] },
  });
}
