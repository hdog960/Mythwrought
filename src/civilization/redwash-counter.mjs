import { WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR, WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements, readVillageServicePlacement, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';

const redwashId = 'r2:butcher:desert:small:01';
const redwashVersion = 'dcd051ff6f13170ca43d229caecd41381a3ee0523fc66f7c98000eedd94f885b';
const redwashExtents = Object.freeze({ x: 31, z: 28 });
const redwashCounterCell = Object.freeze([10, 2, 7]);

export function redwashCounterAt(pose) {
  if (pose?.canonicalId !== redwashId || pose.sourceVersion !== redwashVersion || pose.turns !== 1) return null;
  return tradePlacementTransform({ extents: redwashExtents }, pose)(redwashCounterCell);
}

// The closed fixture can reopen after the large placement witness is finalized.
// Its exact strict service receipt identifies this reviewed Builder source.
export const privateRedwashPlacement = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:180:-4:-3', seed: 180, generator: 'mythwrought-world-ascension-v2' }),
  service: redwashId,
  sourceVersion: redwashVersion,
  digest: 'f015a2b8d698270d94a8634c938d4f8652146adb721954c16157cb7347b2f706',
  point: Object.freeze([-2613, 13, -1901]),
});

const oasisRedwashPlacement = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:42:2:-1', seed: 42, generator: 'mythwrought-world-ascension-v2' }),
  service: redwashId,
  sourceVersion: redwashVersion,
  digest: '33d516dc2c4253c32a0db0b2cff10eb9129bc0772424df71b944fe3d42af4fc2',
  point: Object.freeze([2047, 15, -387]),
});
const alphaOasisRedwashPlacement = Object.freeze({
  ...oasisRedwashPlacement,
  scope: Object.freeze({ ...oasisRedwashPlacement.scope, generator: WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR }),
  digest: '115d38bbe74337b3399164d5cc378e9dcfc85a70d5b972d59fe723c0a6b735c5',
});
const connectedGalleriesOasisRedwashPlacement = Object.freeze({
  ...oasisRedwashPlacement,
  scope: Object.freeze({ ...oasisRedwashPlacement.scope, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR }),
  digest: 'c7bca434cde47b98d907603f0ed68cc5fe4a91586024875c29966658eadeefa1',
});
const desertTownRedwashPlacement = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:19:3:4', seed: 19, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR }),
  service: redwashId,
  sourceVersion: redwashVersion,
  digest: '6794c1b6f6325a2e0b428580372fb7c57677f15569edae696e2e3df9ee37e5d3',
  point: Object.freeze([2735, 15, 3566]),
});
const generatedTownRedwashPlacement = Object.freeze({
  ...desertTownRedwashPlacement,
  digest: '63c32ccf95eb4b7b75f49f7a0a74df60c94c41d8d791bdec285ed38dece02b8a',
  point: Object.freeze([2736, 15, 3566]),
});
const placements = [privateRedwashPlacement, oasisRedwashPlacement, alphaOasisRedwashPlacement,
  connectedGalleriesOasisRedwashPlacement, desertTownRedwashPlacement, generatedTownRedwashPlacement];

export function privateRedwashPlacementsFor(seed, generator) {
  return placements.filter(({ scope }) => scope.seed === seed && scope.generator === generator);
}

export function privateRedwashPlacementFor(seed, generator) {
  return privateRedwashPlacementsFor(seed, generator)[0];
}

export function readRedwashPlacement(receipt, { worldId, profileId }) {
  try {
    const { actorId, source, evidence, attemptId } = receipt.request;
    const { site, seed, generator, digest, kind, service } = JSON.parse(evidence);
    const route = villagePlacementReceiptRoute(evidence);
    const primary = source === 'civ:placement' && kind === undefined;
    const servicePlacement = source === 'civ:service' && kind === 'service' && service === redwashId;
    if (actorId !== 'civ-builder' || (!primary && !servicePlacement) ||
        worldId !== 'world:' + seed || profileId !== generator || route.claim !== receipt.claim ||
        route.source !== source || attemptId !== receipt.claim) return null;
    if (servicePlacement && receipt.outcome === evidence) return privateRedwashPlacementsFor(seed, generator)
      .find(placement => placement.scope.site === site && placement.digest === digest) ?? null;
    const pose = primary ? readVillageCohortPlacements(evidence, receipt.outcome)?.find(plot => plot.canonicalId === redwashId) :
      readVillageServicePlacement(evidence, receipt.outcome);
    // The existing merchant shift was qualified in this orientation.
    const point = redwashCounterAt(pose);
    if (!point) return null;
    return Object.freeze({ scope: Object.freeze({ site, seed, generator }), service: redwashId, sourceVersion: pose.sourceVersion,
      digest, point: Object.freeze(point) });
  } catch { return null; }
}

export function openPrivateRedwashCounter({ getWorld, readPlayer, verifyLease, placementReceipt }) {
  const world = getWorld();
  const placement = readRedwashPlacement(placementReceipt, { worldId: 'world:' + world?.seed,
    profileId: world?.base?.generationProfile?.generator });
  if (!placement || verifyLease() !== true) return null;
  return observeCounter(getWorld, readPlayer, verifyLease, placement.point);
}

// This is a read-side adapter. The canonical host supplies the current source
// receipt and observed player pose before asking a merchant to authorize trade.
export function openRedwashCounter({ getWorld, readPlayer, isCurrentPlacement, blueprint, plan }) {
  if (![getWorld, readPlayer, isCurrentPlacement].every(port => typeof port === 'function') ||
      blueprint?.id !== redwashId || plan?.canonicalId !== redwashId || plan.sourceVersion !== redwashVersion ||
      !Array.isArray(plan.origin) || plan.origin.length !== 3 || !plan.origin.every(Number.isSafeInteger) ||
      ![0, 1, 2, 3].includes(plan.turns)) return null;
  const placement = Object.freeze({ canonicalId: redwashId, sourceVersion: redwashVersion,
    origin: Object.freeze([...plan.origin]), turns: plan.turns });
  if (isCurrentPlacement(placement) !== true) return null;
  const target = blueprint.routeTargets?.find(row => row.name === 'North public counter');
  if (!target) return null;
  const localFloor = blueprint.voxels.find(row => row.kind === 'floor' &&
    row.x === target.x && row.y === target.y - 1 && row.z === target.z);
  const nativeFloor = blueprint.nativeMaterialOverrides?.find(({ at: [x, y, z] }) =>
    x === target.x && y === target.y - 1 && z === target.z);
  if (localFloor?.material !== 'pack2:013' || nativeFloor?.asset !== 'live:wood') return null;
  const orient = tradePlacementTransform(blueprint, placement);
  const point = Object.freeze(orient([target.x, target.y, target.z]));
  return observeCounter(getWorld, readPlayer, () => isCurrentPlacement(placement), point);
}

function observeCounter(getWorld, readPlayer, isCurrent, point) {
  return observeGroundedService({ getWorld, readPlayer, isCurrent, point, floor: BLOCK.WOOD,
    source: { canonicalId: redwashId, sourceVersion: redwashVersion } });
}
