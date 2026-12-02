import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { auditHearthsLintels } from '../../src/building-pool/builder-b-hearths/session09-support.mjs';
import { hearthsDoorBoxes, hearthsDoorCrossingSweep } from '../../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import { buildOchreshadeStableDoorOverlay, buildReedglassQuayOfficeDoorOverlay } from '../../src/building-pool/unified/regional-service-originals.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { WORLD_MAX_Y } from '../../src/depth.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { planHearthTerrain, replayHearthFixture, stageHearthFoundation } from './native-hearth-fixture.mjs';

const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = cells => cells.join(',');
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const overlaps = (a, b) => [0, 1, 2].every(axis => Math.min(a[axis + 3], b[axis + 3]) > Math.max(a[axis], b[axis]));
const inside = (room, at) => at.every((value, axis) => value >= room.min[axis] && value < room.max[axis]);
const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
const world = new FourRegionWorld(profile.seed, profile);
const natural = world.save();

function auditSource(overlay) {
  const { original: blueprint, doors } = overlay;
  const occupied = new Map(blueprint.placements.map(cell => [key(cell.at), cell]));
  const deck = new Map(blueprint.placements.filter(cell => cell.role === 'roof')
    .map(({ at: [x, y, z] }) => [key([x, z]), y]));
  const solid = (x, y, z) => occupied.get(key([x, y, z]))?.occupancy.kind === 'full-cell';
  const distance = new Map();
  const queue = [];
  for (const [column, height] of deck) {
    const [x, z] = column.split(',').map(Number);
    assert.ok(solid(x, height - 1, z), 'Immediate roof bearing contact');
    if (Array.from({ length: height + 1 }, (_, y) => solid(x, y, z)).every(Boolean)) {
      queue.push([x, z]);
      distance.set(column, 0);
    }
  }
  const groundedRoofColumns = queue.length;
  for (const [x, z] of queue) {
    const column = key([x, z]);
    for (const [dx, dz] of neighbors) {
      const at = [x + dx, z + dz];
      const other = key(at);
      if (!deck.has(other)) continue;
      const seam = Math.min(deck.get(column), deck.get(other));
      assert.ok(solid(x, seam, z) && solid(at[0], seam, at[1]), 'Connected roof seam');
      if (distance.has(other)) continue;
      distance.set(other, distance.get(column) + 1);
      queue.push(at);
    }
  }
  assert.equal(distance.size, deck.size);
  const maxBearingDistance = Math.max(...distance.values());
  assert.ok(maxBearingDistance <= 5, 'Source deck backing distance');
  const lintels = auditHearthsLintels(overlay);
  assert.ok(lintels.every(({ left, right, lintel }) => left && right && lintel));
  const rooms = new Map(blueprint.rooms.map(room => [room.id, room]));
  const walkable = new Set(blueprint.walkable.map(key));
  for (const door of doors) {
    const [x, y, z] = door.portalAt;
    const [dx, dz] = door.axis;
    const approach = [x - dx, y, z - dz];
    const departure = [x + dx, y, z + dz];
    const joins = (a, b) => inside(rooms.get(door.to), b) &&
      (door.from === 'outside' ? a[2] === 0 : inside(rooms.get(door.from), a));
    assert.ok(walkable.has(key(approach)) && walkable.has(key(departure)), door.id);
    assert.ok(joins(approach, departure) || joins(departure, approach), door.id);
    const crossing = hearthsDoorCrossingSweep(door);
    assert.ok(hearthsDoorBoxes(door, true).every(box => !overlaps(crossing, box)), door.id);
    assert.ok(hearthsDoorBoxes(door, false).some(box => overlaps(crossing, box)), door.id);
  }
  for (const { bounds: [x0, z0, x1, z1] } of blueprint.architecturalIdentity.uncovered) {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        assert.ok(solid(x, 0, z) && !deck.has(key([x, z])));
      }
    }
  }
  return { deckCells: deck.size, groundedRoofColumns, maxBearingDistance, supportedLintels: lintels.length,
    exactPortalCrossings: doors.length };
}

// This disposable pad represents a graded site supplied by a future terrain owner.
// Its edits never leave the local fixture and provide no natural placement approval.
function prepareDesertPad([originX, baseY, originZ], { width, depth }) {
  const graded = restoreFourRegionWorld(natural, profile);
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

const rows = [];
for (const { overlay, origin, turns, grade } of [
  { overlay: buildOchreshadeStableDoorOverlay(), origin: [361, 11, -130], turns: 1, grade: true },
  { overlay: buildReedglassQuayOfficeDoorOverlay(), origin: [-32, 11, -515], turns: 3, grade: false },
]) {
  const { original: blueprint } = overlay;
  const version = digest(blueprint);
  const source = auditSource(overlay);
  const site = grade ? prepareDesertPad(origin, blueprint.footprint) : { world, grading: null };
  const baseline = site.world.save();
  const { plan, contactColumns, approach } = planHearthTerrain(site.world, blueprint, {
    sourceVersion: version, origin, turns, maxFoundationCells: 3000,
  });
  const placed = stageHearthFoundation(baseline, profile, plan);
  const replay = replayHearthFixture(placed, profile, overlay, plan);
  assert.equal(replay.reachableFromEntrance, blueprint.walkable.length);
  assert.equal(replay.preservedDoorPairs, overlay.doors.length);
  assert.equal(replay.blockedRouteEdges, 0);
  assert.deepEqual(site.world.save(), baseline);
  rows.push({
    canonicalId: blueprint.id, version, cells: blueprint.placements.length,
    rooms: blueprint.rooms.length, source, origin, turns, contactColumns, grading: site.grading,
    fillVoxels: plan.foundationCells, entrances: plan.entrances, roadApproach: approach, replay,
  });
}
assert.deepEqual(world.save(), natural);
const output = {
  scope: 'Isolated source bearing and portal checks, native player collision and Pack sidecar save replay. Reedglass uses natural forest bearing terrain. Ochreshade uses a graded desert fixture.',
  profile, nodeVersion: process.versions.node, rows,
};
const target = new URL('../../docs/building-pool/unified/qualification/regional-service-originals-native.json', import.meta.url);
const contents = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) {
  const stored = JSON.parse(await readFile(target, 'utf8'));
  assert.deepEqual(rows, stored.rows);
  assert.deepEqual(profile, stored.profile);
} else {
  await writeFile(target, contents);
}
for (const row of rows) console.log(`${row.canonicalId}: ${row.replay.reachableFromEntrance} reachable after native save replay`);
