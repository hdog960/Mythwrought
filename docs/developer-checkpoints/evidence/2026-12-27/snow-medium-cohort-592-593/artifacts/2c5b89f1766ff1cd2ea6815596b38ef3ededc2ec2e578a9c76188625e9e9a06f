import { BLOCK } from '../voxel.mjs';
import { compileGalleryConstructionFootprint } from './combined-stair-footprints.mjs';
import { DRIFTING_STAIR_QUARTER_TURNS, DRIFTING_STAIR_SPECS, driftingStairBody, turnDriftingStairSpec } from './drifting-stair-shape.mjs';
import { GALLERY_CONSTRUCTION_LIMITS, actualGallerySectionCosts } from './entrance-mesh-costs.mjs';
import { connectSupportedStair } from './generated-middle-stair.mjs';
import { measureMiddleStairStaging } from './middle-stair-staging.mjs';
import { isCandidateGeologyMaterial } from './protected-entrance-envelope.mjs';
import { traverseRetainedDescent } from './retained-switchback-descent-route.mjs';
import { networkAirAt, planUnderworldRegion } from './worldwide-network.mjs';

const coordinates = key => key.split(',').map(Number);
// Prioritize the lowest-cost body in both signed native surveys. The search
// does not encode a seed or an absolute site.
const shapeOrder = [8, 7, 4, 11, 0, 1, 2, 3, 5, 6, 9, 10];
const deepShapes = shapeOrder.map(shape => ({ shape, spec: DRIFTING_STAIR_SPECS[shape] }));
const rotatedDeepShapes = DRIFTING_STAIR_QUARTER_TURNS.flatMap(turn => deepShapes.map(({ shape, spec }) => ({
  shape: shape + turn * DRIFTING_STAIR_SPECS.length, spec: turnDriftingStairSpec(spec, turn),
})));
// The lowest corridor has different lateral drift. These offsets passed the
// full native route and staging checks on the two signed receiving worlds.
const lowestShapes = [[2, -2, -2], [0, 0, 1]].map(([shape, dx, dz]) => {
  const original = DRIFTING_STAIR_SPECS[shape];
  return { shape, spec: [...original.slice(0, 5), original[5] + dx, original[6] + dz, ...original.slice(7)] };
});
const { ownedCarves, faceGrowth, perChunkFaceGrowth } = GALLERY_CONSTRUCTION_LIMITS;
const walkingPoint = ({ x, y, z }) => ({ x, feet: y, z });

export function planGeneratedDeepStair(world, rx, rz, middle, source, conflicts, { allowRotations = false } = {}) {
  const { layers: [, above, below] } = planUnderworldRegion(world.seed, rx, rz);
  const shapes = allowRotations ? [...deepShapes, ...rotatedDeepShapes] : deepShapes;
  return planLowerStair(world, middle, above, below, shapes, source, conflicts);
}

export function planGeneratedLowestStair(world, rx, rz, deep, source, conflicts,
  { alternateShapes = false, allowRotations = false } = {}) {
  const { layers: [, , above, below] } = planUnderworldRegion(world.seed, rx, rz);
  const shapes = [...lowestShapes, ...(alternateShapes ? deepShapes : []), ...(allowRotations ? rotatedDeepShapes : [])];
  return planLowerStair(world, deep, above, below, shapes, source, conflicts);
}

function planLowerStair(world, retained, above, below, shapes, source, conflicts) {
  const { seed } = world;
  const existing = (x, y, z) => retained.cuts.has(`${x},${y},${z}`) ? BLOCK.AIR : world.get(x, y, z);
  const clearNatural = (key, point, id) => !retained.supports.has(key) && isCandidateGeologyMaterial(id) &&
    networkAirAt(seed, ...point) && !source.protectedAt(...point) && source.authoredAt(...point) === undefined;
  const { room } = below;

  for (const { shape, spec } of shapes) {
    const body = driftingStairBody(below.hub, above.hub, spec);
    const landing = body[0];
    if (((landing.x - room.x) / room.rx) ** 2 + ((landing.y - room.y) / room.ry) ** 2 +
        ((landing.z - room.z) / room.rz) ** 2 > 1) continue;
    const footprint = compileGalleryConstructionFootprint({ ok: true,
      segments: body.slice(1).map((point, index) => ({ a: body[index], b: point })) });
    if (!footprint.ok) continue;
    const bodyCuts = new Set();
    const clear = [...footprint.clearance].every(key => {
      const point = coordinates(key), id = existing(...point);
      if (id === BLOCK.AIR) return true;
      if (!clearNatural(key, point, id)) return false;
      bodyCuts.add(key);
      return true;
    });
    if (!clear || ![...footprint.support].every(key => isCandidateGeologyMaterial(existing(...coordinates(key))))) continue;
    if (bodyCuts.size + retained.cuts.size > ownedCarves) continue;

    const keep = new Set([...footprint.support, ...retained.supports]);
    // The first eight retained stations lie in the inspected hub approach.
    for (const [joinIndex, { x, feet: y, z }] of retained.route.slice(0, 8).entries()) {
      const bridge = connectSupportedStair(body.at(-1), { x, y, z }, key => {
        if (keep.has(key)) return false;
        const point = coordinates(key), id = existing(...point);
        return bodyCuts.has(key) || id === BLOCK.AIR || clearNatural(key, point, id);
      }, key => !bodyCuts.has(key) && isCandidateGeologyMaterial(existing(...coordinates(key))));
      if (!bridge) continue;

      const cuts = new Set(bodyCuts);
      for (const key of bridge.cuts) if (existing(...coordinates(key)) !== BLOCK.AIR) cuts.add(key);
      const combined = new Set([...retained.cuts, ...cuts]);
      if (combined.size > ownedCarves) continue;
      const rows = actualGallerySectionCosts(combined, source.naturalAt);
      if (rows.some(row => row.faces > perChunkFaceGrowth) || conflicts(rows)) continue;
      const budget = measureMiddleStairStaging(rows);
      if (budget.stagingFaces > faceGrowth) continue;

      const route = [...body.map(walkingPoint), ...bridge.route.map(walkingPoint), ...retained.route.slice(joinIndex + 1)];
      const overlay = Object.create(world, {
        get: { value: (x, y, z) => combined.has(`${x},${y},${z}`) ? BLOCK.AIR : world.get(x, y, z) },
      });
      const up = traverseRetainedDescent(overlay, route), down = traverseRetainedDescent(overlay, route.toReversed());
      if (!up.ok || !down.ok) continue;
      if (!traverseRetainedDescent(overlay, retained.route).ok || !traverseRetainedDescent(overlay, retained.route.toReversed()).ok) continue;
      return { shape, joinIndex, route, cuts: combined, supports: new Set([...keep, ...bridge.supports]), ...budget };
    }
  }
  return null;
}
