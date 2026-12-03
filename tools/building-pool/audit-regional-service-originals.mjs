import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { auditHearthsLintels } from '../../src/building-pool/builder-b-hearths/session09-support.mjs';
import { hearthsDoorBoxes, hearthsDoorCrossingSweep } from '../../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import { buildOchreshadeFurnishingRepairOverlay, buildReedglassFurnishingRepairOverlay }
  from '../../src/building-pool/unified/regional-service-furnishing-repairs.mjs';
import { buildOchreshadeStableDoorOverlay, buildReedglassQuayOfficeDoorOverlay } from '../../src/building-pool/unified/regional-service-originals.mjs';
import { buildRidgeAndWaterOverlays } from '../../src/building-pool/unified/ridge-and-water-services.mjs';
import { buildWoodlandAndHighlandOverlays } from '../../src/building-pool/unified/woodland-and-highland-services.mjs';
import { buildReleasedServiceOverlays } from '../../src/building-pool/unified/last-regional-services.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { gradeHearthTestPad, planHearthTerrain, replayHearthFixture, stageHearthFoundation } from './native-hearth-fixture.mjs';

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

const released = process.argv.includes('--released-services');
const repair = process.argv.includes('--furnishing-repairs');
const regional = process.argv.includes('--ridge-and-water');
const highland = process.argv.includes('--woodland-and-highland');
const overlays = repair
  ? [buildOchreshadeFurnishingRepairOverlay(), buildReedglassFurnishingRepairOverlay()]
  : [buildOchreshadeStableDoorOverlay(), buildReedglassQuayOfficeDoorOverlay()];
const serviceSites = {
  'r1:bathhouse:mountain:medium:002': { origin: [-553, 17, 128], turns: 0 },
  'r1:fishing-lodge:enchanted-forest:small:004': { origin: [-160, 11, -515], turns: 2 },
  'r1:harbor-office:enchanted-forest:medium:003': { origin: [-40, 10, -395], turns: 2 },
  'r1:stable:mountain:small:003': { origin: [-553, 17, 128], turns: 0 },
};
const highlandSites = {
  'r1:bathhouse:enchanted-forest:large:002': { origin: [56, 10, -499], turns: 1 },
  'r1:fishing-lodge:enchanted-forest:large:002': { origin: [56, 10, -491], turns: 3 },
  'r1:fishing-lodge:mountain:medium:002': { origin: [-553, 17, 128], turns: 2 },
  'r1:stable:mountain:large:001': { origin: [-553, 17, 120], turns: 2 },
  'r1:stable:temperate:large:001': { origin: [-73, 9, 76], turns: 3 },
};
const rows = [];
const naturalFixtures = (build, sites) => build().map(overlay => ({
  overlay, ...sites[overlay.original.id], grade: false,
}));
const releasedSites = {
  'r1:harbor-office:temperate:large:002': { origin: [-82, 10, 68], turns: 3, grade: false },
  'r1:stable:desert:large:001': { origin: [731, 9, 7], turns: 1, grade: true },
};
const fixtures = released ? buildReleasedServiceOverlays().map(overlay => ({ overlay, ...releasedSites[overlay.original.id] }))
  : highland ? naturalFixtures(buildWoodlandAndHighlandOverlays, highlandSites)
  : regional ? naturalFixtures(buildRidgeAndWaterOverlays, serviceSites) : [
  { overlay: overlays[0], origin: [361, 11, -130], turns: 1, grade: true },
  { overlay: overlays[1], origin: [-32, 11, -515], turns: 3, grade: false },
];
for (const { overlay, origin, turns, grade } of fixtures) {
  const { original: blueprint } = overlay;
  const version = digest(blueprint);
  const source = auditSource(overlay);
  const site = grade ? gradeHearthTestPad(natural, profile, origin, blueprint.footprint) : { world, grading: null };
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
  scope: released
    ? 'Source bearing, portal geometry and native save replay for a natural land harbor office and a graded desert stable.'
    : highland
    ? 'Source bearing and portal geometry, native collision, and Pack sidecar save replay at five woodland and highland land sites.'
    : regional
    ? 'Source bearing and portal geometry, native collision, and Pack sidecar save replay at four generated land sites.'
    : 'Isolated source bearing and portal checks, native player collision and Pack sidecar save replay. Reedglass uses natural forest bearing terrain. Ochreshade uses a graded desert fixture.',
  profile, nodeVersion: process.versions.node, rows,
};
const reportName = released ? 'last-regional-services-native.json' : highland ? 'woodland-and-highland-services-native.json'
  : regional ? 'ridge-and-water-services-native.json'
  : repair ? 'regional-service-furnishing-repairs-native.json' : 'regional-service-originals-native.json';
const target = new URL('../../docs/building-pool/unified/qualification/' + reportName, import.meta.url);
const contents = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) {
  const stored = JSON.parse(await readFile(target, 'utf8'));
  assert.deepEqual(rows, stored.rows);
  assert.deepEqual(profile, stored.profile);
} else {
  await writeFile(target, contents);
}
for (const row of rows) console.log(`${row.canonicalId}: ${row.replay.reachableFromEntrance} reachable after native save replay`);
