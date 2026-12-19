import { createOriginalOasisFishing } from '../liquids/water/content/original-oasis-fishing.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { collides, raycast } from '../voxel.mjs';

export function readOasisShoreTarget(world, pose) {
  if (pose?.onGround !== true || ![pose.x, pose.feet, pose.z, pose.yaw, pose.pitch].every(Number.isFinite) ||
      collides(world, pose.x, pose.feet, pose.z) || !collides(world, pose.x, pose.feet - .002, pose.z)) return null;
  const eye = [pose.x, pose.feet + 1.55, pose.z];
  const level = Math.cos(pose.pitch);
  const direction = [Math.sin(pose.yaw) * level, Math.sin(pose.pitch), Math.cos(pose.yaw) * level];
  return raycast(world, eye, direction, 6, { includeNaturalPack2Water: true });
}

/** Read a natural fishing source from a supported, previously verified shore position. */
export function openOasisShoreAccess({ getWorld, readPlayer, readAuthority, shore }) {
  if (![getWorld, readPlayer, readAuthority].every(port => typeof port === 'function') ||
      !Array.isArray(shore) || shore.length !== 3 || !shore.every(Number.isSafeInteger)) return null;
  const world = getWorld();
  if (typeof world?.get !== 'function') return null;
  const [x, feet, z] = shore;
  const revision = createMobSourceRevision(world), openedAt = revision();
  return createOriginalOasisFishing({ world, readAuthority(cell) {
    if (getWorld() !== world || revision() !== openedAt) return null;
    const pose = readPlayer();
    if (!pose || Math.floor(pose.x) !== x || Math.floor(pose.z) !== z || Math.abs(pose.feet - feet) > .025) return null;
    const result = readOasisShoreTarget(world, pose);
    if (!result?.hit.every((coordinate, index) => coordinate === cell[index])) return null;
    const authority = readAuthority(cell, result.distance);
    return getWorld() === world && revision() === openedAt ? authority : null;
  } });
}
