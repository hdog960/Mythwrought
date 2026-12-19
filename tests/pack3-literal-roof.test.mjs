import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createPack3RuntimeStage, meshPack3PhysicalAsset, pack3CompactAssetBudget, pack3HasFullRoofUnderlay,
  PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, PACK3_RUNTIME_EXPANDED_INPUT_LIMIT, PACK3_RUNTIME_INDEX_INPUT_LIMIT } from '../src/builder-assets/pack3-runtime.mjs';
import { compactPack3LiteralSurface, compactPack3Surface, COMPACT_PACK3_ROOF_MATERIAL, PACK3_LITERAL_ROOF_TAG,
  PACK3_LITERAL_ROOF_CODE_SCALE } from '../src/builder-assets/pack3-roof-compaction.mjs';
import { removeHiddenRoofUnderlayFaces, touchingRoofUnderlays } from '../src/builder-assets/pack3-roof-contact.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { indexedRoofFixtures, literalRoofMaterialFixtures, readOriginalRoof } from './helpers/pack3-indexed-roof-fixtures.mjs';

const lowerRoofDigest = 'f91c8fe4dd97e4d924dc629fa7c8af01084df76de213ddb8adacf9e248d7737a';
const originalSourceDigest = 'cc7993847b30b168ff5da59768dc57d0af19ffcbbbc867c67dc4715fad8d9943';
const isLiteral = tag => tag >= COMPACT_PACK3_ROOF_MATERIAL + PACK3_LITERAL_ROOF_TAG;
const budget = (vertices, indices) => ({ vertices: vertices.length / 9, indices: indices.length,
  bytes: vertices.byteLength + indices.byteLength });
const asBytes = values => Buffer.from(values.buffer, values.byteOffset, values.byteLength);
const world = { seed: 179, edits: new Map(), get: () => 0 };

function verifySourceVertices(source, mesh) {
  const { vertices, indices } = mesh;
  assert.equal(indices.length * 9, source.length);
  for (const [index, packed] of indices.entries()) {
    const point = packed * 9, first = index * 9;
    const anchor = indices[index + 2 - index % 3] * 9;
    const material = vertices[point + 8];
    assert.ok(isLiteral(material) && Math.floor(material + .001) === COMPACT_PACK3_ROOF_MATERIAL);
    const bits = (material - COMPACT_PACK3_ROOF_MATERIAL - PACK3_LITERAL_ROOF_TAG) * PACK3_LITERAL_ROOF_CODE_SCALE;
    assert.ok(Number.isInteger(bits) && bits >= 0 && bits < 64);
    for (let axis = 0; axis < 3; axis++) {
      assert.equal(vertices[point + axis], source[first + axis]);
      assert.equal(vertices[anchor + 3 + axis], source[first + 3 + axis]);
    }
    for (let axis = 0; axis < 2; axis++) {
      const channel = vertices[anchor + 6 + axis];
      assert.ok(Number.isInteger(channel) && channel >= 0 && channel < 12);
      const endpoint = ((bits >> (channel >> 1)) & 1) ^ (channel & 1);
      assert.equal(endpoint, source[first + 6 + axis]);
    }
    assert.equal(source[first + 8], 3);
  }
}

function expandedRoof(entries, inputCount, masks) {
  const source = new Float32Array(inputCount * 9);
  let offset = 0;
  for (const entry of entries) {
    const { asset, yaw, at, authoredRoof } = entry;
    const mesh = meshPack3PhysicalAsset(asset, yaw, authoredRoof);
    const visible = masks?.has(entry) ? removeHiddenRoofUnderlayFaces(mesh.vertices, masks.get(entry)) : mesh.vertices;
    source.set(visible, offset);
    for (let index = 0; index < visible.length; index += 9) {
      for (let axis = 0; axis < 3; axis++) source[offset + index + axis] += at[axis];
    }
    offset += visible.length;
  }
  assert.equal(offset, source.length);
  return source;
}

