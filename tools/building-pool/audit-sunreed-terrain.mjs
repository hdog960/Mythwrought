import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { biome130Block, isBiome130BlockId } from '../../src/biome130-registry.mjs';
import { createManual14Layer } from '../../src/builder-assets/manual14-layer.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createPack3RuntimeStage, meshPack3PhysicalAsset, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT }
  from '../../src/builder-assets/pack3-runtime.mjs';
import { hearthsDoorCrossing } from '../../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import { createPlacementContract, planBuildingPlacement } from '../../src/building-pool/unified/placement.mjs';
import { buildSunreedKitchenMount } from '../../src/building-pool/unified/sunreed-kitchen-mount.mjs';
import { buildSunreedNativeRoofDoorOverlay } from '../../src/building-pool/unified/sunreed-native-roof.mjs';
import { WORLD_MAX_Y } from '../../src/depth.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR, restoreFourRegionWorld }
  from '../../src/manual-biomes/profile-world.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { Pack2LiveWorld, validatePack2Snapshot } from '../../src/pack2-world.mjs';
import { createPack5ConstructionLayer } from '../../src/pack5-integration/construction-layer.mjs';
import { BLOCK, CHUNK_SIZE, collides, meshChunk } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';

const docs = new URL('../../docs/building-pool/unified/', import.meta.url);
const authored = JSON.parse(await readFile(new URL('authored-sunreed.json', docs)));
const source = authored.kitchenMountSource ?? authored.rows[0];
const blueprint = buildSunreedKitchenMount();
const hash = data => createHash('sha256').update(data).digest('hex');
assert.equal(hash(JSON.stringify(blueprint)), source.version);

const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
const world = new FourRegionWorld(profile.seed, profile);
const baseline = world.save();
const origin = [361, 11, -130];
const [x, y, z] = origin;
const turns = 1;
const { depth } = blueprint.footprint;
const entry = blueprint.portals.find(portal => portal.from === 'outside');
assert.equal(blueprint.portals.filter(portal => portal.from === 'outside').length, 1);
const contract = createPlacementContract({
  canonicalId: blueprint.id, sourceVersion: source.version, dimensions: source.dimensions,
  foundations: blueprint.placements.filter(cell => cell.role === 'foundation').map(({ at }) => [at[0], at[2]]),
  entrances: [{ at: entry.at, facing: 'north', road: true }], orientations: [turns], setbacks: 1,
  surfaceKinds: ['desert'], maxFoundationDepth: 4, maxFoundationCells: 2100, maxSurfaceRise: 4,
});

function surfaceAt(x, z) {
  for (let y = WORLD_MAX_Y; y >= 0; y--) {
    const id = world.get(x, y, z);
    if (id === BLOCK.AIR) continue;
    const bearing = isBiome130BlockId(id) ? biome130Block(id).solid === true :
      [BLOCK.GRASS, BLOCK.DIRT, BLOCK.STONE].includes(id);
    return { kind: v6BiomeAt(x, z, world.seed)?.name, topY: y, bearing };
  }
  return null;
}

function isClear({ min: [x0, y0, z0], max: [x1, y1, z1] }) {
  for (let x = x0; x < x1; x++) {
    for (let z = z0; z < z1; z++) {
      for (let y = y0; y < y1; y++) if (world.get(x, y, z) !== BLOCK.AIR) return false;
    }
  }
  return true;
}

function roadApproach(anchor, length) {
  assert.equal(anchor.facing, 'east');
  const [x, y, z] = anchor.at;
  const path = [];
  let feetY = y;
  // The door sits one cell inside the blueprint. Begin on natural terrain.
  for (let offset = 2; offset < 2 + length; offset++) {
    const px = x + offset;
    const surface = surfaceAt(px, z);
    if (!surface?.bearing || surface.kind !== 'desert') return [];
    const nextY = surface.topY + 1;
    if (Math.abs(nextY - feetY) > 1 ||
        !isClear({ min: [px, nextY, z], max: [px + 1, nextY + 2, z + 1] })) return [];
    path.push([px, nextY, z]);
    feetY = nextY;
  }
  return path;
}

