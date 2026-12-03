import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { auditHearthsLintels, hearthsDeckDistances } from '../../src/building-pool/builder-b-hearths/session09-support.mjs';
import { buildBrumewickSnowHouseDoorOverlay, buildSiltarchLanternInnDoorOverlay } from '../../src/building-pool/unified/housing-hospitality-originals.mjs';
import { buildRegionalSmallHouseOverlays } from '../../src/building-pool/unified/regional-small-houses.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { gradeHearthTestPad, planHearthTerrain, replayHearthFixture, stageHearthFoundation } from './native-hearth-fixture.mjs';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
const world = new FourRegionWorld(profile.seed, profile);
const baseline = world.save();
const rows = [];
const regional = process.argv.includes('--regional-houses');
const regionalSites = {
  desert: { origin: [353, 12, -43], turns: 3 },
  'enchanted-forest': { origin: [-32, 11, -511], turns: 3 },
  mountain: { origin: [-545, 17, 128], turns: 0 },
  temperate: { origin: [91, 11, 36], turns: 0 },
};

const fixtures = regional ? buildRegionalSmallHouseOverlays().map(overlay => ({
  overlay, ...regionalSites[overlay.original.biome], graded: false,
})) : [
  { overlay: buildBrumewickSnowHouseDoorOverlay(), origin: [-162, 11, 626], turns: 0, graded: false },
  { overlay: buildSiltarchLanternInnDoorOverlay(), origin: [361, 11, -130], turns: 1, graded: true },
];
for (const { overlay, origin, turns, graded } of fixtures) {
  const { original, staticPlacements, doors } = overlay;
  const version = digest(original);
  const solid = new Set(staticPlacements.filter(cell => cell.occupancy.kind === 'full-cell').map(cell => cell.at.join(',')));
  const roof = staticPlacements.filter(cell => cell.role === 'roof');
  for (const { at: [x, y, z] } of roof) {
    for (let lower = 4; lower < y; lower++) {
      assert.ok(solid.has([x, lower, z].join(',')), `Roof backing missing at ${x},${lower},${z}`);
    }
  }
  const { max, beyond5, deck } = hearthsDeckDistances(staticPlacements);
  assert.equal(deck, roof.length);
  assert.equal(beyond5, 0, `${original.id} contains unsupported deck distances`);
  const lintels = auditHearthsLintels(overlay);
  assert.ok(lintels.every(row => row.lintel && row.left && row.right));
  const { exteriorNotches, outdoorCourtyard } = original.architecturalIdentity;
  const contains = ([x0, z0, x1, z1], x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  for (const { at: [x, y, z] } of staticPlacements) {
    assert.ok(exteriorNotches.every(rect => !contains(rect, x, z)));
    if (outdoorCourtyard && contains(outdoorCourtyard, x, z)) assert.equal(y, 0);
  }
  for (const room of original.rooms) {
    assert.ok(original.walkable.some(at => at.every((value, axis) => value >= room.min[axis] && value < room.max[axis])));
  }
  const site = graded ? gradeHearthTestPad(baseline, profile, origin, original.footprint) : { world, grading: null };
  const before = site.world.save();
  const { plan, contactColumns, approach } = planHearthTerrain(site.world, original, {
    sourceVersion: version, origin, turns, maxFoundationCells: 3000,
  });
  const replay = replayHearthFixture(stageHearthFoundation(before, profile, plan), profile, overlay, plan);
  assert.equal(replay.reachableFromEntrance, original.walkable.length);
  assert.equal(replay.preservedDoorPairs, doors.length);
  assert.equal(replay.blockedRouteEdges, 0);
  assert.deepEqual(site.world.save(), before);
  rows.push({
    canonicalId: original.id, version, cells: original.placements.length, rooms: original.rooms.length,
    roofContacts: roof.length, maxBearingDistance: max, supportedLintels: lintels.length,
    naturalTerrain: !graded, grading: site.grading, origin, turns, contactColumns,
    entrance: plan.entrances[0], foundationFillVoxels: plan.foundationCells, roadApproach: approach, replay,
  });
}
assert.deepEqual(world.save(), baseline);
const target = new URL(regional
  ? '../../docs/building-pool/unified/qualification/regional-small-houses-native.json'
  : '../../docs/building-pool/unified/qualification/housing-hospitality-originals-native.json', import.meta.url);
const report = { scope: regional
  ? 'Bearing, natural terrain placement and saved native collision replay for four provisional regional houses.'
  : 'Standalone bearing, isolated generated-terrain placement and native saved collision replay for two provisional Roadmap 1A originals.',
  profile, rows };
const contents = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(contents, await readFile(target, 'utf8'));
else await writeFile(target, contents);
for (const row of rows) console.log(`${row.canonicalId}: ${row.replay.reachableFromEntrance} reachable after native save replay`);
