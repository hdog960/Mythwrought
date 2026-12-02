import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { auditHearthsLintels } from '../../src/building-pool/builder-b-hearths/session09-support.mjs';
import { buildRimebankNetLodgeDoorOverlay } from '../../src/building-pool/unified/rimebank-net-lodge.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { planHearthTerrain, replayHearthFixture, stageHearthFoundation } from './native-hearth-fixture.mjs';

const overlay = buildRimebankNetLodgeDoorOverlay();
const blueprint = overlay.original;
const occupied = new Map(blueprint.placements.map(cell => [cell.at.join(','), cell]));
const roof = new Map(blueprint.placements.filter(cell => cell.role === 'roof')
  .map(({ at: [x, y, z] }) => [[x, z].join(','), y]));
const solid = (x, y, z) => occupied.get([x, y, z].join(','))?.occupancy.kind === 'full-cell';
const distance = new Map();
const roofQueue = [];
for (const [column, roofY] of roof) {
  const [x, z] = column.split(',').map(Number);
  assert.equal(solid(x, roofY - 1, z), true, `Unsupported immediate roof contact at ${column}`);
  if (Array.from({ length: roofY + 1 }, (_, y) => solid(x, y, z)).every(Boolean)) {
    roofQueue.push([x, z]);
    distance.set(column, 0);
  }
}
const groundedRoofColumns = roofQueue.length;
for (let index = 0; index < roofQueue.length; index++) {
  const [x, z] = roofQueue[index];
  const column = [x, z].join(',');
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const neighbor = [x + dx, z + dz];
    const key = neighbor.join(',');
    if (!roof.has(key)) continue;
    const seam = Math.min(roof.get(column), roof.get(key));
    assert.equal(solid(x, seam, z) && solid(neighbor[0], seam, neighbor[1]), true, `Roof seam gap at ${key}`);
    if (distance.has(key)) continue;
    distance.set(key, distance.get(column) + 1);
    roofQueue.push(neighbor);
  }
}
assert.equal(distance.size, roof.size);
const maxBearingDistance = Math.max(...distance.values());
assert.ok(maxBearingDistance <= 5, `Roof span diagnostic exceeded five cells: ${maxBearingDistance}`);
const lintels = auditHearthsLintels(overlay);
assert.ok(lintels.every(({ lintel, left, right }) => lintel && left && right));
const [x0, z0, x1, z1] = blueprint.architecturalIdentity.openSnowCourt;
assert.ok(blueprint.placements.every(({ at: [x, , z] }) => x < x0 || x > x1 || z < z0 || z > z1));

const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
const world = new FourRegionWorld(profile.seed, profile);
const baseline = world.save();
const origin = [-190, 10, 610];
const turns = 1;
const { plan, contactColumns, approach } = planHearthTerrain(world, blueprint, {
  sourceVersion: 'rimebank-native-fixture', origin, turns, maxFoundationCells: 3000,
});
assert.equal(plan.foundationCells, 2687);
const staged = stageHearthFoundation(baseline, profile, plan);
const replay = replayHearthFixture(staged, profile, overlay, plan);
assert.equal(replay.reachableFromEntrance, 982);
assert.equal(replay.preservedDoorPairs, 7);
assert.deepEqual(world.save(), baseline);
const output = {
  scope: 'Source geometry and isolated native replay on generated V6 snow terrain. The bearing distance measures contiguous cell geometry.',
  canonicalId: blueprint.id, cells: blueprint.placements.length, rooms: blueprint.rooms.length,
  roof: { deckCells: roof.size, groundedRoofColumns, maxBearingDistance, supportedLintels: lintels.length },
  profile, origin, turns, contactColumns, fillVoxels: plan.foundationCells, entrances: plan.entrances,
  naturalRoadApproach: approach, nativeSuccessor: replay,
};
const target = new URL('../../docs/building-pool/unified/qualification/rimebank-native-audit.json', import.meta.url);
const contents = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(contents, await readFile(target, 'utf8'));
else await writeFile(target, contents);
console.log(`Rimebank reached ${replay.reachableFromEntrance} standing positions after real native sidecar replay.`);
