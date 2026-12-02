import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { buildReedglassFurnishingRepairOverlay } from '../../src/building-pool/unified/regional-service-furnishing-repairs.mjs';
import { WORLD_MAX_Y } from '../../src/depth.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';
import { planHearthTerrain, replayHearthFixture, stageHearthFoundation } from './native-hearth-fixture.mjs';

const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
const world = new FourRegionWorld(profile.seed, profile);
const baseline = world.save();
const overlay = buildReedglassFurnishingRepairOverlay();
const blueprint = overlay.original;
const version = createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
const origin = [-32, 11, -515];
const turns = 3;
const { plan, approach } = planHearthTerrain(world, blueprint, { sourceVersion: version, origin, turns, maxFoundationCells: 3000 });
const staged = stageHearthFoundation(baseline, profile, plan);
const { bounds: [quayLeft, , quayRight, quayEdge] } = blueprint.architecturalIdentity.uncovered.find(area => area.name === 'open quay');
const walkable = new Set(blueprint.walkable.map(at => at.join(',')));
const boardingWidth = [];
for (let x = quayLeft; x <= quayRight; x++) {
  if (walkable.has([x, 1, quayEdge].join(','))) boardingWidth.push(x);
}
assert.deepEqual(boardingWidth, [18, 19, 20, 21, 22, 23, 24]);
assert.equal(quayEdge, blueprint.footprint.depth - 1);

const water = [];
const channelDepth = 8;
const localWaterLevels = [-3, -2, -1];
for (const x of boardingWidth) {
  for (let offset = 1; offset <= channelDepth; offset++) {
    const z = quayEdge + offset;
    // The generated terrain fixture faces west. The quay is its eastern edge.
    const wx = origin[0] + z;
    const wz = origin[2] + blueprint.footprint.width - 1 - x;
    for (let y = origin[1] + localWaterLevels[0]; y <= WORLD_MAX_Y; y++) {
      assert.equal(staged.get(wx, y, wz), BLOCK.AIR, 'The fixture channel must fit within the natural basin');
    }
    const bedY = origin[1] + localWaterLevels[0] - 1;
    assert.equal(collides(staged, wx + .5, bedY + .9, wz + .5), true, 'The channel bed must bear directly on terrain');
    for (const y of localWaterLevels) water.push([x, y, z]);
  }
}
assert.equal(water.length, boardingWidth.length * channelDepth * localWaterLevels.length);
assert.equal(staged.save().edits.length, plan.foundationCells);
const native = replayHearthFixture(staged, profile, overlay, plan, water);
assert.equal(native.preservedDoorPairs, overlay.doors.length);
assert.equal(native.reachableFromEntrance, blueprint.walkable.length);
assert.equal(native.pack2Cells, 2 * overlay.doors.length + water.length);
assert.equal(native.pack5Instances, 1);
assert.equal(native.blockedRouteEdges, 0);
assert.deepEqual(world.save(), baseline);

const report = {
  scope: 'Isolated quay fit on generated V6 forest bearing terrain. Temporary Pack2 water fills a naturally empty basin with no terrain cuts.',
  profile, canonicalId: blueprint.id, version, origin, turns, foundationFill: plan.foundationCells,
  landApproach: approach, quayEdge, boardingWidth, channelDepth, waterDepth: localWaterLevels.length,
  waterCells: water.length, bearingBedColumns: boardingWidth.length * channelDepth, replay: native,
  remaining: ['Natural forest shoreline', 'Boat and cargo behavior', 'Live streaming and visual acceptance'],
};
const target = new URL('../../docs/building-pool/unified/qualification/reedglass-quay-fit.json', import.meta.url);
const content = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(content, await readFile(target, 'utf8'));
else await writeFile(target, content);
console.log(`Reedglass reloaded a ${boardingWidth.length}-cell quay face, ${water.length} water cells and ${native.reachableFromEntrance} reachable standing positions.`);
