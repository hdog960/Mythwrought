import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { biome130Block, isBiome130BlockId } from '../../src/biome130-registry.mjs';
import { createManual14Layer } from '../../src/builder-assets/manual14-layer.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { hearthsDoorCrossing } from '../../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import { createPlacementContract, planBuildingPlacement } from '../../src/building-pool/unified/placement.mjs';
import { WORLD_MAX_Y } from '../../src/depth.mjs';
import { restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { Pack2LiveWorld, validatePack2Snapshot } from '../../src/pack2-world.mjs';
import { WATER_CANDIDATE_ID, waterCell } from '../../src/block-packs/pack-2/water.mjs';
import { createPack5ConstructionLayer } from '../../src/pack5-integration/construction-layer.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';

const hash = data => createHash('sha256').update(data).digest('hex');
const direction = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };

export function planHearthTerrain(world, blueprint, { sourceVersion, origin, turns, maxFoundationCells }) {
  const portals = blueprint.portals.filter(portal => portal.from === 'outside');
  assert.equal(portals.length, 1);
  assert.equal(portals[0].at[2], 1);
  const { width, height, depth } = blueprint.footprint;
  const biome = blueprint.biome === 'enchanted-forest' ? 'enchanted' : blueprint.biome;
  const contract = createPlacementContract({
    canonicalId: blueprint.id, sourceVersion, dimensions: [width, height, depth],
    foundations: blueprint.placements.filter(cell => cell.role === 'foundation').map(({ at }) => [at[0], at[2]]),
    entrances: [{ at: portals[0].at, facing: 'north', road: true }], orientations: [turns], setbacks: 1,
    surfaceKinds: [biome], maxFoundationDepth: 4, maxFoundationCells, maxSurfaceRise: 4,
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
  function roadApproach({ at: [x, y, z], facing }, length) {
    const [dx, dz] = direction[facing];
    const path = [];
    let feetY = y;
    // The outermost source floor lies one cell ahead of the door.
    for (let offset = 2; offset < 2 + length; offset++) {
      const px = x + offset * dx;
      const pz = z + offset * dz;
      const surface = surfaceAt(px, pz);
      if (!surface?.bearing || surface.kind !== biome) return [];
      const nextY = surface.topY + 1;
      if (Math.abs(nextY - feetY) > 1 ||
          !isClear({ min: [px, nextY, pz], max: [px + 1, nextY + 2, pz + 1] })) return [];
      path.push([px, nextY, pz]);
      feetY = nextY;
    }
    return path;
  }
  const adapter = {
    surfaceAt, isClear, canUseEntrance: anchor => roadApproach(anchor, 1).length === 1,
    canConnectRoad: anchor => roadApproach(anchor, 5).length === 5,
  };
  const plan = planBuildingPlacement(contract, { origin, turns }, adapter);
  assert.equal(plan.ok, true, `Terrain fixture refused with ${plan.reason}`);
  assert.deepEqual(plan, planBuildingPlacement(contract, { origin, turns }, adapter));
  return { plan, contactColumns: contract.foundations.length, approach: roadApproach(plan.entrances[0], 5) };
}

// This disposable pad represents a graded site supplied by a future terrain owner.
// Its edits never leave the local fixture and provide no natural placement approval.
export function gradeHearthTestPad(baseline, profile, [originX, baseY, originZ], { width, depth }) {
  // The fixed fixture faces east after one clockwise quarter-turn.
  const graded = restoreFourRegionWorld(baseline, profile);
  let cut = 0;
  let fill = 0;
  for (let x = originX - 1; x <= originX + depth + 5; x++) {
    for (let z = originZ - 1; z <= originZ + width; z++) {
      for (let y = WORLD_MAX_Y; y >= baseY; y--) {
        if (graded.get(x, y, z) === BLOCK.AIR) continue;
        assert.equal(graded.set(x, y, z, BLOCK.AIR), true);
        cut++;
      }
      for (let y = baseY - 1; graded.get(x, y, z) === BLOCK.AIR; y--) {
        assert.ok(y >= 0, 'The graded fixture must bear on existing terrain');
        assert.equal(graded.set(x, y, z, BLOCK.STONE), true);
        fill++;
      }
    }
  }
  assert.ok(cut > 0 && fill > 0);
  return { world: graded, grading: { cut, fill } };
}

export function stageHearthFoundation(baseline, profile, plan) {
  const staged = restoreFourRegionWorld(baseline, profile);
  for (const { x, z, fromY, toYExclusive } of plan.foundation) {
    for (let y = fromY; y < toYExclusive; y++) {
      assert.equal(staged.get(x, y, z), BLOCK.AIR);
      assert.equal(staged.set(x, y, z, BLOCK.STONE), true);
    }
  }
  assert.equal(staged.save().edits.length - baseline.edits.length, plan.foundationCells);
  return staged;
}

/** Place one exact source in a disposable native world and replay all saved layers. */
export function replayHearthFixture(staged, profile, successor, { origin: [x, y, z], turns }, waterCells = []) {
  const { width, depth } = successor.original.footprint;
  const entry = successor.original.portals.find(portal => portal.from === 'outside');
  const nativeVersion = hash(JSON.stringify(successor.original));
  function orient([a, b, c], cellOffset) {
    switch (turns) {
      case 0: return [x + a, y + b, z + c];
      case 1: return [x + depth - cellOffset - c, y + b, z + a];
      case 2: return [x + width - cellOffset - a, y + b, z + depth - cellOffset - c];
      case 3: return [x + c, y + b, z + width - cellOffset - a];
      default: throw new RangeError('Invalid fixture orientation');
    }
  }

  const placeAt = cell => orient(cell, 1);
  const playerAt = point => orient(point, 0);
  const native = new Pack2LiveWorld(staged);
  function mountLayers(world) {
    world.pack5Layer = createPack5ConstructionLayer(world, { upperRebuild: () => {} });
    world.manual14Layer = createManual14Layer(world);
    world.pack5Collision = box => world.pack5Layer.collidesPack5(box);
    world.manual14Collision = box => world.manual14Layer.collision(box);
  }
  mountLayers(native);
  const authoredLive = new Map([['live:stone', BLOCK.STONE], ['live:wood', BLOCK.WOOD], ['live:crystal', BLOCK.CRYSTAL]]);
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
      const rotation = asset === 'pack2:022' ? 0 : orientation;
      assert.equal(native.placePack2(...placedAt, shape.numericId, { rotation }), true);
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
  const water = waterCell();
  for (const at of waterCells) {
    const target = placeAt(at);
    assert.equal(native.get(...target), BLOCK.AIR);
    assert.ok(native.placePack2(...target, WATER_CANDIDATE_ID, water));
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
  for (const at of waterCells) assert.deepEqual(loaded.getPack2State(...placeAt(at)), water);

  const doorByCell = new Map(successor.doors.map(door => [door.portalAt.join(','), door]));
  function bodyCenter(cell) {
    const door = doorByCell.get(cell.join(','));
    if (!door) return [cell[0] + 0.5, cell[1], cell[2] + 0.5];
    const [left, feet, front, right, , back] = hearthsDoorCrossing(door);
    return [(left + right) / 2, feet, (front + back) / 2];
  }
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
  return {
    version: nativeVersion, baseVoxelsWithFill: snapshots.base.edits.length,
    pack2Cells: snapshots.pack2.cells.length, pack4Cells: snapshots.manual14.entries.length,
    pack5Instances: snapshots.pack5.entries.length, preservedDoorPairs: successor.doors.length,
    openWalkPositionsChecked: successor.original.walkable.length, blockedOpenPositions: 0,
    reachableFromEntrance: reached.size, interpolatedRouteEdgesTested: testedEdges.size, blockedRouteEdges: blockedEdges,
    fixtureSnapshotBytes: Buffer.byteLength(serialized), snapshotSha256: hash(serialized),
  };
}
