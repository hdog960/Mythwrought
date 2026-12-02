import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { hearthsDoorBoxes } from '../../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import { validateBlueprint } from '../../src/building-pool/roadmap-2b/schema.mjs';
import { buildCragwickPlayhouse, buildFenwillowBookshop, buildRedwashProvisionHouse } from '../../src/building-pool/unified/trade-culture-originals.mjs';
import { BODY_HEIGHT, BODY_RADIUS } from '../../src/voxel.mjs';

const key = (...at) => at.join(',');
const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const cube = [0, 0, 0, 1, 1, 1];
const sameBox = (box, expected) => box.every((value, i) => value === expected[i]);
const epsilon = 1e-6;
const intersects = (a, b) => [0, 1, 2].every(axis =>
  Math.min(a[axis + 3], b[axis + 3]) - Math.max(a[axis], b[axis]) > epsilon);
const translated = (boxes, at) => boxes.map(box => box.map((value, i) => value + at[i % 3]));
const centerBody = ([x, feet, z]) => [x - BODY_RADIUS, feet, z - BODY_RADIUS,
  x + BODY_RADIUS, feet + BODY_HEIGHT, z + BODY_RADIUS];
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function audit(blueprint) {
  validateBlueprint(blueprint);
  const shapes = new Map();
  const occupied = new Map();
  let mountedFixtures = 0;
  let visibleBoxes = 0;
  let selectionBoxes = 0;
  let collisionBoxes = 0;
  for (const cell of blueprint.voxels) {
    const { material, orientation = 0, physicalVariant: variant, x, y, z } = cell;
    const signature = key(material, orientation, variant);
    if (!shapes.has(signature)) {
      const shape = resolveManualFivePackAsset(material, { orientation, variant });
      assert.ok(shape.physical && shape.builderResolvable, material);
      assert.deepEqual(shape.occupiedOffsets, [[0, 0, 0]], material);
      for (const boxes of [shape.collisionBoxes, shape.visibleBoxes, shape.selectionBoxes]) {
        assert.ok(boxes.length > 0 && boxes.every(box => box.length === 6 &&
          box.every(value => Number.isFinite(value) && value >= 0 && value <= 1) &&
          box.slice(0, 3).every((value, axis) => box[axis + 3] > value)), material);
      }
      shapes.set(signature, shape);
    }
    const shape = shapes.get(signature);
    occupied.set(key(x, y, z), {
      cell, shape, full: shape.collisionBoxes.some(box => sameBox(box, cube)),
      boxes: translated(shape.collisionBoxes, [x, y, z]),
    });
    visibleBoxes += shape.visibleBoxes.length;
    selectionBoxes += shape.selectionBoxes.length;
    collisionBoxes += shape.collisionBoxes.length;
  }
  const get = (...at) => occupied.get(key(...at));
  for (const { cell: { x, y, z }, shape } of occupied.values()) {
    for (const [dx, dy, dz] of shape.supportOffsets) {
      assert.ok(get(x + dx, y + dy, z + dz)?.full, shape.symbol);
      mountedFixtures++;
    }
  }
  const deck = blueprint.voxels.filter(cell => cell.kind === 'roof' && cell.y === 6);
  const covers = blueprint.voxels.filter(cell => cell.material === 'pack3:023');
  const deckCells = new Set(deck.map(({ x, z }) => key(x, z)));
  assert.equal(covers.length, deck.length);
  for (const { x, y, z } of covers) {
    assert.ok(get(x, y, z).shape.collisionBoxes.some(box => box[1] === 0));
    for (let backing = 6; backing < y; backing++) {
      assert.ok(get(x, backing, z)?.full, `Roof backing lost at ${key(x, backing, z)}`);
    }
  }
  const queue = deck.filter(({ x, z }) => Array.from({ length: 7 }, (_, y) => get(x, y, z)?.full).every(Boolean))
    .map(({ x, z }) => [x, z]);
  const bearing = new Map(queue.map(at => [key(...at), 0]));
  const groundedDeckColumns = queue.length;
  for (const [x, z] of queue) {
    for (const [dx, dz] of sides) {
      const at = [x + dx, z + dz];
      const neighbor = key(...at);
      if (!deckCells.has(neighbor) || bearing.has(neighbor)) continue;
      bearing.set(neighbor, bearing.get(key(x, z)) + 1);
      queue.push(at);
    }
  }
  assert.equal(bearing.size, deck.length);
  const maxBearingDistance = Math.max(...bearing.values());
  assert.ok(maxBearingDistance <= 5, `${blueprint.id} max deck backing distance ${maxBearingDistance}`);

  const outerDoors = blueprint.openings.filter(opening => opening.type === 'entrance');
  const outerDoorCells = new Set(outerDoors.map(({ x, y, z }) => key(x, y, z)));
  for (const { x, y, z, clearHeightCells } of outerDoors) {
    assert.ok(get(x, y + clearHeightCells, z)?.full, 'Entrance lintel');
    for (const dx of [-1, 1]) {
      if (outerDoorCells.has(key(x + dx, y, z))) continue;
      assert.ok(Array.from({ length: clearHeightCells + 1 }, (_, dy) => get(x + dx, y + dy, z)?.full)
        .every(Boolean), 'Entrance outer jamb');
    }
  }
  const windows = blueprint.voxels.filter(cell => cell.kind === 'window');
  for (const { x, y, z, orientation } of windows) {
    const [dx, dz] = orientation % 2 === 0 ? [1, 0] : [0, 1];
    for (const at of [[x, y - 1, z], [x, y + 1, z], [x - dx, y, z - dz], [x + dx, y, z + dz]]) {
      assert.ok(get(...at)?.full, `Window frame backing at ${key(...at)}`);
    }
  }
  const openDoorBoxes = new Map();
  const checkDoor = ({ x, y, z }) => {
    const door = { yaw: 0, cells: [[x, y, z], [x, y + 1, z]] };
    const open = hearthsDoorBoxes(door, true);
    for (const [index, at] of door.cells.entries()) {
      assert.ok(!get(...at), `Door shares a static cell at ${key(...at)}`);
      const boxes = open.filter(box => Math.floor(box[1]) === y + index);
      assert.ok(boxes.length > 0);
      openDoorBoxes.set(key(...at), boxes);
    }
    const swept = centerBody([x + 0.6, y, z + 0.5]);
    swept[2] -= 0.65;
    swept[5] += 0.65;
    assert.ok(hearthsDoorBoxes(door, false).some(box => intersects(box, swept)));
    assert.ok(open.every(box => !intersects(box, swept)));
  };
  outerDoors.forEach(checkDoor);
  let bodyChecks = 0;
  function clear(at) {
    bodyChecks++;
    const body = centerBody(at);
    for (let x = Math.floor(body[0]); x <= Math.floor(body[3] - epsilon); x++) {
      for (let y = Math.floor(body[1]); y <= Math.floor(body[4] - epsilon); y++) {
        for (let z = Math.floor(body[2]); z <= Math.floor(body[5] - epsilon); z++) {
          const boxes = get(x, y, z)?.boxes ?? openDoorBoxes.get(key(x, y, z)) ?? [];
          if (boxes.some(box => intersects(body, box))) return false;
        }
      }
    }
    return true;
  }
  function canTraverse(from, to) {
    for (let sample = 0; sample <= 20; sample++) {
      const at = from.map((value, axis) => value + (to[axis] - value) * sample / 20);
      if (!clear(at)) return false;
    }
    return true;
  }

  function walkEdge(from, to, standing) {
    const start = standing.get(from);
    const end = standing.get(to);
    const fromDoor = openDoorBoxes.has(from);
    const toDoor = openDoorBoxes.has(to);
    if (fromDoor === toDoor) return canTraverse(start, end);
    const door = fromDoor ? start : end;
    const neighbor = fromDoor ? end : start;
    const aligned = [door[0], neighbor[1], neighbor[2]];
    return canTraverse(door, aligned) && canTraverse(aligned, neighbor);
  }

  const standing = new Map();
  for (const { x, y, z, kind } of blueprint.voxels) {
    if (kind !== 'floor') continue;
    const at = [x + (openDoorBoxes.has(key(x, y + 1, z)) ? 0.6 : 0.5), y + 1, z + 0.5];
    if (!get(x, y + 1, z) && !get(x, y + 2, z) && clear(at)) standing.set(key(x, y + 1, z), at);
  }
  const stairConnections = new Map();
  let verifiedStairs = 0;
  for (const { x, y, z, kind } of blueprint.voxels) {
    if (kind !== 'stair') continue;
    assert.ok(get(x, y - 1, z)?.full && get(x, y, z + 1)?.full);
    const expectedTreads = [[0, 0, 0, 1, 0.5, 1], [0, 0.5, 0.5, 1, 1, 1]];
    for (const tread of expectedTreads) assert.ok(get(x, y, z).shape.collisionBoxes.some(box => sameBox(box, tread)));
    const path = [
      [x + 0.5, y, z - 0.5], [x + 0.5, y, z - 0.31], [x + 0.5, y + 0.5, z - 0.31],
      [x + 0.5, y + 0.5, z + 0.19], [x + 0.5, y + 1, z + 0.19],
      [x + 0.5, y + 1, z + 0.82], [x + 0.5, y + 1, z + 1.5],
    ];
    assert.ok(path.slice(1).every((at, index) => canTraverse(path[index], at)), 'Stage stair player clearance');
    const below = key(x, y, z - 1);
    const above = key(x, y + 1, z + 1);
    assert.ok(standing.has(below) && standing.has(above));
    stairConnections.set(below, above);
    stairConnections.set(above, below);
    verifiedStairs++;
  }
  const entry = outerDoors[0];
  const start = key(entry.x, entry.y, entry.z);
  assert.ok(standing.has(start));
  const reached = new Set([start]);
  const route = [start];
  const edges = new Set();
  let clearEdges = 0;
  for (const from of route) {
    const [x, y, z] = from.split(',').map(Number);
    const destinations = sides.map(([dx, dz]) => key(x + dx, y, z + dz));
    if (stairConnections.has(from)) destinations.push(stairConnections.get(from));
    for (const to of destinations) {
      if (!standing.has(to) || reached.has(to)) continue;
      const edge = [from, to].sort().join('|');
      if (edges.has(edge)) continue;
      edges.add(edge);
      if (stairConnections.get(from) !== to && !walkEdge(from, to, standing)) continue;
      clearEdges++;
      reached.add(to);
      route.push(to);
    }
  }
  for (const target of blueprint.routeTargets) {
    assert.ok(reached.has(key(target.x, target.y, target.z)), `${blueprint.id} cannot reach ${target.name}`);
  }
  for (const opening of blueprint.openings.filter(row => row.type !== 'window')) {
    assert.ok(reached.has(key(opening.x, opening.y, opening.z)), `Disconnected opening at ${key(opening.x, opening.y, opening.z)}`);
  }
  assert.equal(reached.size, standing.size, 'Disconnected authored standing position');
  return {
    canonicalId: blueprint.id, version: digest(blueprint), cells: occupied.size, rooms: blueprint.rooms.length,
    collisionBoxes, selectionBoxes, visibleBoxes, mountedFixtures, coverContacts: covers.length,
    groundedDeckColumns, maxBearingDistance, checkedWindows: windows.length, checkedDoors: outerDoors.length, verifiedStairs,
    roomTargets: blueprint.routeTargets, reachedPositions: reached.size,
    routeEdgesTested: edges.size, clearRouteEdges: clearEdges, bodyChecks,
  };
}

const rows = [buildFenwillowBookshop(), buildRedwashProvisionHouse(), buildCragwickPlayhouse()].map(audit);
const report = {
  scope: 'Source Pack-producer AABB, bearing contact, mount, entrance state and player clearance checks on isolated blueprints.',
  rows,
};
const target = new URL('../../docs/building-pool/unified/qualification/trade-culture-originals-physical.json', import.meta.url);
const contents = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(contents, await readFile(target, 'utf8'));
else await writeFile(target, contents);
for (const row of rows) console.log(`${row.canonicalId}: ${row.reachedPositions} reached standing positions`);
