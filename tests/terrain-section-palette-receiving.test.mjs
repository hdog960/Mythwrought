import assert from 'node:assert/strict';
import test from 'node:test';
import { composeTerrainMesh } from '../src/terrain-mesh-composition.mjs';
import { encodeUpperSectionPalette, upperSectionPaletteBudget, upperSectionPaletteUploadInfo } from '../src/terrain-section-palette.mjs';
import { admitUpperGpuBatch, createUpperBatchBuilder, terrainGpuChunkBytes, UPPER_RESIDENT_BYTES, UPPER_SECTION_BYTES, UPPER_STAGE_BYTES,
  upperGpuStats, UpperTerrainBudgetExceeded, validateUpperSectionGeometry } from '../src/world-height-budget.mjs';
import { createVeilreachNearbyTerrain } from '../src/veilreach/nearby-terrain.mjs';
import { veilreachUploadedBounds } from '../src/veilreach/native-volume-frustum.mjs';
import { veilreachHostPhysicalOwners } from '../src/veilreach/native-volume-host.mjs';

const empty = new Float32Array();
const roof = { chunkNeedsIndex: () => true, compactChunkMesh: () => null, chunkMesh: () => empty };
const largeSource = new Float32Array(24000 * 9);
for (let vertex = 0; vertex < 24000; vertex++) largeSource[vertex * 9] = vertex;

function compose(paletteCompanionBytes, palettePriorStagingBytes) {
  return composeTerrainMesh(largeSource, roof, empty, null, 0, 0, 1, null, null,
    { paletteCompanionBytes, palettePriorStagingBytes });
}

test('palette section accounts for companion GPU residency and keeps backing allocation under the CPU cap', () => {
  const water = new Float32Array(27);
  const { sectionPalette } = compose(water.byteLength, 0);
  const stats = upperSectionPaletteBudget(sectionPalette);
  const registered = { count: 0, waterCount: water.length / 9, sectionPalette: { stats }, section: 1 };
  assert.equal(terrainGpuChunkBytes(registered), stats.uploadBytes + water.byteLength);
  assert.deepEqual(upperGpuStats(new Map([['sky:0,1,0', registered]])), {
    bytes: stats.uploadBytes + water.byteLength, owners: 1,
  });
  assert.equal(validateUpperSectionGeometry(empty, water, null, null, null, sectionPalette), stats.uploadBytes + water.byteLength);
  assert.throws(() => validateUpperSectionGeometry(water, empty, null, null, null, sectionPalette), /complete opaque upper section/);
  assert.throws(() => validateUpperSectionGeometry(empty, empty, null, null, null, { ...sectionPalette }), /direct upper terrain palette/);
  const oversizedBacking = new Float32Array((UPPER_STAGE_BYTES - stats.stagingBytes) / 4 + water.length).subarray(0, water.length);
  assert.throws(() => validateUpperSectionGeometry(empty, oversizedBacking, null, null, null, sectionPalette), UpperTerrainBudgetExceeded);

  // Budgeting uses authenticated dimensions, and upload still rejects changed element data.
  sectionPalette.elements[0] = 0xffff;
  assert.equal(upperSectionPaletteBudget(sectionPalette), stats);
  assert.throws(() => upperSectionPaletteUploadInfo(sectionPalette), /invalid element/);
});

test('reservations include the actual retained backing of earlier batch members before palette composition', () => {
  const { sectionPalette } = compose(0, 0);
  const remaining = UPPER_STAGE_BYTES - sectionPalette.stats.stagingBytes;
  assert.equal(compose(0, remaining).sectionPalette.stats.stagingBytes, sectionPalette.stats.stagingBytes);
  assert.throws(() => compose(0, remaining + 1), UpperTerrainBudgetExceeded);

  const vertices = new Float32Array(Math.floor(remaining / 4) + 1).subarray(0, 27);
  const first = { key: 'sky:0,1,0', section: 1, vertices, water: empty };
  const second = { key: 'sky:1,1,0', section: 1, vertices: empty, water: empty, sectionPalette };
  const builder = createUpperBatchBuilder(() => true);
  builder.add(first);
  assert.equal(builder.staged, vertices.byteLength);
  assert.equal(builder.priorBytes, vertices.buffer.byteLength);
  assert.throws(() => builder.add(second), UpperTerrainBudgetExceeded);
  assert.deepEqual(builder.finish(), [first]);
  assert.throws(() => admitUpperGpuBatch(new Map(), [first, second]), UpperTerrainBudgetExceeded);

  const skipped = createUpperBatchBuilder(key => key === second.key);
  skipped.add(first);
  assert.equal(skipped.priorBytes, 0);
  skipped.add(second);
  assert.equal(skipped.staged, sectionPalette.stats.uploadBytes);
  assert.deepEqual(admitUpperGpuBatch(new Map(), skipped.finish()), { bytes: skipped.staged,
    owners: 1, staged: skipped.staged, peak: skipped.staged });
});

