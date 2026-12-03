import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { hearthsDoorBoxes } from '../../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import { validateBlueprint } from '../../src/building-pool/roadmap-2b/schema.mjs';
import { buildCragwickPlayhouse, buildFenwillowBookshop, buildRedwashProvisionHouse } from '../../src/building-pool/unified/trade-culture-originals.mjs';
import { buildFrostbloomSanctuary, buildSunshaleFiveLamps } from '../../src/building-pool/unified/temple-sanctuary-originals.mjs';
import { buildRegionalVenues } from '../../src/building-pool/unified/regional-trade-and-culture.mjs';
import { buildWorkshopMarketCohort } from '../../src/building-pool/unified/workshops-and-markets.mjs';
import { buildSmallTempleCohort } from '../../src/building-pool/unified/small-temples.mjs';
import { buildReleasedTempleCohort } from '../../src/building-pool/unified/released-temples.mjs';
import { buildLargeTempleHallCohort } from '../../src/building-pool/unified/large-temple-halls.mjs';
import { buildLargeTempleCourtCohort } from '../../src/building-pool/unified/large-temple-courts.mjs';
import { buildRegionalTheaterCohort } from '../../src/building-pool/unified/regional-theaters.mjs';
import { buildRegionalTailorCohort } from '../../src/building-pool/unified/regional-tailors.mjs';
import { buildMediumTempleCohort } from '../../src/building-pool/unified/medium-temples.mjs';
import { buildBookshopButcherCohort } from '../../src/building-pool/unified/bookshops-and-butchers.mjs';
import { buildRegionalJewelerCohort } from '../../src/building-pool/unified/regional-jewelers.mjs';
import { buildRegionalMarketCohort } from '../../src/building-pool/unified/regional-markets.mjs';
import { BODY_HEIGHT, BODY_RADIUS } from '../../src/voxel.mjs';
import { traceTradeNavigation } from './trace-trade-navigation.mjs';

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

function audit(blueprint, courtyardLanterns) {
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
  const covers = blueprint.voxels.filter(cell => cell.material === 'pack3:023' || cell.role === 'deck-backed timber cover');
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
  for (const { x, y, z, kind } of blueprint.voxels) {
    if (kind !== 'stair') continue;
    assert.ok(get(x, y - 1, z)?.full && get(x, y, z + 1)?.full);
    const expectedTreads = [[0, 0, 0, 1, 0.5, 1], [0, 0.5, 0.5, 1, 1, 1]];
    for (const tread of expectedTreads) assert.ok(get(x, y, z).shape.collisionBoxes.some(box => sameBox(box, tread)));
  }
  const { verifiedStairs, reachedPositions, routeEdgesTested, clearRouteEdges } = traceTradeNavigation(blueprint, clear);
  if (blueprint.openCourtyard) {
    const [x0, z0, x1, z1] = blueprint.openCourtyard;
    const isInCourt = ({ x, z }) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
    assert.ok(!blueprint.voxels.some(cell => cell.kind === 'roof' && isInCourt(cell)));
    if (courtyardLanterns !== undefined) {
      assert.equal(blueprint.voxels.filter(cell => cell.material === 'pack4:035' && isInCourt(cell)).length, courtyardLanterns);
    }
  }
  return {
    canonicalId: blueprint.id, version: digest(blueprint), cells: occupied.size, rooms: blueprint.rooms.length,
    collisionBoxes, selectionBoxes, visibleBoxes, mountedFixtures, coverContacts: covers.length,
    groundedDeckColumns, maxBearingDistance, checkedWindows: windows.length, checkedDoors: outerDoors.length, verifiedStairs,
    roomTargets: blueprint.routeTargets, reachedPositions, routeEdgesTested, clearRouteEdges, bodyChecks,
  };
}

const temples = process.argv.includes('--temples');
const regional = process.argv.includes('--regional-venues');
const market = process.argv.includes('--workshops-and-markets');
const smallTemples = process.argv.includes('--small-temples');
const releasedTemples = process.argv.includes('--released-temples');
const largeTempleHalls = process.argv.includes('--large-temple-halls');
const largeTempleCourts = process.argv.includes('--large-temple-courts');
const theaters = process.argv.includes('--regional-theaters');
const tailors = process.argv.includes('--regional-tailors');
const mediumTemples = process.argv.includes('--medium-temples');
const shops = process.argv.includes('--bookshops-and-butchers');
const jewelers = process.argv.includes('--regional-jewelers');
const regionalMarkets = process.argv.includes('--regional-markets');
const rows = releasedTemples ? buildReleasedTempleCohort().map(blueprint => audit(blueprint))
  : largeTempleHalls ? buildLargeTempleHallCohort().map(blueprint => audit(blueprint))
  : largeTempleCourts ? buildLargeTempleCourtCohort().map(blueprint => audit(blueprint))
  : theaters ? buildRegionalTheaterCohort().map(blueprint => audit(blueprint))
  : tailors ? buildRegionalTailorCohort().map(blueprint => audit(blueprint))
  : mediumTemples ? buildMediumTempleCohort().map(blueprint => audit(blueprint))
  : shops ? buildBookshopButcherCohort().map(blueprint => audit(blueprint))
  : jewelers ? buildRegionalJewelerCohort().map(blueprint => audit(blueprint))
  : regionalMarkets ? buildRegionalMarketCohort().map(blueprint => audit(blueprint))
  : smallTemples ? buildSmallTempleCohort().map(blueprint => audit(blueprint))
  : market ? buildWorkshopMarketCohort().map(blueprint => audit(blueprint))
  : regional ? buildRegionalVenues().map(blueprint => audit(blueprint))
  : temples ? [audit(buildSunshaleFiveLamps(), 5), audit(buildFrostbloomSanctuary())]
  : [buildFenwillowBookshop(), buildRedwashProvisionHouse(), buildCragwickPlayhouse()].map(blueprint => audit(blueprint));
const report = {
  scope: 'Source Pack-producer AABB, bearing contact, mount, entrance state and player clearance checks on isolated blueprints.',
  rows,
};
const filename = releasedTemples ? 'released-temples-physical' : largeTempleHalls ? 'large-temple-halls-physical' : largeTempleCourts ? 'large-temple-courts-physical' : theaters ? 'regional-theaters-physical' : tailors ? 'regional-tailors-physical' : mediumTemples ? 'medium-temples-physical' : shops ? 'bookshops-and-butchers-physical' : jewelers ? 'regional-jewelers-physical' : regionalMarkets ? 'regional-markets-physical'
  : smallTemples ? 'small-temples-physical' : market ? 'workshops-and-markets-physical'
  : regional ? 'regional-trade-and-culture-physical'
  : temples ? 'temple-sanctuary-physical' : 'trade-culture-originals-physical';
const target = new URL(`../../docs/building-pool/unified/qualification/${filename}.json`, import.meta.url);
const contents = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(contents, await readFile(target, 'utf8'));
else await writeFile(target, contents);
for (const row of rows) console.log(`${row.canonicalId}: ${row.reachedPositions} reached standing positions`);