const adapter = {
  surfaceAt, isClear, canUseEntrance: anchor => roadApproach(anchor, 1).length === 1,
  canConnectRoad: anchor => roadApproach(anchor, 5).length === 5,
};
const plan = planBuildingPlacement(contract, { origin, turns }, adapter);
assert.equal(plan.ok, true);
assert.deepEqual(plan, planBuildingPlacement(contract, { origin, turns }, adapter));
assert.deepEqual(plan.entrances, [{ at: [387, 12, -116], facing: 'east', road: true }]);
assert.equal(plan.foundationCells, 1552);
assert.equal(plan.foundation.length, 753);
const approach = roadApproach(plan.entrances[0], 5);
assert.equal(approach.length, 5);
assert.deepEqual(world.save(), baseline);

// Persist only the proposed fill in a disposable copy of the real world.
const staged = restoreFourRegionWorld(baseline, profile);
for (const { x, z, fromY, toYExclusive } of plan.foundation) {
  for (let y = fromY; y < toYExclusive; y++) {
    assert.equal(staged.get(x, y, z), BLOCK.AIR);
    assert.equal(staged.set(x, y, z, BLOCK.STONE), true);
  }
}
const save = staged.save();
assert.equal(save.edits.length, plan.foundationCells);
const restarted = restoreFourRegionWorld(JSON.parse(JSON.stringify(save)), profile);
assert.deepEqual(restarted.save(), save);
const sampleChunk = [Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)];
const preSaveMesh = meshChunk(staged, ...sampleChunk);
const postSaveMesh = meshChunk(restarted, ...sampleChunk);
assert.ok(postSaveMesh.byteLength > 0);
assert.deepEqual(postSaveMesh, preSaveMesh);

const roof = blueprint.placements.filter(cell => cell.asset.startsWith('pack3:'));
const roofStage = createPack3RuntimeStage(world, { worldId: 'unified-sunreed-terrain-audit' });
const rotatedRoof = roof.map(({ asset, at: [a, b, c] }) => ({
  asset, at: [x + depth - 1 - c, y + b, z + a], orientation: 'east',
}));
assert.throws(() => roofStage.placeMany(rotatedRoof), /Roof-surface rotations 109–112 are not certified/);
const northRoof = roof.map(({ asset, at: [a, b, c], orientation }) => ({
  asset, at: [x + a, y + b, z + c], orientation,
}));
assert.throws(() => roofStage.placeMany(northRoof), /Pack 3 physical chunk GPU budget exceeded/);
assert.equal(roofStage.size(), 0);
assert.deepEqual(world.save(), baseline);
const vertexBuckets = new Map();
for (const { asset, at: [x, y, z], orientation } of northRoof) {
  const key = [Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE), runtimeSectionForY(y)].join(',');
  const count = meshPack3PhysicalAsset(asset, orientation).vertexCount;
  vertexBuckets.set(key, count + (vertexBuckets.get(key) ?? 0));
}

