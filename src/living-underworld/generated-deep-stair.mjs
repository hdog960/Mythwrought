import { BLOCK } from '../voxel.mjs';
import { compileGalleryConstructionFootprint } from './combined-stair-footprints.mjs';
import { DRIFTING_STAIR_SPECS, driftingStairBody } from './drifting-stair-shape.mjs';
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
const { ownedCarves, faceGrowth, perChunkFaceGrowth } = GALLERY_CONSTRUCTION_LIMITS;
const walkingPoint = ({ x, y, z }) => ({ x, feet: y, z });

export function planGeneratedDeepStair(world, rx, rz, middle, source, conflicts) {
  const { seed } = world;
  const { layers: [, middleLayer, deep] } = planUnderworldRegion(seed, rx, rz);
  const existing = (x, y, z) => middle.cuts.has(`${x},${y},${z}`) ? BLOCK.AIR : world.get(x, y, z);
  const clearNatural = (key, point, id) => !middle.supports.has(key) && isCandidateGeologyMaterial(id) &&
    networkAirAt(seed, ...point) && !source.protectedAt(...point) && source.authoredAt(...point) === undefined;
  const { room } = deep;

  for (const shape of shapeOrder) {
    const body = driftingStairBody(deep.hub, middleLayer.hub, DRIFTING_STAIR_SPECS[shape]);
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
    if (bodyCuts.size + middle.cuts.size > ownedCarves) continue;

    const keep = new Set([...footprint.support, ...middle.supports]);
    // The first eight middle stations are in the inspected hub approach.
    for (const [joinIndex, { x, feet: y, z }] of middle.route.slice(0, 8).entries()) {
      const bridge = connectSupportedStair(body.at(-1), { x, y, z }, key => {
        if (keep.has(key)) return false;
        const point = coordinates(key), id = existing(...point);
        return bodyCuts.has(key) || id === BLOCK.AIR || clearNatural(key, point, id);
      }, key => !bodyCuts.has(key) && isCandidateGeologyMaterial(existing(...coordinates(key))));
      if (!bridge) continue;

      const cuts = new Set(bodyCuts);
      for (const key of bridge.cuts) if (existing(...coordinates(key)) !== BLOCK.AIR) cuts.add(key);
      const combined = new Set([...middle.cuts, ...cuts]);
      if (combined.size > ownedCarves) continue;
      const rows = actualGallerySectionCosts(combined, source.naturalAt);
      if (rows.some(row => row.faces > perChunkFaceGrowth) || conflicts(rows)) continue;
      const budget = measureMiddleStairStaging(rows);
      if (budget.stagingFaces > faceGrowth) continue;

      const route = [...body.map(walkingPoint), ...bridge.route.map(walkingPoint), ...middle.route.slice(joinIndex + 1)];
      const overlay = Object.create(world, {
        get: { value: (x, y, z) => combined.has(`${x},${y},${z}`) ? BLOCK.AIR : world.get(x, y, z) },
      });
      const up = traverseRetainedDescent(overlay, route), down = traverseRetainedDescent(overlay, route.toReversed());
      if (!up.ok || !down.ok) continue;
      if (!traverseRetainedDescent(overlay, middle.route).ok || !traverseRetainedDescent(overlay, middle.route.toReversed()).ok) continue;
      return { shape, joinIndex, route, cuts: combined, ...budget };
    }
  }
  return null;
}
