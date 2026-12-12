import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { collides } from '../voxel.mjs';

export function observeGroundedService({ getWorld, readPlayer, isCurrent, point, floor, source }) {
  const world = getWorld();
  if (typeof world?.get !== 'function') return null;
  const revision = createMobSourceRevision(world);
  const sourceRevision = revision();
  const [x, feet, z] = point;
  if (world.get(x, feet - 1, z) !== floor) return null;

  function read() {
    if (isCurrent() !== true) return null;
    const pose = readPlayer();
    if (getWorld() !== world || revision() !== sourceRevision ||
        pose?.onGround !== true || ![pose.x, pose.feet, pose.z].every(Number.isFinite) ||
        Math.floor(pose.x) !== x || Math.floor(pose.z) !== z || Math.abs(pose.feet - feet) > .025 ||
        world.get(x, feet - 1, z) !== floor || collides(world, pose.x, pose.feet, pose.z) ||
        !collides(world, pose.x, pose.feet - .002, pose.z)) return null;
    return { ...source, sourceRevision, point };
  }
  return Object.freeze({ point, read });
}
