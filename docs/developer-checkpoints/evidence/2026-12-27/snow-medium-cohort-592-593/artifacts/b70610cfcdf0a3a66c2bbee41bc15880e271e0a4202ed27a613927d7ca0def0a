import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { collides } from '../voxel.mjs';

export function matchesServiceFloor(world, [x, feet, z], floor) {
  // An authored room may join two floor materials; every point still stands on one of them.
  if (Array.isArray(floor)) return floor.some(material => matchesServiceFloor(world, [x, feet, z], material));
  const at = [Math.floor(x), Math.ceil(feet) - 1, Math.floor(z)];
  if (typeof floor === 'number') return world.get(...at) === floor;
  if(floor?.asset==='pack5:081'&&floor.variant==='moonwoven-glaze-sandstone-backed')
    return world.pack5Layer?.structuralFloorBackingAt(at)===true;
  const support = world.manual14Layer?.get(at);
  return floor?.asset !== undefined && support?.asset === floor.asset && support.variant === floor.variant;
}

export function observeGroundedService({ getWorld, readPlayer, isCurrent, point, floor, source }) {
  const world = getWorld();
  if (typeof world?.get !== 'function') return null;
  const revision = createMobSourceRevision(world);
  const sourceRevision = revision();
  const [x, feet, z] = point;
  if (!matchesServiceFloor(world, point, floor)) return null;

  function read() {
    if (isCurrent() !== true) return null;
    const pose = readPlayer();
    if (getWorld() !== world || revision() !== sourceRevision ||
        pose?.onGround !== true || ![pose.x, pose.feet, pose.z].every(Number.isFinite) ||
        Math.floor(pose.x) !== x || Math.floor(pose.z) !== z || Math.abs(pose.feet - feet) > .025 ||
        !matchesServiceFloor(world, point, floor) || collides(world, pose.x, pose.feet, pose.z) ||
        !collides(world, pose.x, pose.feet - .002, pose.z)) return null;
    return { ...source, sourceRevision, point };
  }
  return Object.freeze({ point, read });
}