test('small unchanged terrain still uses the stock layout and retains no palette ownership', () => {
  const oneTriangle = new Float32Array(27);
  const ordinary = composeTerrainMesh(oneTriangle, roof, empty, null, 0, 0, 1, null, null, { paletteCompanionBytes: 0 });
  assert.equal(ordinary.indices.length, 3);
  assert.equal(ordinary.sectionPalette, undefined);
  const { stats } = encodeUpperSectionPalette([oneTriangle]);
  assert.ok(stats.stagingBytes < UPPER_STAGE_BYTES);
});

test('the nearby renderer retains a palette-only physical owner and protects it through a failed neighbor upload', () => {
  const key = 'sky:2,2,0', neighbor = 'sky:2,1,0';
  const source = new Float32Array(27);
  source.set([32, 35, 32], 0);
  source.set([36, 38, 32], 9);
  source.set([32, 35, 35], 18);
  const sectionPalette = encodeUpperSectionPalette([source]);
  const bounds = veilreachUploadedBounds(new Float32Array(sectionPalette.rows.buffer), 6);
  assert.deepEqual(bounds, [32, 35, 32, 36, 38, 35]);
  let neighborWanted = false;
  const world = { base: { upperSourceProfile: true,
    skyIslandSectionMask: (x, z) => x === 2 && (z === 2 || z === 1 && neighborWanted) ? 1 : 0 },
    upperNaturalOccupied: () => false, get: () => 0 };
  const player = { x: 35, feet: 35, z: 8 };
  const camera = { eye: [35, 36.5, 8], forward: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0], aspect: 1.8, tan: .7 };
  let disposals = 0, uploads = 0, lost = false;
  const owner = { stats: sectionPalette.stats, bounds, dispose: () => { disposals++; } };
  const physical = { x: 2, z: 2, section: 1, count: 0, waterCount: 0, sectionPalette: owner };
  const chunks = new Map([[key, physical]]);
  assert.deepEqual([...veilreachHostPhysicalOwners(world, chunks)], [key]);
  const renderer = createVeilreachNearbyTerrain({ isContextLost: () => lost }, { uploadSectionPalette() {
    uploads++;
    throw Error('Injected nearby palette upload failure');
  } });
  function* prepare() { return { vertices: empty, water: empty, sectionPalette }; }
  renderer.step(world, player, camera, chunks, prepare, performance.now());
  assert.equal(renderer.retain(key, physical), true);
  chunks.delete(key);
  // Leave room for exactly one nearby owner, so successful admission would retire the older one.
  const count = UPPER_SECTION_BYTES / 36, reserve = Math.ceil(sectionPalette.stats.uploadBytes / 36);
  for (let owner = 0; owner < 8; owner++)
    chunks.set(`sky:40,${owner},0`, { section: 1, count: count - (owner === 7 ? reserve : 0), waterCount: 0 });
  const remaining = UPPER_RESIDENT_BYTES - upperGpuStats(chunks).bytes;
  assert.ok(remaining >= sectionPalette.stats.uploadBytes && remaining < sectionPalette.stats.uploadBytes * 2);
  neighborWanted = true;
  renderer.invalidate([neighbor]);
  renderer.step(world, player, camera, chunks, prepare, performance.now());
  assert.deepEqual(renderer.stats().lastFailure, { key: neighbor, reason: 'Injected nearby palette upload failure' });
  assert.equal(uploads, 1);
  assert.equal(renderer.entries.get(key).sectionPalette, owner);
  assert.equal(renderer.entries.get(key).opaque, null);
  assert.equal(renderer.stats().bytes, sectionPalette.stats.uploadBytes);
  assert.equal(disposals, 0);
  renderer.remove(key);
  renderer.remove(key);
  assert.equal(disposals, 1);
  assert.equal(renderer.retain(key, { ...physical, sectionPalette: { ...owner } }), true);
  lost = true;
  renderer.clear();
  assert.equal(renderer.stats().owners, 0);
  assert.equal(disposals, 1);
});
