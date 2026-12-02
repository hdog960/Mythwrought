import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { buildFrostbloomSanctuary, buildSunshaleFiveLamps } from '../../src/building-pool/unified/temple-sanctuary-originals.mjs';
import { buildFrostbloomNativeTimber, buildSunshaleNativeTimber } from '../../src/building-pool/unified/temple-native-timber.mjs';
import { meshManual14Chunk } from '../../src/builder-assets/manual14-mesh.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { CHUNK_SIZE, meshChunk } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { UPPER_SECTION_BYTES } from '../../src/world-height-budget.mjs';
import { replayTradeFixture, replayTradeOnNaturalTerrain } from './native-trade-fixture.mjs';

const digest = blueprint => createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
const bytes = buffer => Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength);
function triangleSet(buffer) {
  const raw = bytes(buffer);
  const size = 27 * Float32Array.BYTES_PER_ELEMENT;
  assert.equal(raw.length % size, 0);
  const triangles = [];
  for (let start = 0; start < raw.length; start += size) triangles.push(raw.subarray(start, start + size).toString('hex'));
  return triangles.sort();
}

function auditMeshes(blueprint, { before, after, origin, orient }, recordBudgetRefusal = false) {
  const sections = new Map();
  for (const { x, y, z } of blueprint.voxels) {
    const [wx, wy, wz] = orient([x, y, z]);
    const item = [Math.floor(wx / CHUNK_SIZE), Math.floor(wz / CHUNK_SIZE), runtimeSectionForY(wy)];
    sections.set(runtimeMeshKey(...item), item);
  }
  const refusedSections = [];
  let maximumGroundBytes = 0;
  let maximumUpperBytes = 0;
  for (const [key, item] of sections) {
    let mesh;
    try {
      mesh = meshChunk(after, ...item);
    } catch (error) {
      if (!recordBudgetRefusal || error.message !== 'Upper mesh exceeds original staging budget') throw error;
      refusedSections.push(key);
      continue;
    }
    const fixtures = meshManual14Chunk(after.manual14Layer, ...item);
    const water = pack2WaterSectionVertices(after, ...item);
    if (!recordBudgetRefusal) {
      assert.ok(bytes(mesh).equals(bytes(meshChunk(before, ...item))), key);
      assert.ok(bytes(water).equals(bytes(pack2WaterSectionVertices(before, ...item))), key);
      const prior = meshManual14Chunk(before.manual14Layer, ...item);
      // Manual fixture order can change after restore. The opaque and
      // transparent triangle sets preserve exact geometry and material data.
      assert.deepEqual(triangleSet(fixtures.opaque), triangleSet(prior.opaque), key);
      assert.deepEqual(triangleSet(fixtures.transparent), triangleSet(prior.transparent), key);
    }
    const total = mesh.byteLength + water.byteLength + fixtures.opaque.byteLength + fixtures.transparent.byteLength;
    if (item[2] > 0) {
      if (total > UPPER_SECTION_BYTES && recordBudgetRefusal) refusedSections.push(key);
      else assert.ok(total <= UPPER_SECTION_BYTES, `Section ${key} exceeds the upper mesh budget`);
      maximumUpperBytes = Math.max(maximumUpperBytes, total);
    } else maximumGroundBytes = Math.max(maximumGroundBytes, total);
  }
  return { origin, checkedSections: sections.size, maximumGroundBytes, maximumUpperBytes, refusedSections };
}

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
  const predecessor = replayTradeFixture(original, 0, { inspectWorld: state => auditMeshes(original, state, true) });
  assert.ok(predecessor.rendering.refusedSections.length > 0, 'The published predecessor must reproduce its renderer refusal');
  const inspectWorld = state => auditMeshes(repaired, state);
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