const successor = buildSunreedNativeRoofDoorOverlay();
const nativeVersion = hash(JSON.stringify(successor.original));
if (authored.kitchenMountSource) assert.equal(nativeVersion, authored.rows[0].version);
const successorRoof = successor.original.placements.filter(cell => cell.role === 'roof');
assert.deepEqual(successorRoof.map(cell => cell.at), roof.map(cell => cell.at));
assert.ok(successorRoof.every(cell => cell.asset === 'live:wood' && cell.occupancy.kind === 'full-cell'));
assert.deepEqual(successor.original.portals, blueprint.portals);
assert.deepEqual(successor.original.walkable, blueprint.walkable);
const placeAt = ([a, b, c]) => [x + depth - 1 - c, y + b, z + a];
const native = new Pack2LiveWorld(staged);
function mountLayers(world) {
  world.pack5Layer = createPack5ConstructionLayer(world, { upperRebuild: () => {} });
  world.manual14Layer = createManual14Layer(world);
  world.pack5Collision = box => world.pack5Layer.collidesPack5(box);
  world.manual14Collision = box => world.manual14Layer.collision(box);
}
mountLayers(native);
const authoredLive = new Map([['live:stone', BLOCK.STONE], ['live:wood', BLOCK.WOOD]]);
for (const { at, asset } of successor.staticPlacements) {
  if (!authoredLive.has(asset)) continue;
  const cell = placeAt(at);
  assert.equal(native.get(...cell), BLOCK.AIR);
  assert.equal(native.set(...cell, authoredLive.get(asset)), true);
}
for (const cell of successor.staticPlacements) {
  const { at, asset } = cell;
  if (authoredLive.has(asset)) continue;
  const shape = resolveManualFivePackAsset(asset, { orientation: cell.orientation, variant: cell.variant });
  const orientation = (shape.orientation + turns) % 4;
  const placedAt = placeAt(at);
  if (shape.sourcePack === 2) {
    // The vertical square support post keeps its only certified yaw.
    assert.equal(asset, 'pack2:022');
    assert.equal(native.placePack2(...placedAt, shape.numericId, { rotation: 0 }), true);
  } else if (shape.sourcePack === 4) {
    assert.equal(native.manual14Layer.placeMany([{ at: placedAt, asset, numericId: shape.numericId, orientation }]), 1);
  } else {
    assert.equal(shape.sourcePack, 5);
    const result = native.pack5Layer.place(asset, placedAt, orientation, shape.variant);
    assert.equal(result.ok, true, result.reason);
  }
}
for (const door of successor.doors) {
  const rotation = (door.yaw + turns) % 4;
  const shape = resolveManualFivePackAsset(door.asset, { orientation: rotation, state: { open: true } });
  for (const cell of door.cells) {
    assert.equal(native.placePack2(...placeAt(cell), shape.numericId, { rotation, open: true }), true);
  }
}
const snapshots = {
  base: native.save(), pack2: native.pack2Snapshot(),
  manual14: native.manual14Layer.snapshot(), pack5: native.pack5Layer.snapshot(),
};
const serialized = JSON.stringify(snapshots);
const parsed = JSON.parse(serialized);
const loaded = validatePack2Snapshot(parsed.pack2, restoreFourRegionWorld(parsed.base, profile));
mountLayers(loaded);
loaded.pack5Layer.restore(parsed.pack5);
loaded.manual14Layer.restore(parsed.manual14);
assert.deepEqual(loaded.save(), snapshots.base);
assert.deepEqual(loaded.pack2Snapshot(), snapshots.pack2);
assert.deepEqual(loaded.pack5Layer.snapshot(), snapshots.pack5);
assert.deepEqual(loaded.manual14Layer.snapshot(), snapshots.manual14);

