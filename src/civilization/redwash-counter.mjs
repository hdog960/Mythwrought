import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';

const redwashId = 'r2:butcher:desert:small:01';
const redwashVersion = 'dcd051ff6f13170ca43d229caecd41381a3ee0523fc66f7c98000eedd94f885b';

// The closed fixture can reopen after the large placement witness is finalized.
// Its exact strict service receipt identifies this reviewed Builder source.
export const privateRedwashPlacement = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:180:-4:-3', seed: 180, generator: 'mythwrought-world-ascension-v2' }),
  service: redwashId,
  digest: 'f015a2b8d698270d94a8634c938d4f8652146adb721954c16157cb7347b2f706',
  point: Object.freeze([-2613, 13, -1901]),
});

const oasisRedwashPlacement = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:42:2:-1', seed: 42, generator: 'mythwrought-world-ascension-v2' }),
  service: redwashId,
  digest: '33d516dc2c4253c32a0db0b2cff10eb9129bc0772424df71b944fe3d42af4fc2',
  point: Object.freeze([2047, 15, -387]),
});
const placements = [privateRedwashPlacement, oasisRedwashPlacement];

export function privateRedwashPlacementFor(seed, generator) {
  return placements.find(({ scope }) => scope.seed === seed && scope.generator === generator);
}

export function openPrivateRedwashCounter({ getWorld, readPlayer, verifyLease }) {
  const world = getWorld();
  const placement = privateRedwashPlacementFor(world?.seed, world?.base?.generationProfile?.generator);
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
  const world = getWorld();
  if (typeof world?.get !== 'function') return null;
  const revision = createMobSourceRevision(world);
  const sourceRevision = revision();
  const [x, feet, z] = point;
  if (world.get(x, feet - 1, z) !== BLOCK.WOOD) return null;

  function read() {
    if (isCurrent() !== true) return null;
    const pose = readPlayer();
    if (getWorld() !== world || revision() !== sourceRevision ||
        pose?.onGround !== true || ![pose.x, pose.feet, pose.z].every(Number.isFinite) ||
        Math.floor(pose.x) !== x || Math.floor(pose.z) !== z || Math.abs(pose.feet - feet) > .025 ||
        world.get(x, feet - 1, z) !== BLOCK.WOOD || collides(world, pose.x, pose.feet, pose.z) ||
        !collides(world, pose.x, pose.feet - .002, pose.z)) return null;
    return { canonicalId: redwashId, sourceVersion: redwashVersion, sourceRevision, point };
  }
  return Object.freeze({ point, read });
}
