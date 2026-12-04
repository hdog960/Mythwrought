import { WORLD_ASCENSION_LOWEST_STAIR_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';

export const privateWillowchoirPlacement = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:2026:-3:-2', seed: 2026, generator: WORLD_ASCENSION_LOWEST_STAIR_GENERATOR }),
  extension: 'city-service',
  digest: 'ff6dcc3d32005e47905e3dee38d4e4f3957b4e98ab1a810994c97caa29e0096d',
  canonicalId: 'r2:temple:temperate:medium:03',
  sourceVersion: '16259cb8eaec4bde7cd79514cdc84834598558cb212c953bc23463051d9aad72',
  point: Object.freeze([-1957, 10, -1162]),
});

export const privateWillowchoirCourt = Object.freeze({
  id: 'civ:willowchoir-choir-court',
  point: Object.freeze([-1966, 10, -1162]),
});

export function openPrivateWillowchoirAltar(ports) {
  return openWillowchoirVisit(ports, privateWillowchoirPlacement.point);
}

export function openPrivateWillowchoirCourt(ports) {
  return openWillowchoirVisit(ports, privateWillowchoirCourt.point, privateWillowchoirCourt.id);
}

function openWillowchoirVisit({ getWorld, readPlayer, verifyLease }, point, landmark) {
  const { scope, canonicalId, sourceVersion, digest } = privateWillowchoirPlacement;
  const pose = readPlayer();
  if (pose?.onGround !== true || Math.floor(pose.x) !== point[0] || Math.floor(pose.z) !== point[2] ||
      Math.abs(pose.feet - point[1]) > .025) return null;
  const world = getWorld();
  if (world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator ||
      verifyLease() !== true) return null;
  return observeGroundedService({ getWorld, readPlayer, isCurrent: verifyLease, point, floor: BLOCK.WOOD,
    source: { canonicalId, sourceVersion, placementDigest: digest, ...(landmark ? { landmark } : {}) } });
}
