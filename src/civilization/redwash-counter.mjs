import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';

const redwashId = 'r2:butcher:desert:small:01';
const redwashVersion = 'dcd051ff6f13170ca43d229caecd41381a3ee0523fc66f7c98000eedd94f885b';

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
  const world = getWorld();
  if (typeof world?.get !== 'function') return null;
  const revision = createMobSourceRevision(world);
  const sourceRevision = revision();
  const orient = tradePlacementTransform(blueprint, placement);
  const [x, feet, z] = orient([target.x, target.y, target.z]);
  if (world.get(x, feet - 1, z) !== BLOCK.WOOD) return null;
  const point = Object.freeze([x, feet, z]);

  function read() {
    if (isCurrentPlacement(placement) !== true) return null;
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
