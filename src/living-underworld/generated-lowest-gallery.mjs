import { BLOCK, worldKey } from '../voxel.mjs';
import { compileGalleryConstructionFootprint } from './combined-stair-footprints.mjs';
import { actualGallerySectionCosts, GALLERY_CONSTRUCTION_LIMITS as limits } from './entrance-mesh-costs.mjs';
import { connectSupportedStair } from './generated-middle-stair.mjs';
import { measureMiddleStairStaging } from './middle-stair-staging.mjs';
import { isCandidateGeologyMaterial } from './protected-entrance-envelope.mjs';
import { traverseRetainedDescent } from './retained-switchback-descent-route.mjs';
import { networkAirAt, planUnderworldRegion } from './worldwide-network.mjs';

const readLimit = Symbol('Original gallery source read budget');
const coordinates = key => key.split(',').map(Number);
const asStairPoint = ({ x, feet, z }) => ({ x, y: feet, z });
const asWalkingPoint = ({ x, y, z }) => ({ x, feet: y, z });

// Use the original paired capsules and the original controller's swept body.
function galleryStations(segments) {
  const route = [];
  for (const { a, b } of segments) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const steps = Math.max(Math.abs(dx), Math.abs(dz));
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(a.x + dx * i / steps), z = Math.round(a.z + dz * i / steps);
      const prior = route.at(-1);
      if (prior?.x === x && prior.z === z) continue;
      route.push({ x, feet: Math.round(a.y + dy * i / steps), z });
    }
  }
  return route;
}

const controllerView = (world, get) => Object.create(world, { get: { value: get } });
function walkBothWays(world, route) {
  const forward = traverseRetainedDescent(world, route);
  const reverse = traverseRetainedDescent(world, route.toReversed());
  return forward.ok && reverse.ok ? [forward.frames, reverse.frames] : null;
}

export function planGeneratedLowestGallery(world, rx, rz, stair, source, conflicts, north = false) {
  // The north gallery joins the second existing tread above the landing.
  return planGallery(world, rx, rz, stair, source, conflicts, north ? 30 : 28, north ? 1 : 0);
}

export function planGeneratedWestLowestGallery(world, rx, rz, stair, source, conflicts) {
  return planGallery(world, rx, rz, stair, source, conflicts, 26, 0);
}

function planGallery(world, rx, rz, stair, source, conflicts, pair, join) {
  const { seed } = world;
  const { capsules } = planUnderworldRegion(seed, rx, rz);
  const segments = capsules.slice(pair, pair + 2);
  const footprint = compileGalleryConstructionFootprint({ ok: true, segments });
  if (!footprint.ok) return null;
  const route = galleryStations(segments);
  const cells = new Map();
  const read = (x, y, z) => {
    const key = worldKey(x, y, z);
    if (!cells.has(key)) {
      if (cells.size === limits.originalNaturalReads) throw readLimit;
      cells.set(key, world.get(x, y, z));
    }
    return cells.get(key);
  };
  const material = key => read(...coordinates(key));
  const unprotected = point => source.authoredAt(...point) === undefined && !source.protectedAt(...point);
  const sourceSolid = key => {
    const point = coordinates(key), id = read(...point);
    return id !== BLOCK.AIR && isCandidateGeologyMaterial(id) && unprotected(point);
  };
  try {
    const touched = new Set();
    const sweep = controllerView(world, (x, y, z) => {
      const key = worldKey(x, y, z);
      if (!footprint.clearance.has(key)) return read(x, y, z);
      touched.add(key);
      return BLOCK.AIR;
    });
    const expected = walkBothWays(sweep, route);
    if (!expected || [...footprint.support].some(key => stair.cuts.has(key) || !sourceSolid(key))) return null;
    const galleryCuts = new Set();
    for (const key of touched) {
      if (stair.supports.has(key) || !unprotected(coordinates(key))) return null;
      if (material(key) === BLOCK.AIR || stair.cuts.has(key)) continue;
      if (!sourceSolid(key)) return null;
      galleryCuts.add(key);
    }
    const gallery = controllerView(world, (x, y, z) => touched.has(worldKey(x, y, z)) ? BLOCK.AIR : read(x, y, z));
    const actual = walkBothWays(gallery, route);
    if (!actual || actual.some((frames, i) => frames !== expected[i])) return null;

    const supports = new Set([...stair.supports, ...footprint.support]);
    const bridge = connectSupportedStair(asStairPoint(route[0]), asStairPoint(stair.route[join]), key => {
      if (supports.has(key)) return false;
      if (stair.cuts.has(key) || galleryCuts.has(key) || material(key) === BLOCK.AIR) return true;
      return sourceSolid(key) && networkAirAt(seed, ...coordinates(key));
    }, key => !stair.cuts.has(key) && !galleryCuts.has(key) && sourceSolid(key));
    if (!bridge) return null;
    for (const key of bridge.cuts) if (!stair.cuts.has(key) && material(key) !== BLOCK.AIR) galleryCuts.add(key);
    const cuts = new Set([...stair.cuts, ...galleryCuts]);
    if (cuts.size > limits.ownedCarves) return null;
    const costs = actualGallerySectionCosts(cuts, read);
    if (costs.some(row => row.faces > limits.perChunkFaceGrowth) || conflicts(costs)) return null;
    const budget = measureMiddleStairStaging(costs);
    if (budget.stagingFaces > limits.faceGrowth) return null;
    const galleryFaces = actualGallerySectionCosts(galleryCuts, read).reduce((sum, row) => sum + row.faces, 0);
    if (galleryFaces > limits.faceGrowth) return null;

    const connected = [...route.toReversed(), ...bridge.route.map(asWalkingPoint), ...stair.route.slice(join + 1)];
    const view = controllerView(world, (x, y, z) => cuts.has(worldKey(x, y, z)) ? BLOCK.AIR : read(x, y, z));
    if (!walkBothWays(view, connected)) return null;
    return { cuts, galleryCuts, route: connected, galleryStations: route, bridge: bridge.route.map(asWalkingPoint), pair, join,
      sourceReads: cells.size, galleryFaces, ...budget };
  } catch (error) {
    if (error === readLimit) return null;
    throw error;
  }
}
