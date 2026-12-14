import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createPack3RuntimeStage } from '../src/builder-assets/pack3-runtime.mjs';
import { VEILREACH_GENERATOR } from '../src/environment-ground.mjs';
import { indexTerrainTriangles } from '../src/indexed-terrain-geometry.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { pack2WaterSectionVertices } from '../src/pack2-integration.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { composeTerrainMesh } from '../src/terrain-mesh-composition.mjs';
import { meshChunk } from '../src/voxel.mjs';
import { admitUpperGpuBatch, UPPER_SECTION_BYTES, UPPER_STAGE_BYTES, UpperTerrainBudgetExceeded } from '../src/world-height-budget.mjs';
import { runtimeMeshKey } from '../src/world-height.mjs';
import { indexedRoofFixtures, readOriginalRoof } from './helpers/pack3-indexed-roof-fixtures.mjs';

const seed = 180;
const cases = [
  { owner: [2, 2, 6], top: 114, opaqueBytes: 451656, uploadBytes: 698244, backingPeak: 1998696 },
  { owner: [2, 1, 6], top: 110, opaqueBytes: 368280, uploadBytes: 638028, backingPeak: 1767096 },
  { owner: [3, 1, 6], top: 115, opaqueBytes: 353808, uploadBytes: 627576, backingPeak: 1726896 },
  { owner: [4, 3, 8], top: 147, opaqueBytes: 347544, uploadBytes: 623052, backingPeak: 1709496 },
  { owner: [2, 3, 7], top: 131, opaqueBytes: 311688, uploadBytes: 597156, backingPeak: 1609896 },
];
const empty = new Float32Array();
const hash = values => createHash('sha256').update(Buffer.from(values.buffer, values.byteOffset, values.byteLength)).digest('hex');

test('five natural owners compose the same authenticated compact Clay roof within both inherited budgets', async t => {
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR)));
  const { geometry } = await readOriginalRoof(indexedRoofFixtures['desert-contact-upper']);
  const localTop = Math.max(...geometry.map(row => row.at[1]));
  const previous = world.save();
  let tightCase;
  for (const detail of cases) {
    const { owner: [cx, cz, section], top, opaqueBytes, uploadBytes, backingPeak } = detail;
    await t.test(`natural physical owner ${cx},${cz},${section}`, () => {
      const terrain = meshChunk(world, cx, cz, section), water = pack2WaterSectionVertices(world, cx, cz, section);
      assert.equal(terrain.byteLength, opaqueBytes);
      assert.equal(water.byteLength, 0);
      const originalDigest = hash(terrain);
      const cells = geometry.map(({ at: [x, y, z], ...row }) =>
        ({ ...row, at: [16 * cx + x, top - localTop + y, 16 * cz + z] }));
      assert.ok(cells.every(({ at }) => !world.get(...at)));
      const runtime = createPack3RuntimeStage(world, { worldId: 'upper-staging-native-witness', allowIndexed: true });
      assert.equal(runtime.placeMany(cells), 84);
      const savedRoof = runtime.serialize(), roof = runtime.compactChunkMesh(cx, cz, section);
      assert.equal(roof.vertices.length / 9, 9054);
      assert.equal(roof.indices.length, 23052);
      assert.equal(roof.vertices.byteLength + roof.indices.byteLength, 372048);
      const plain = indexTerrainTriangles([terrain]);
      const mesh = composeTerrainMesh(terrain, runtime, empty, null, cx, cz, section);
      const vertexOffset = plain.vertices.length / 9;
      assert.deepEqual(mesh.vertices.subarray(0, plain.vertices.length), plain.vertices);
      assert.deepEqual(mesh.vertices.subarray(plain.vertices.length), roof.vertices);
      assert.deepEqual(mesh.indices.subarray(0, plain.indices.length), plain.indices);
      assert.deepEqual(mesh.indices.subarray(plain.indices.length), roof.indices.map(index => vertexOffset + index));
      assert.equal(hash(terrain), originalDigest);
      assert.equal(runtime.serialize(), savedRoof);

      const oldInputBytes = terrain.byteLength + roof.indices.length * 36;
      assert.ok(2 * oldInputBytes + oldInputBytes / 18 > UPPER_STAGE_BYTES);
      const outputBytes = mesh.vertices.byteLength + mesh.indices.byteLength;
      const retained = terrain.buffer.byteLength + roof.vertices.buffer.byteLength + roof.indices.buffer.byteLength;
      const indexing = plain.vertices.buffer.byteLength + plain.indices.buffer.byteLength;
      assert.equal(outputBytes, uploadBytes);
      assert.equal(retained + indexing + outputBytes, backingPeak);
      assert.ok(backingPeak <= UPPER_STAGE_BYTES && uploadBytes <= UPPER_SECTION_BYTES);
      assert.equal(admitUpperGpuBatch(new Map(), [{ key: runtimeMeshKey(cx, cz, section), section, ...mesh, water }]).staged, uploadBytes);
      if (!tightCase) tightCase = { detail, terrain, runtime, beforeCopy: retained + indexing };
    });
  }
  assert.deepEqual(world.save(), previous);

  await t.test('retained backing bytes count before indexing and before the final copy', () => {
    const { detail, terrain, runtime, beforeCopy } = tightCase;
    const padded = extra => {
      const backing = new Float32Array(terrain.length + extra / Float32Array.BYTES_PER_ELEMENT);
      backing.set(terrain);
      return backing.subarray(0, terrain.length);
    };
    const { backingPeak } = detail, [cx, cz, section] = detail.owner;
    const padding = UPPER_STAGE_BYTES - backingPeak;
    const compose = input => composeTerrainMesh(input, runtime, empty, null, cx, cz, section);
    const atLimit = compose(padded(padding));
    assert.equal(atLimit.vertices.byteLength + atLimit.indices.byteLength, detail.uploadBytes);
    assert.throws(() => compose(padded(padding + 4)), UpperTerrainBudgetExceeded);
    assert.throws(() => compose(padded(UPPER_STAGE_BYTES - beforeCopy + 4)), UpperTerrainBudgetExceeded);
  });
});