test('256 original roof orientations and contact masks keep exact ordered triangles and literal UVs', () => {
  const lower = createHash('sha256');
  const fields = ['raw', 'vertices', 'bytes'];
  const removal = fields.map(() => Infinity), exposure = fields.map(() => 0);
  for (const asset of ['pack3:023', 'pack3:024', 'pack3:025', 'pack3:026']) {
    for (const yaw of [0, 1, 2, 3]) {
      for (let mask = 0; mask < 16; mask++) {
        const source = removeHiddenRoofUnderlayFaces(meshPack3PhysicalAsset(asset, yaw, true).vertices, mask);
        const literal = compactPack3LiteralSurface(source), current = compactPack3Surface(source);
        verifySourceVertices(source, literal);
        lower.update(asBytes(current.vertices)).update(asBytes(current.indices));
        for (const useLiteral of [false, true]) {
          const measured = pack3CompactAssetBudget(asset, yaw, true, mask, useLiteral);
          for (const [index, field] of fields.entries()) removal[index] = Math.min(removal[index], measured[field]);
          for (const side of [1, 2, 4, 8].filter(side => mask & side)) {
            const exposed = pack3CompactAssetBudget(asset, yaw, true, mask & ~side, useLiteral);
            for (const [index, field] of fields.entries()) exposure[index] = Math.max(exposure[index], exposed[field] - measured[field]);
          }
        }
        // Bound any roof-only section by the worst allowed per-input ratios.
        const cost = budget(literal.vertices, literal.indices);
        assert.ok(cost.vertices * PACK3_RUNTIME_EXPANDED_INPUT_LIMIT <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT * cost.indices);
        assert.ok(cost.bytes * PACK3_RUNTIME_EXPANDED_INPUT_LIMIT <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT * 36 * cost.indices);
      }
    }
  }
  assert.equal(lower.digest('hex'), lowerRoofDigest);
  // Removing one tile can expose one original side in each of four neighbors.
  assert.ok(removal.every((removed, index) => removed > exposure[index] * 4));
});

test('nine exact fixture sections fit the original literal roof vertex, byte and input limits', async () => {
  const expected = {
    'snow-small': [5992, 15456, 246624],
    'snow-medium': [6420, 16560, 264240],
    'snow-large-mixed': [7104, 16200, 288144],
    'temperate-small': [6165, 15930, 253800],
    'desert-compact-medium': [9153, 23814, 377136],
    'desert-contact-medium': [9028, 22908, 370824],
    'desert-contact-upper': [9054, 23052, 372048],
    'desert-windcatcher': [9040, 23520, 372480],
    'forest-compact-cottage': [9042, 23364, 372240],
  };
  for (const [name, fixture] of Object.entries(indexedRoofFixtures)) {
    const { geometry } = await readOriginalRoof(fixture);
    const cells = geometry.map(row => ({ ...row, yaw: 0 }));
    const masks = fixture.contacts ? touchingRoofUnderlays(cells, pack3HasFullRoofUnderlay) : new Map();
    const total = cells.reduce(([vertices, indices, bytes], cell) => {
      const cost = pack3CompactAssetBudget(cell.asset, cell.yaw, false, masks.get(cell), true);
      return [vertices + cost.vertices, indices + cost.raw, bytes + cost.bytes];
    }, [0, 0, 0]);
    assert.deepEqual(total, expected[name], name);
    assert.ok(total[0] <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT && total[1] <= PACK3_RUNTIME_INDEX_INPUT_LIMIT &&
      total[2] <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT * 36, name);
  }
});

test('upper exact roof triggers original-order literal packing and restores the same span', async () => {
  const { geometry } = await readOriginalRoof(indexedRoofFixtures['desert-contact-upper']);
  const cells = geometry.map(row => ({ ...row, at: [row.at[0], row.at[1] + 32, row.at[2]] }));
  const section = runtimeSectionForY(cells[0].at[1]);
  const stage = createPack3RuntimeStage(world, { allowIndexed: true });
  assert.equal(stage.placeMany(cells), 84);
  const literal = stage.compactChunkMesh(0, 0, section);
  assert.deepEqual(budget(literal.vertices, literal.indices), { vertices: 9054, indices: 23052, bytes: 372048 });
  const entries = stage.entries(), masks = touchingRoofUnderlays(entries, pack3HasFullRoofUnderlay);
  const source = expandedRoof(entries, 23052, masks);
  assert.equal(createHash('sha256').update(asBytes(source)).digest('hex'), originalSourceDigest);
  verifySourceVertices(source, literal);
  const saved = stage.serialize(), reopened = createPack3RuntimeStage(world, { allowIndexed: true });
  assert.equal(reopened.restore(saved), cells.length);
  assert.deepEqual(reopened.compactChunkMesh(0, 0, section), literal);
});

test('an upper mixed section that exhausts the literal budget retains the existing compact mesh', () => {
  const stageAt = y => {
    const stage = createPack3RuntimeStage(world, { allowIndexed: true });
    const cells = Array.from({ length: 60 }, (_, i) => ({ at: [i % 16, y, Math.floor(i / 16)],
      asset: i < 35 ? 'pack3:024' : 'pack3:077', orientation: 0 }));
    assert.equal(stage.placeMany(cells), cells.length);
    return stage.compactChunkMesh(0, 0, runtimeSectionForY(y));
  };
  const lower = stageAt(18), upper = stageAt(50);
  assert.deepEqual(budget(upper.vertices, upper.indices), { vertices: 10650, indices: 22590, bytes: 428580 });
  assert.deepEqual(lower.indices, upper.indices);
  for (let i = 1; i < lower.vertices.length; i += 9) lower.vertices[i] += 32;
  assert.deepEqual(lower.vertices, upper.vertices);
});

