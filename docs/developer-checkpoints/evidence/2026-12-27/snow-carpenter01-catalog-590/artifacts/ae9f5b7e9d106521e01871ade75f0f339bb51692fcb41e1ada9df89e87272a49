import { BLOCK, worldKey } from '../voxel.mjs';
import { actualGallerySectionCosts, GALLERY_CONSTRUCTION_LIMITS } from './entrance-mesh-costs.mjs';
import { isCandidateGeologyMaterial } from './protected-entrance-envelope.mjs';
import { traverseRetainedDescent } from './retained-switchback-descent-route.mjs';
import { networkAirAt } from './worldwide-network.mjs';

// The original supported chamber footprint meets the entrance at the
// verified hub's standing height. Entrance stair footings stay solid.
export function admitEntranceChamber(seed, entrance, source, getPack2State) {
  const { naturalAt, authoredAt, protectedAt } = source;
  const { proposal: { start: hub }, route, cuts, support } = entrance;
  const unsafe = (x, y, z, id) =>
    authoredAt(x, y, z) !== undefined || protectedAt(x, y, z) || !isCandidateGeologyMaterial(id);
  const union = new Set(cuts), feet = hub.y;
  for (let dz = -12; dz <= 12; dz++) for (let dx = -14; dx <= 14; dx++) {
    const normalizedDistance = (dx / 14) ** 2 + (dz / 12) ** 2;
    if (normalizedDistance > 1) continue;
    const x = hub.x + dx, z = hub.z + dz, floor = feet - 1;
    const floorBlock = naturalAt(x, floor, z);
    if (floorBlock === BLOCK.AIR || cuts.has(worldKey(x, floor, z)) || unsafe(x, floor, z, floorBlock))
      return null;
    const headroom = 3 + Math.floor((1 - normalizedDistance) * 5);
    for (let y = feet; y < feet + headroom; y++) {
      const key = worldKey(x, y, z);
      if (support.has(key)) continue;
      const id = naturalAt(x, y, z);
      if (!networkAirAt(seed, x, y, z) || unsafe(x, y, z, id)) return null;
      if (id !== BLOCK.AIR) union.add(key);
    }
  }
  const limits = GALLERY_CONSTRUCTION_LIMITS;
  if (union.size === cuts.size || union.size > limits.ownedCarves) return null;
  const costs = actualGallerySectionCosts(union, naturalAt);
  if (costs.some(row => row.faces > limits.perChunkFaceGrowth) ||
      costs.reduce((sum, row) => sum + row.faces, 0) > limits.faceGrowth) return null;

  const view = {
    get: (x, y, z) => union.has(worldKey(x, y, z)) ? BLOCK.AIR : naturalAt(x, y, z),
    hasNaturalNonCubeShapes: true,
    getPack2State
  };
  const roundTrip = path => traverseRetainedDescent(view, path).ok &&
    traverseRetainedDescent(view, path.toReversed()).ok;
  const axial = (dx, dz) => roundTrip(Array.from({ length: 9 }, (_, offset) =>
    ({ x: hub.x + offset * dx, feet, z: hub.z + offset * dz })));
  if (!(axial(1, 0) || axial(-1, 0)) || !(axial(0, 1) || axial(0, -1)) || !roundTrip(route))
    return null;
  return union;
}
