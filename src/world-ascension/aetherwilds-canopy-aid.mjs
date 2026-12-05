import { DIMENSION } from '../aetherwilds/provider.mjs';
import { createPlayerTreatment } from '../age-of-integration/player-health-lifecycle.mjs';

export function createAetherwildsCanopyHealer(ports) {
  return createPlayerTreatment({ ...ports, source: 'aetherwilds:canopy-aid', isPresent: ({ crossing }) =>
    crossing?.player.dimension === DIMENSION && !crossing.pending });
}
