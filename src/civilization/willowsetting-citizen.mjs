import { privateCivilizationActor as actorId } from '../age-of-integration/private-inventory-ports.mjs';
import { WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR } from '../environment-ground.mjs';
import { readVillageExtensionPlacements, readVillageServicePlacement, villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const extension = 'town-commerce-hall';
const canonicalId = 'r2:jeweler:temperate:large:04';
const sourceVersion = '094fbb7d616b5d7451a1ada86973a271a245551142e60d910e87848c374ed5ed';
const blueprint = { extents: { x: 42, z: 38 } };
const originalScope = { site: 'civ:surface-v1:180:4:0', seed: 180, generator: WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR };
const originalPose = { canonicalId, sourceVersion, origin: [3379, 10, 505], turns: 2 };
export const originalWillowsettingReference = villagePlacementReceiptReference(originalScope,
  '150ed32320601de830cec739bed1d3c417d7bf2cfa7da40cf8fe24d15f53d506', 'extension', extension);

// The original work hall and public exhibition connect through one side of
// the double doorway. These are local floor cells in the pinned source.
const workFloor = [
  [23, 31], [22, 31], [22, 30], [22, 29], [22, 28],
  [22, 27], [22, 26], [22, 25], [22, 24], [22, 23],
  [23, 23], [23, 22], [23, 21], [23, 20], [23, 19],
];

export function readWillowsettingPlacement(receipt, { worldId, profileId }) {
  try {
    const { actorId: actor, source, evidence, attemptId } = receipt.request;
    const { site, seed, generator, digest, kind, extension: detail, service } = JSON.parse(evidence);
    const route = villagePlacementReceiptRoute(evidence);
    const hallExtension = kind === 'extension' && detail === extension;
    const hallService = kind === 'service' && service === canonicalId;
    if (actor !== actorId || source !== route.source || (!hallExtension && !hallService) ||
        worldId !== 'world:' + seed || profileId !== generator || receipt.claim !== route.claim || attemptId !== route.claim) return null;
    const pose = hallService ? readVillageServicePlacement(evidence, receipt.outcome) :
      evidence === originalWillowsettingReference && receipt.outcome === evidence ? originalPose :
        readVillageExtensionPlacements(evidence, receipt.outcome)?.find(entry => entry.canonicalId === canonicalId);
    if (pose?.sourceVersion !== sourceVersion || pose.turns !== 2) return null;
    const orient = tradePlacementTransform(blueprint, pose);
    const walk = workFloor.map(([x, z]) => {
      const [wx, wy, wz] = orient([x, 2, z]);
      return Object.freeze([wx + .5, wy, wz + .5]);
    });
    return Object.freeze({ scope: Object.freeze({ site, seed, generator }), digest, reference: evidence,
      id: 'willowsetting-jeweler', label: 'Willowsetting Cross Hall Jeweler', point: Object.freeze(orient([20, 2, 9])),
      walk: Object.freeze(walk) });
  } catch { return null; }
}

export function openWillowsettingCitizen(ports, placement) {
  const { walk, reference } = placement;
  const shifts = Object.freeze([Object.freeze(walk.slice(1)), Object.freeze(walk.toReversed().slice(1))]);
  return openWorkplaceCitizen({ ...ports, placement, reference, shifts, displayName: 'Willowsetting Jeweler',
    appearance: 'aw:leaf-weaver', biome: 'meadow', workplace: 'willowsetting',
    registryGeneration: 'civ-host-fixture-willowsetting-citizen',
    assignment: { id: 'citizen:willowsetting:' + placement.scope.seed + ':jeweler', occupation: 'jeweler', home: walk[0],
      exhibition: walk.at(-1), placement: placement.digest },
    intents: { travel: ['walk-to-exhibition', 'walk-to-work-hall'], rest: ['tend-exhibition', 'prepare-orders'] },
  });
}