const doorByCell = new Map(successor.doors.map(door => [door.portalAt.join(','), door]));
function bodyCenter(cell) {
  const door = doorByCell.get(cell.join(','));
  if (!door) return [cell[0] + 0.5, cell[1], cell[2] + 0.5];
  const [left, feet, front, right, , back] = hearthsDoorCrossing(door);
  return [(left + right) / 2, feet, (front + back) / 2];
}
const playerAt = ([a, b, c]) => [x + depth - c, y + b, z + a];
for (const cell of successor.original.walkable) {
  assert.equal(collides(loaded, ...playerAt(bodyCenter(cell))), false, `Blocked source walk cell ${cell}`);
}
const walk = new Map(successor.original.walkable.map(cell => [cell.join(','), cell]));
const reached = new Set([entry.at.join(',')]);
const queue = [entry.at];
const testedEdges = new Set();
let blockedEdges = 0;
for (let cursor = 0; cursor < queue.length; cursor++) {
  const cell = queue[cursor];
  const [x, y, z] = cell;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const key = [x + dx, y, z + dz].join(',');
    const next = walk.get(key);
    if (!next || reached.has(key)) continue;
    const edge = [cell.join(','), key].sort().join('|');
    if (testedEdges.has(edge)) continue;
    testedEdges.add(edge);
    const a = bodyCenter(cell);
    const b = bodyCenter(next);
    const startDoor = doorByCell.get(cell.join(','));
    const door = startDoor ?? doorByCell.get(key);
    const route = [a, b];
    if (door) {
      const doorway = startDoor ? a : b;
      const adjacent = [...(startDoor ? b : a)];
      const lateral = door.axis[0] ? 2 : 0;
      adjacent[lateral] = doorway[lateral];
      route.splice(1, 0, adjacent);
    }
    const clear = route.slice(1).every((end, index) => {
      const start = route[index];
      for (let step = 1; step <= 20; step++) {
        const between = start.map((value, axis) => value + (end[axis] - value) * step / 20);
        if (collides(loaded, ...playerAt(between))) return false;
      }
      return true;
    });
    if (clear) {
      queue.push(next);
      reached.add(key);
    } else {
      blockedEdges++;
    }
  }
}
assert.equal(reached.size, walk.size, 'Some authored walk positions are disconnected in the native replay');
for (const door of successor.doors) {
  const physicalCells = door.cells.map(placeAt);
  for (const at of physicalCells) {
    assert.equal(loaded.getPack2State(...at).open, true);
    assert.equal(loaded.updatePack2State(...at, { ...loaded.getPack2State(...at), open: false }), true);
  }
  assert.equal(collides(loaded, ...playerAt(bodyCenter(door.portalAt))), true);
  for (const at of physicalCells) {
    assert.equal(loaded.updatePack2State(...at, { ...loaded.getPack2State(...at), open: true }), true);
  }
}
assert.deepEqual(loaded.pack2Snapshot(), snapshots.pack2);
assert.deepEqual(world.save(), baseline);

const output = {
  scope: 'Actual V6 desert terrain, schema-1 replay, foundation chunk remesh, Pack3 refusal and isolated native replay of a same-ID roof and mount repair.',
  canonicalId: blueprint.id, sourceVersion: source.version, profile, origin, turns,
  bounds: plan.bounds, contactColumns: contract.foundations.length, fillColumns: plan.foundation.length,
  fillVoxels: plan.foundationCells, entrances: plan.entrances, naturalRoadApproach: approach,
  savedFillOnly: { schema: save.schema, edits: save.edits.length, sha256: hash(JSON.stringify(save)),
    sampleChunk, meshBytesAfterReload: postSaveMesh.byteLength },
  roofHold: { placements: roof.length, rejectedQuarterTurn: turns, rejection: 'uncertified Pack3 roof yaw',
    northOrientationChunkVertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
    northOrientationMaxChunkVertices: Math.max(...vertexBuckets.values()),
    northOrientationOverBudgetChunks: [...vertexBuckets.values()].filter(n => n > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT).length,
    registeredRoofCells: roofStage.size() },
  nativeSuccessor: {
    version: nativeVersion, baseVoxelsWithFill: snapshots.base.edits.length,
    pack2Cells: snapshots.pack2.cells.length, pack4Cells: snapshots.manual14.entries.length,
    pack5Instances: snapshots.pack5.entries.length, preservedDoorPairs: successor.doors.length,
    openWalkPositionsChecked: successor.original.walkable.length, blockedOpenPositions: 0,
    reachableFromEntrance: reached.size, interpolatedRouteEdgesTested: testedEdges.size, blockedRouteEdges: blockedEdges,
    fixtureSnapshotBytes: Buffer.byteLength(serialized), snapshotSha256: hash(serialized),
  },
};
const target = new URL('qualification/sunreed-terrain-audit.json', docs);
const contents = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) {
  assert.equal(contents, await readFile(target, 'utf8'));
} else {
  await writeFile(target, contents);
}
console.log(`Terrain plan and native Sunreed successor replay passed with ${save.edits.length} foundation fill cells.`);
