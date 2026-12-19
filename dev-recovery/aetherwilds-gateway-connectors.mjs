import assert from 'node:assert/strict';
import { GALLERY_CONSTRUCTION_LIMITS } from '../src/living-underworld/entrance-mesh-costs.mjs';
import { isCandidateGeologyMaterial } from '../src/living-underworld/protected-entrance-envelope.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { networkAirAt } from '../src/living-underworld/worldwide-network.mjs';
import { BLOCK, collides, worldKey } from '../src/voxel.mjs';
import { physicalRegionAt } from '../src/world-height.mjs';

const horizontal = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const stairOffsets = [...horizontal, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const stairSourceNeighbors = [...stairOffsets, [0, 0]];
const adjacent = [...horizontal.map(([dx, dz]) => [dx, 0, dz]), [0, 1, 0], [0, -1, 0]];
const localKey = ({ x, feet, z }) => worldKey(x, feet, z);

function findStandingPath(view, start, goal, neighbors) {
  const startKey = localKey(start), goalKey = localKey(goal);
  const cells = new Map([[startKey, { point: start, previous: null }]]);
  const queue = [startKey];
  assert.equal(collides(view, start.x + .5, start.feet, start.z + .5), false);
  assert.equal(collides(view, start.x + .5, start.feet - .002, start.z + .5), true);
  for (let index = 0; index < queue.length && !cells.has(goalKey); index++) {
    const previous = queue[index];
    const { point } = cells.get(previous);
    for (const next of neighbors(point)) {
      const { x, feet, z } = next, key = localKey(next);
      if (cells.has(key) || collides(view, x + .5, feet, z + .5) ||
          !collides(view, x + .5, feet - .002, z + .5)) continue;
      cells.set(key, { point: next, previous });
      queue.push(key);
    }
  }
  const route = [];
  for (let key = cells.has(goalKey) ? goalKey : null; key !== null; key = cells.get(key).previous) {
    route.push(cells.get(key).point);
  }
  return { route: route.reverse(), walkablePositions: cells.size };
}

function connectionPath(view, site, start, goal) {
  return findStandingPath(view, start, goal, function* (point) {
    for (const [dx, dz] of horizontal) {
      const x = point.x + dx, z = point.z + dz;
      const ox = Math.abs(x - site.x), oz = Math.abs(z - site.z);
      if (ox > 15 || oz > 12 || (ox <= 6 && oz <= 7)) continue;
      for (const feet of [site.y, site.y + 1]) yield { x, feet, z };
    }
  }).route;
}

function surfacePath(view, world, start, anchor, bounds = [56, 163, 106, 178, -34, 9]) {
  const [minX, maxX, minZ, maxZ, minFeet, maxFeet] = bounds;
  return findStandingPath(view, start, anchor, function* (point) {
    for (const [dx, dz] of stairOffsets) {
      const x = point.x + dx, z = point.z + dz;
      if (x < minX || x > maxX || z < minZ || z > maxZ) continue;
      for (const dy of [0, -1, 1]) {
        const feet = point.feet + dy;
        if (feet < minFeet || feet > maxFeet || !stairSourceNeighbors.some(([a, b]) =>
          world.base.naturalUnderworldCutAt(x + a, feet, z + b) ||
          world.base.naturalUnderworldCutAt(x + a, feet + 1, z + b))) continue;
        yield { x, feet, z };
      }
    }
  });
}

function traverseBoth(world, route) {
  assert.ok(route.length > 0, 'No connected route');
  const outbound = traverseRetainedDescent(world, route);
  const inbound = traverseRetainedDescent(world, route.toReversed());
  assert.equal(outbound.ok, true, JSON.stringify(outbound));
  assert.equal(inbound.ok, true, JSON.stringify(inbound));
  return { outbound, inbound };
}

function addedFaces(world, added) {
  const deltas = new Map();
  function record(cell, delta) {
    const { key } = physicalRegionAt(...cell);
    deltas.set(key, (deltas.get(key) ?? 0) + delta);
  }
  for (const [x, y, z] of added.values()) for (const [dx, dy, dz] of adjacent) {
    const neighbor = [x + dx, y + dy, z + dz];
    if (added.has(worldKey(...neighbor))) continue;
    if (world.get(...neighbor) === BLOCK.AIR) record([x, y, z], 1);
    else record(neighbor, -1);
  }
  return [...deltas].sort(([a], [b]) => a.localeCompare(b))
    .map(([owner, delta]) => ({ owner, delta, growth: Math.max(0, delta) }));
}

// Replay the exact symbolic collision geometry. The terrain and item owners
// retain all material registration, writes and relic eligibility.
export function auditGatewayConnectors(world, site, blueprint, materialCatalog, anchor, surfaceStart = null, surfaceBounds) {
  const materials = new Map();
  const positions = new Set(), added = new Map();
  const asWorld = ({ x, y, z }) => [site.x + x, site.y + y, site.z + z];
  for (const placement of blueprint.cells) {
    const symbol = 'aw:' + placement.material;
    if (!materials.has(symbol)) {
      const descriptors = materialCatalog.filter(material => material.id === symbol);
      assert.equal(descriptors.length, 1);
      assert.equal(descriptors[0].solid, true);
      assert.deepEqual(descriptors[0].boxes, [[0, 0, 0, 1, 1, 1]]);
      materials.set(symbol, descriptors[0]);
    }
    const cell = asWorld(placement), key = worldKey(...cell), id = world.get(...cell);
    assert.equal(positions.has(key), false);
    if (id === BLOCK.AIR) added.set(key, cell);
    else {
      assert.equal(id, BLOCK.STONE);
      assert.ok(networkAirAt(world.seed, ...cell));
      assert.equal(world.base.environmentCaves.get(...cell), undefined);
      assert.equal(world.edits.has(key), false);
    }
    positions.add(key);
  }
  const treads = new Set();
  for (const entry of blueprint.entrances) {
    const [x, feet, z] = asWorld(entry);
    const cell = [x, feet - 1, z], key = worldKey(...cell);
    assert.equal(world.get(x, feet, z), BLOCK.AIR);
    assert.equal(world.get(x, feet + 1, z), BLOCK.AIR);
    assert.equal(positions.has(key), false);
    assert.equal(world.edits.has(key), false);
    const existing = world.get(...cell);
    if (existing !== BLOCK.AIR && isCandidateGeologyMaterial(existing)) continue;
    const support = world.get(x, feet - 2, z);
    assert.equal(existing, BLOCK.AIR);
    assert.ok(networkAirAt(world.seed, ...cell));
    assert.ok(support !== BLOCK.AIR && isCandidateGeologyMaterial(support));
    assert.equal(world.base.environmentCaves.get(...cell), undefined);
    treads.add(key);
    added.set(key, cell);
  }
  const view = {
    get(x, y, z) {
      const key = worldKey(x, y, z);
      if (positions.has(key)) return BLOCK.AIR;
      return treads.has(key) ? BLOCK.STONE : world.get(x, y, z);
    },
    getPack2State: world.getPack2State.bind(world),
    rotationAt: world.rotationAt.bind(world),
    stagedNonblockCollision([left, bottom, front, right, top, back]) {
      const epsilon = 1e-5;
      for (let x = Math.floor(left + epsilon); x <= Math.floor(right - epsilon); x++) {
        for (let y = Math.floor(bottom + epsilon); y <= Math.floor(top - epsilon); y++) {
          for (let z = Math.floor(front + epsilon); z <= Math.floor(back - epsilon); z++) {
            if (positions.has(worldKey(x, y, z))) return true;
          }
        }
      }
      return false;
    },
  };
  const routes = blueprint.entrances.map(entry => {
    const [x, feet, z] = asWorld(entry);
    const goal = { x, feet, z };
    const route = connectionPath(view, site, anchor, goal);
    assert.ok(route.length > 0, 'No route around the symbolic footprint');
    for (let offset = 1; offset <= 4; offset++) route.push({ x, feet, z: z - Math.sign(entry.z) * offset });
    return { route, ...traverseBoth(view, route) };
  });
  const ownerFaces = addedFaces(world, added);
  const positiveFaceGrowth = ownerFaces.reduce((sum, row) => sum + row.growth, 0);
  assert.ok(positiveFaceGrowth <= GALLERY_CONSTRUCTION_LIMITS.faceGrowth);
  assert.ok(ownerFaces.every(row => row.growth <= GALLERY_CONSTRUCTION_LIMITS.perChunkFaceGrowth));
  const witness = {
    anchor, treadCells: [...treads].map(key => key.split(',').map(Number)),
    materials: [...materials.values()].sort((a, b) => a.id.localeCompare(b.id)),
    newOccupiedCells: added.size, ownerFaces, positiveFaceGrowth, routes,
  };
  if (surfaceStart) {
    const prior = surfacePath(world, world, surfaceStart, anchor, surfaceBounds);
    const projected = surfacePath(view, world, surfaceStart, anchor, surfaceBounds);
    const divergence = prior.route.findIndex((point, index) =>
      index >= projected.route.length || localKey(point) !== localKey(projected.route[index]));
    witness.surfaceAccess = {
      prior: { ...prior, ...traverseBoth(world, prior.route) },
      projected: { ...projected, ...traverseBoth(view, projected.route) },
      firstChangedPosition: divergence === -1 ? null : {
        index: divergence, prior: prior.route[divergence], projected: projected.route[divergence] ?? null,
      },
      complete: routes.map(({ route }) => {
        const path = [...projected.route, ...route.slice(1)];
        return { end: path.at(-1), positions: path.length, ...traverseBoth(view, path) };
      }),
    };
  }
  return witness;
}
