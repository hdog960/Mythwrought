import test from 'node:test';
import assert from 'node:assert/strict';
import { createPack3RuntimeStage } from '../src/builder-assets/pack3-runtime.mjs';
import { validateIndexedTerrainStylePacket } from '../src/indexed-terrain-style-gpu.mjs';
import { composeTerrainMesh } from '../src/terrain-mesh-composition.mjs';
import { VoxelWorld } from '../src/voxel.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { UPPER_SECTION_BYTES, UPPER_STAGE_BYTES, UpperTerrainBudgetExceeded,
  validateUpperSectionGeometry } from '../src/world-height-budget.mjs';

const empty = () => new Float32Array();
const words = view => new Uint32Array(view.buffer, view.byteOffset, view.length);
const stage = () => createPack3RuntimeStage(new VoxelWorld(179),
  { allowIndexed: true, allowRoofInstancing: true });

// Isolate one real Pack 3 suffix from other world meshes. No settlement or
// special per-building budget is registered for the synthetic tile rectangle.
function fixture(count, y) {
  const roof = stage(), section = runtimeSectionForY(y);
  roof.placeMany(Array.from({length: count}, (_, i) => ({
    at: [i % 16, y, i >> 4], asset: 'pack3:023', orientation: 0,
  })));
  assert(roof.chunkNeedsIndex(0, 0, section));
  const suffix = roof.compactChunkMesh(0, 0, section);
  assert(suffix && !suffix.roofInstances);
  const compose = (reuseSurfaceSource, original = empty(), fittings = empty()) =>
    composeTerrainMesh(original, roof, fittings, null, 0, 0, section, null, null, { reuseSurfaceSource });
  return { roof, section, suffix, compose };
}

const measure = ({vertices, indices, styledOpaque}) =>
  validateUpperSectionGeometry(vertices, empty(), indices, null, null, null, styledOpaque);

for (const [count, y, denseBytes, styledBytes] of [[256,25,936960,491520], [160,36,902400,436544]]) {
  test('Pack 3 023 at Y' + y + ' preserves every compact roof word under both inherited caps', () => {
    const { roof, section, suffix, compose } = fixture(count, y);
    const saved = roof.serialize();
    assert.equal(suffix.vertices.byteLength + suffix.indices.byteLength, denseBytes);
    assert(denseBytes > UPPER_SECTION_BYTES && denseBytes * 2 <= UPPER_STAGE_BYTES);
    const output = compose(true), packet = output.styledOpaque;
    assert(packet && !output.roofInstances && !packet.indexRanges);
    assert.equal(output.vertices.length, 0);
    assert.equal(validateIndexedTerrainStylePacket(packet), suffix.vertices.length / 9);
    assert.equal(measure(output), styledBytes);
    assert(styledBytes <= UPPER_SECTION_BYTES && denseBytes + styledBytes <= UPPER_STAGE_BYTES);
    // No expanded style ceiling. Adding one triangle beyond remaining room must fail.
    const excess = new Float32Array(27 * (Math.floor((UPPER_SECTION_BYTES - styledBytes) / 108) + 1));
    assert.throws(() => validateUpperSectionGeometry(output.vertices, excess, output.indices,
      undefined, undefined, false, packet), e => e instanceof UpperTerrainBudgetExceeded &&
      e.renderBudget?.cap === 884736 && e.renderBudget.bytes === styledBytes + excess.byteLength);

    // Read both texels exactly as the stock terrain shader does. Compare bit
    // patterns, including signed zero, for XYZ, RGB, UV and the material ID.
    const dense = words(suffix.vertices), pos = words(packet.positions), tex = words(packet.texels);
    assert.deepEqual(output.indices, suffix.indices);
    for (let i = 0; i < packet.styleIds.length; ++i) {
      for (let j = 0; j < 3; ++j) assert.equal(pos[i*3 + j], dense[i*9 + j]);
      for (let j = 0; j < 6; ++j) assert.equal(tex[packet.styleIds[i]*8 + j], dense[i*9 + 3 + j]);
    }
    assert.equal(roof.serialize(), saved);
    const fresh = stage();
    fresh.restore(saved);
    assert.deepEqual(fresh.compactChunkMesh(0, 0, section), suffix);
  });
}

test('a fitting upper suffix and a ground suffix keep their ordinary dense streams', () => {
  for (const [count, y] of [[241,25], [256,18]]) {
    const { compose, suffix } = fixture(count, y), result = compose(true);
    assert.equal(result.styledOpaque, undefined);
    assert.deepEqual(result.vertices, suffix.vertices);
    assert.deepEqual(result.indices, suffix.indices);
    if (y === 25) assert.equal(measure(result), 882060);
  }
});

test('unowned and aliased terrain cannot use the compact upper style fallback', () => {
  const { compose } = fixture(256, 25);
  const shared = empty();
  for (const result of [compose(false), compose(true, shared, shared)]) {
    assert.equal(result.styledOpaque, undefined);
    assert.throws(() => measure(result), e => e instanceof UpperTerrainBudgetExceeded &&
      e.renderBudget?.phase === 'section-resident' && e.renderBudget.bytes === 936960 &&
      e.renderBudget.cap === 884736);
  }
});

test('the compact roof fallback excludes fittings, furniture and transparent companions', () => {
  const { roof, section, suffix } = fixture(256, 25);
  const triangle = suffix.vertices.slice(0, 27);
  const assemble = (fittings, furniture, retainedTransparent) =>
    composeTerrainMesh(empty(), roof, fittings, furniture, 0, 0, section, null, null,
      { reuseSurfaceSource: true, retainedTransparent });
  for (const result of [assemble(triangle, null), assemble(empty(), triangle), assemble(empty(), null, triangle)]) {
    assert.equal(result.styledOpaque, undefined);
    assert.throws(() => measure(result), UpperTerrainBudgetExceeded);
  }
});
