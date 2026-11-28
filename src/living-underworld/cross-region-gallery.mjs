// A finite walkable connection at an original shared network boundary.
import { BLOCK } from '../voxel.mjs';
import { compileGalleryConstructionFootprint } from './combined-stair-footprints.mjs';
import { auditProtectedSubsurfaceStairs } from './protected-subsurface-stairs.mjs';
import { measureGalleryCutUnion } from './physical-gallery-construction.mjs';
import { networkAirAt, planUnderworldRegion, UNDERWORLD_LEVELS } from './worldwide-network.mjs';

const keyOf = (x, y, z) => [x, y, z].join(',');
const coordinates = key => key.split(',').map(Number);

function towardGallery(region, portal, axis, reach, direction) {
  const incoming = region.capsules.find(tube => tube.b === portal);
  if (!incoming) return null;
  const across = axis === 'x' ? 'z' : 'x';
  const distance = incoming.a[axis] - portal[axis];
  if (Math.sign(distance) !== direction || Math.abs(distance) < reach) return null;
  const fraction = reach / Math.abs(distance);
  const offset = Math.round((incoming.a[across] - portal[across]) * fraction);
  if (Math.abs(offset) > reach) return null;
  return { ...portal, [axis]: portal[axis] + direction * reach, [across]: portal[across] + offset,
    y: Math.round(portal.y + (incoming.a.y - portal.y) * fraction) };
}

export function surveyCrossRegionGallery(world, { rx, rz, axis, level, reach, originalProtected, followBearing = false }) {
  if (![rx, rz, level, reach].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) ||
      level < 0 || level >= UNDERWORLD_LEVELS.length || reach < 4 || reach > 16 ||
      typeof originalProtected !== 'function' || typeof followBearing !== 'boolean') throw new TypeError('Invalid gallery boundary survey');
  const { seed } = world, acrossX = axis === 'x';
  const region = planUnderworldRegion(seed, rx, rz);
  const neighboring = planUnderworldRegion(seed, rx + Number(acrossX), rz + Number(!acrossX));
  const portal = region.layers[level].portals[acrossX ? 'east' : 'south'];
  const other = neighboring.layers[level].portals[acrossX ? 'west' : 'north'];
  if (portal.x !== other.x || portal.y !== other.y || portal.z !== other.z) return null;
  const point = step => ({ x: portal.x + step * Number(acrossX), y: portal.y,
    z: portal.z + step * Number(!acrossX) });
  const from = followBearing ? towardGallery(region, portal, axis, reach, -1) : point(-reach);
  const to = followBearing ? towardGallery(neighboring, other, axis, reach, 1) : point(reach);
  if (!from || !to) return null;
  const proposal = { ok: true, segments: [{ a: from, b: portal }, { a: portal, b: to }] };
  const footprints = compileGalleryConstructionFootprint(proposal);
  if (!footprints.ok || [...footprints.clearance].some(key => !networkAirAt(seed, ...coordinates(key)))) return null;
  const originalAt = (...cell) => world.get(...cell);
  const source = auditProtectedSubsurfaceStairs(proposal, {
    naturalAt: originalAt, authoredAt: (...cell) => world.environmentCaves.get(...cell),
    editedAt: (...cell) => world.edits.has(keyOf(...cell)), protectedAt: originalProtected
  });
  if (!source.ok) return null;
  const cuts = new Set([...footprints.clearance].filter(key => originalAt(...coordinates(key)) !== BLOCK.AIR));
  const costs = measureGalleryCutUnion(cuts, originalAt);
  if (!costs.ok) return null;
  const route = proposal.segments.flatMap(({ a, b }, segment) => {
    const start = segment === 0 ? 0 : 1;
    return Array.from({ length: reach + 1 - start }, (_, index) => {
      const t = (index + start) / reach;
      return { x: Math.round(a.x + (b.x - a.x) * t), feet: Math.round(a.y + (b.y - a.y) * t),
        z: Math.round(a.z + (b.z - a.z) * t) };
    });
  });
  const witness = Object.create(world, {
    get: { value: (x, y, z) => cuts.has(keyOf(x, y, z)) ? BLOCK.AIR : world.get(x, y, z) },
    set: { value() { throw Error('Read-only gallery boundary witness'); } },
    save: { value() { throw Error('Gallery boundary research requires a durable profile'); } }
  });
  return { axis, level, portal, route, cuts, costs, sourceChecks: source.sourceChecks,
    support: footprints.support, clearance: footprints.clearance, witness };
}
