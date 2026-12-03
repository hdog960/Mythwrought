import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { buildCragwickNativeRepair, buildFenwillowNativeRepair, buildRedwashNativeRepair }
  from '../../src/building-pool/unified/trade-native-material-repairs.mjs';
import { buildCragwickNativeTimber, buildFenwillowNativeTimber, buildRedwashNativeTimber }
  from '../../src/building-pool/unified/trade-native-timber.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { UPPER_SECTION_BYTES } from '../../src/world-height-budget.mjs';
import { auditTradeMeshes } from './audit-native-trade-rendering.mjs';
import { replayTradeFixture, replayTradeOnNaturalTerrain } from './native-trade-fixture.mjs';

const digest = blueprint => createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
function recordNativeOverrides({ nativeFootingCells, ...replay }) {
  return { nativeOverrideCells: nativeFootingCells, ...replay };
}

const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
const world = new FourRegionWorld(profile.seed, profile);
const rows = [];
for (const [original, repaired, walk, fixtures, site] of [
  [buildFenwillowNativeRepair(), buildFenwillowNativeTimber(), 697, 7, { origin: [56, 10, -515], turns: 3, fill: 1231 }],
  [buildRedwashNativeRepair(), buildRedwashNativeTimber(), 355, 2, { origin: [349, 12, -35], turns: 1, fill: 973 }],
  [buildCragwickNativeRepair(), buildCragwickNativeTimber(), 673, 1, { origin: [-545, 17, 112], turns: 0, fill: 1127 }],
]) {
  assert.deepEqual(repaired.voxels, original.voxels);
  assert.deepEqual(repaired.routeTargets, original.routeTargets);
  const predecessor = replayTradeFixture(original, 0, { inspectWorld: state => auditTradeMeshes(original, state, true) });
  assert.ok(predecessor.rendering.refusedSections.length > 0, 'The published predecessor must reproduce its renderer refusal');
  const inspectWorld = state => auditTradeMeshes(repaired, state);
  const rotations = [0, 1, 2, 3].map(turns => recordNativeOverrides(replayTradeFixture(repaired, turns, { inspectWorld })));
  assert.ok(rotations.every(row => row.navigation.reachedPositions === walk && row.preservedDoorPairs === 2 &&
    row.pack5Instances === fixtures));
  const natural = replayTradeOnNaturalTerrain(world, profile, repaired, site, walk, inspectWorld);
  assert.equal(natural.replay.pack5Instances, fixtures);
  rows.push({
    ...natural, replay: { version: natural.version, ...recordNativeOverrides(natural.replay) },
    predecessorVersion: digest(original), predecessorUpperRejections: predecessor.rendering, rotations,
  });
}
const report = {
  scope: 'Same-coordinate native timber repairs. Exact generated-site and elevated save replay with native terrain, Pack2, Manual14 and upper Pack5 mesh checks.',
  profile, upperSectionBudgetBytes: UPPER_SECTION_BYTES, rows,
};
const target = new URL('../../docs/building-pool/unified/qualification/trade-native-timber.json', import.meta.url);
const output = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(output, await readFile(target, 'utf8'));
else await writeFile(target, output);
for (const row of rows) console.log(`${row.canonicalId}: exact natural-site and elevated render checks passed`);
