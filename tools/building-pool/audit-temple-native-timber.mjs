import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { buildFrostbloomSanctuary, buildSunshaleFiveLamps } from '../../src/building-pool/unified/temple-sanctuary-originals.mjs';
import { buildFrostbloomNativeTimber, buildSunshaleNativeTimber } from '../../src/building-pool/unified/temple-native-timber.mjs';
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
for (const [original, repaired, walk, site] of [
  [buildSunshaleFiveLamps(), buildSunshaleNativeTimber(), 542, { origin: [349, 12, -43], turns: 1, fill: 1611 }],
  [buildFrostbloomSanctuary(), buildFrostbloomNativeTimber(), 546, { origin: [-162, 11, 626], turns: 0, fill: 1514 }],
]) {
  assert.deepEqual(repaired.voxels, original.voxels);
  assert.deepEqual(repaired.routeTargets, original.routeTargets);
  const predecessor = replayTradeFixture(original, 0, { inspectWorld: state => auditTradeMeshes(original, state, true) });
  assert.ok(predecessor.rendering.refusedSections.length > 0, 'The published predecessor must reproduce its renderer refusal');
  const inspectWorld = state => auditTradeMeshes(repaired, state);
  const rotations = [0, 1, 2, 3].map(turns => recordNativeOverrides(replayTradeFixture(repaired, turns, { inspectWorld })));
  assert.ok(rotations.every(row => row.navigation.reachedPositions === walk && row.preservedDoorPairs === 2));
  const natural = replayTradeOnNaturalTerrain(world, profile, repaired, site, walk, inspectWorld);
  rows.push({
    ...natural, replay: { version: natural.version, ...recordNativeOverrides(natural.replay) },
    predecessorVersion: digest(original), predecessorUpperRejections: predecessor.rendering, rotations,
  });
}
const report = {
  scope: 'Same-coordinate native timber repairs. Exact generated-site and elevated fixture replay with opaque and transparent mesh checks.',
  profile, upperSectionBudgetBytes: UPPER_SECTION_BYTES, rows,
};
const target = new URL('../../docs/building-pool/unified/qualification/temple-native-timber.json', import.meta.url);
const output = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(output, await readFile(target, 'utf8'));
else await writeFile(target, output);
for (const row of rows) console.log(`${row.canonicalId}: exact natural-site and elevated render checks passed`);
