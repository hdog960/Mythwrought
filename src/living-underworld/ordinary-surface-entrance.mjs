import { LEGACY_WORLD_MIN_Y, WORLD_MAX_Y, WORLD_MIN_Y } from '../depth.mjs';
import { BLOCK } from '../voxel.mjs';
import { compileGalleryConstructionFootprint } from './combined-stair-footprints.mjs';
import { actualGallerySectionCosts } from './gallery-streaming-working-set.mjs';
import { auditProposedSurfaceConnection } from './physical-connectivity-audit.mjs';
import { GALLERY_CONSTRUCTION_LIMITS as limits } from './physical-gallery-construction.mjs';
import { auditProtectedEntranceEnvelope, isCandidateGeologyMaterial } from './protected-entrance-envelope.mjs';
import { auditProtectedSubsurfaceStairs } from './protected-subsurface-stairs.mjs';
import { traverseRetainedDescent } from './retained-switchback-descent-route.mjs';
import { planUnderworldSurfaceEntrance } from './surface-entrance-proposal.mjs';
import { UNDERWORLD_REGION_SIDE } from './worldwide-network.mjs';

const variantCount = 64;
const coordinates = key => key.split(',').map(Number);

export function surveyUnderworldEntrance(seed, rx, rz, { source, sourceId, biomeAt, requiredBiome = null,
  controller, getPack2State, cursor = null, limit = 4 }) {
  if (typeof sourceId !== 'string' || !sourceId || !Number.isInteger(limit) || limit < 1 || limit > 8 ||
      !Number.isSafeInteger(rx) || !Number.isSafeInteger(rz) || Math.max(Math.abs(rx), Math.abs(rz)) > 39000 ||
      seed !== (seed | 0) || typeof source?.naturalAt !== 'function') {
    throw TypeError('Expected a bounded Underworld entrance source survey');
  }
  const identity = JSON.stringify(['underworld-entrance-v1', sourceId, seed, rx, rz, requiredBiome]);
  const start = cursor?.next ?? 0;
  if (cursor && (cursor.identity !== identity || !Number.isInteger(start) || start < 1 || start >= variantCount)) {
    throw TypeError('Stale Underworld entrance cursor');
  }
  const { naturalAt } = source;
  const heights = new Map();
  function surfaceHeightAt(x, z) {
    const key = `${x},${z}`;
    if (heights.has(key)) return heights.get(key);
    for (let y = WORLD_MAX_Y; y >= LEGACY_WORLD_MIN_Y; y--) {
      const id = naturalAt(x, y, z);
      if (id !== BLOCK.AIR && isCandidateGeologyMaterial(id)) {
        heights.set(key, y);
        return y;
      }
    }
    heights.set(key, LEGACY_WORLD_MIN_Y - 1);
    return LEGACY_WORLD_MIN_Y - 1;
  }
  const end = Math.min(start + limit, variantCount);
  for (let probe = start; probe < end; probe++) {
    const proposal = planUnderworldSurfaceEntrance(seed, rx, rz, { surfaceHeightAt, biomeAt, requiredBiome,
      searchStart: probe & 3, radialVariant: (probe >>> 2) & 3, lateralVariant: probe >>> 4,
      protectedAt(x, y, z) { return !isCandidateGeologyMaterial(naturalAt(x, y, z)); } });
    if (!proposal.ok) continue;
    const plan = qualifyEntrance(proposal, source, controller, getPack2State);
    if (plan) return { state: 'admitted', identity, probes: probe - start + 1, cursor: null, plan };
  }
  const pending = end < variantCount;
  return { state: pending ? 'pending' : 'empty', identity, probes: end - start,
    cursor: pending ? { identity, next: end } : null };
}

function qualifyEntrance(proposal, source, controller, getPack2State) {
  const { rx, rz } = proposal, { naturalAt } = source;
  const inside = ([x, , z]) => Math.floor(x / UNDERWORLD_REGION_SIDE) === rx && Math.floor(z / UNDERWORLD_REGION_SIDE) === rz;
  const support = auditProtectedSubsurfaceStairs(proposal, { ...source,
    minY: WORLD_MIN_Y, maxY: WORLD_MAX_Y, stopOnFirstUnsafe: true });
  if (!support.ok) return null;
  const footprint = compileGalleryConstructionFootprint(proposal);
  if (!footprint.ok || !auditProtectedEntranceEnvelope(proposal, source).ok) return null;
  if (!auditProposedSurfaceConnection(proposal.seed, proposal).pass) return null;

  const cuts = new Set(), openings = new Set();
  for (const key of footprint.clearance) {
    const point = coordinates(key), [x, y, z] = point;
    if (!inside(point)) return null;
    if (naturalAt(x, y, z) !== BLOCK.AIR) cuts.add(key);
    if (y === LEGACY_WORLD_MIN_Y) openings.add(`${x},${z}`);
  }
  if (!openings.size || !cuts.size || cuts.size > limits.ownedCarves ||
      ![...footprint.support].every(key => inside(coordinates(key)))) return null;
  const costs = actualGallerySectionCosts(cuts, naturalAt);
  if (costs.some(row => row.faces > limits.perChunkFaceGrowth) ||
      costs.reduce((sum, row) => sum + row.faces, 0) > limits.faceGrowth) return null;

  const route = entranceRoute(proposal);
  const view = { get: (x, y, z) => cuts.has(`${x},${y},${z}`) ? BLOCK.AIR : naturalAt(x, y, z),
    hasNaturalNonCubeShapes: true, getPack2State };
  const forward = traverseRetainedDescent(view, route, controller);
  if (!forward.ok) return null;
  const reverse = traverseRetainedDescent(view, route.toReversed(), controller);
  if (!reverse.ok) return null;
  return { proposal, route, cuts, openings, costs, support: footprint.support, forward, reverse };
}

export function entranceRoute(proposal) {
  const route = [];
  for (const { a, b } of proposal.segments) {
    const distance = Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
    for (let index = 0; index <= distance; index++) {
      const t = index / distance;
      const x = Math.round(a.x + (b.x - a.x) * t), z = Math.round(a.z + (b.z - a.z) * t);
      if (route.at(-1)?.x === x && route.at(-1)?.z === z) continue;
      route.push({ x, z, feet: Math.round(a.y + (b.y - a.y) * t) });
    }
  }
  return route;
}