test('ordinary noncompact upper Pack 3 roofs keep original artwork vertices', () => {
  const stage = createPack3RuntimeStage(world, { allowIndexed: true });
  const roof = { at: [0, 52, 0], asset: 'pack3:024', orientation: 0 };
  assert.equal(stage.placeMany([roof]), 1);
  assert.equal(stage.compactChunkMesh(0, 0, 3), null);
  const expected = meshPack3PhysicalAsset(roof.asset, 0).vertices.slice();
  for (let i = 1; i < expected.length; i += 9) expected[i] += 52;
  assert.deepEqual(stage.chunkMesh(0, 0, 3), expected);
});

test('exact Sunward battlements use literal packing only when the ordinary section would refuse', () => {
  const asset = 'pack3:070';
  for (let yaw = 0; yaw < 4; yaw++) {
    const source = meshPack3PhysicalAsset(asset, yaw).vertices;
    verifySourceVertices(source, compactPack3LiteralSurface(source));
  }
  for (const y of [10, 54]) {
    const section = runtimeSectionForY(y);
    const entries = Array.from({ length: 64 }, (_, i) => ({
      at: [i % 8, y, Math.floor(i / 8)], asset, orientation: i % 4,
    }));
    const localWorld = { seed: world.seed, edits: new Map(), get: () => 0 };
    const stage = createPack3RuntimeStage(localWorld, { allowIndexed: true });
    const ordinary = entries.slice(0, 38), full = entries.slice(0, 55);
    assert.equal(stage.placeMany(ordinary), ordinary.length);
    assert.equal(stage.compactChunkMesh(0, 0, section), null);
    assert.equal(stage.placeMany(full.slice(ordinary.length)), full.length - ordinary.length);
    const mesh = stage.compactChunkMesh(0, 0, section);
    assert.deepEqual(budget(mesh.vertices, mesh.indices), { vertices: 9043, indices: 23592, bytes: 372732 });
    verifySourceVertices(stage.chunkMesh(0, 0, section), mesh);
    const saved = stage.serialize();
    const raised = createPack3RuntimeStage(localWorld, { allowIndexed: true });
    assert.equal(raised.restore(saved), full.length);
    assert.equal(raised.placeMany(entries.slice(full.length)),entries.length-full.length);
    const expanded = createPack3RuntimeStage(localWorld, { allowIndexed: true });
    assert.equal(expanded.restore(saved), full.length);
    assert.equal(expanded.placeMany(entries.slice(full.length, 56)), 1);
    const larger = expanded.compactChunkMesh(0, 0, section);
    assert.equal(larger.indices.length, 24024);
    assert.ok(larger.indices.length > 24000);
    verifySourceVertices(expanded.chunkMesh(0, 0, section), larger);
    assert.equal(stage.remove(full[0].at), true);
    const edited = stage.compactChunkMesh(0, 0, section);
    verifySourceVertices(stage.chunkMesh(0, 0, section), edited);
    assert.equal(stage.placeMany(full.slice(0, 1)), 1);
    assert.deepEqual(stage.compactChunkMesh(0, 0, section), mesh);
    const cold = createPack3RuntimeStage(localWorld, { allowIndexed: true });
    assert.equal(cold.restore(saved), full.length);
    assert.deepEqual(cold.compactChunkMesh(0, 0, section), mesh);
  }
});

test('72 exact Slate cells use the literal renderer in the bounded material regression', async () => {
  const { geometry } = await readOriginalRoof(literalRoofMaterialFixtures['snow-large-literal']);
  const cells = geometry.map(({ at: [x, y, z], ...row }) => ({ ...row, at: [x, y + 32, z] }));
  const stage = createPack3RuntimeStage(world, { allowIndexed: true });
  assert.equal(stage.placeMany(cells), cells.length);
  const literal = stage.compactChunkMesh(0, 0, 3);
  assert.deepEqual(budget(literal.vertices, literal.indices), { vertices: 7704, indices: 19872, bytes: 317088 });
  const entries = stage.entries();
  // The original Slate neighbors qualify for contact tests, but this section
  // already fits with its whole visible stream and keeps those faces.
  assert.ok(touchingRoofUnderlays(entries, pack3HasFullRoofUnderlay).size > 0);
  verifySourceVertices(expandedRoof(entries, 19872), literal);
});
