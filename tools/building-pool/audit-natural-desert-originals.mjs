import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { buildSiltarchLanternInnDoorOverlay } from '../../src/building-pool/unified/housing-hospitality-originals.mjs';
import { buildOchreshadeFurnishingRepairOverlay } from '../../src/building-pool/unified/regional-service-furnishing-repairs.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { planHearthTerrain, replayHearthFixture, stageHearthFoundation } from './native-hearth-fixture.mjs';

const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
const world = new FourRegionWorld(profile.seed, profile);
const baseline = world.save();
const rows = [];
for (const { build, origin, turns, expectedFill } of [
  { build: buildOchreshadeFurnishingRepairOverlay, origin: [613, 11, 48], turns: 1, expectedFill: 1768 },
  { build: buildSiltarchLanternInnDoorOverlay, origin: [341, 12, -32], turns: 0, expectedFill: 2350 },
]) {
  const overlay = build();
  const blueprint = overlay.original;
  const sourceVersion = createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
  const { plan, contactColumns, approach } = planHearthTerrain(world, blueprint, {
    sourceVersion, origin, turns, maxFoundationCells: 3000,
  });
  assert.equal(plan.foundationCells, expectedFill);
  assert.equal(baseline.edits.length, 0);
  assert.equal(approach.length, 5);
  const staged = stageHearthFoundation(baseline, profile, plan);
  const replay = replayHearthFixture(staged, profile, overlay, plan);
  assert.equal(replay.reachableFromEntrance, blueprint.walkable.length);
  assert.equal(replay.preservedDoorPairs, overlay.doors.length);
  assert.equal(replay.blockedRouteEdges, 0);
  assert.deepEqual(world.save(), baseline);
  rows.push({
    canonicalId: blueprint.id, version: sourceVersion,
    origin, turns, footprint: blueprint.footprint, contactColumns, foundationCells: plan.foundationCells,
    maximumActualDepth: Math.max(...plan.foundation.map(column => column.toYExclusive - column.fromY)),
    entrance: plan.entrances[0], roadApproach: approach, replay,
  });
}
const evidence = {
  scope: 'Isolated natural V6 desert terrain, fill-only support and saved native collision. Both fixtures start with zero prior world edits.',
  profile, rows,
};
const target = new URL('../../docs/building-pool/unified/qualification/natural-desert-originals.json', import.meta.url);
const text = JSON.stringify(evidence, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(text, await readFile(target, 'utf8'));
else await writeFile(target, text);
for (const row of rows) console.log(`${row.canonicalId}: ${row.replay.reachableFromEntrance} reachable on generated desert terrain after save restore`);
