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
import { runtimeMeshKey, runtimeSectionBounds } from '../src/world-height.mjs';
import { indexedRoofFixtures, literalRoofMaterialFixtures, readOriginalRoof } from './helpers/pack3-indexed-roof-fixtures.mjs';

const seed = 180;
const cases = [
  { owner: [2, 2, 6], top: 114, opaqueBytes: 451656, uploadBytes: 698244, backingPeak: 1998696 },
  { owner: [2, 1, 6], top: 110, opaqueBytes: 368280, uploadBytes: 638028, backingPeak: 1767096 },
  { owner: [3, 1, 6], top: 115, opaqueBytes: 353808, uploadBytes: 627576, backingPeak: 1726896 },
  { owner: [4, 3, 8], top: 147, opaqueBytes: 347544, uploadBytes: 623052, backingPeak: 1709496 },
  { owner: [2, 3, 7], top: 131, opaqueBytes: 311688, uploadBytes: 597156, backingPeak: 1609896 },
  { owner: [2, 1, 6], top: 114, fixture: 'forest-compact-cottage', opaqueBytes: 368280, uploadBytes: 638220, backingPeak: 1767480,
    roof: [66, 9042, 23364, 372240], output: ['ca9885701b84d14896f80a419b491989550f2d8de5289eb936430a3567e36e78',
      'fc4b55a1b2bca0a7f2c3b7d78910937b0418da750e0106ba381d7f937daf2d9c'] },
  { owner: [2, 1, 6], top: 115, fixture: 'snow-large-literal', opaqueBytes: 368280, uploadBytes: 583068, backingPeak: 1657176,
    roof: [72, 7704, 19872, 317088], output: ['307f229c70206b2640b552ab980d3ba8e91b80b24d952cbea29e1a5c46fd4250',
      'a59c5cae6f4a47326e5575d431df1f3f5d33cc1fbdf7298c22d8f228f7d9c112'] },
];
const empty = new Float32Array();
const hash = values => createHash('sha256').update(Buffer.from(values.buffer, values.byteOffset, values.byteLength)).digest('hex');

function positionRoof(geometry, cx, cz, top) {
  const localTop = Math.max(...geometry.map(row => row.at[1]));
  return geometry.map(({ at: [x, y, z], ...row }) => ({ ...row, at: [16 * cx + x, top - localTop + y, 16 * cz + z] }));
}

test('natural upper owners compose three authenticated compact roof materials within both inherited budgets', async t => {
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR)));
  const previous = world.save();
  const fixtureNames = ['desert-contact-upper', 'forest-compact-cottage', 'snow-large-literal'];
  const fixtures = new Map(await Promise.all(fixtureNames.map(async name =>
    [name, await readOriginalRoof(indexedRoofFixtures[name] ?? literalRoofMaterialFixtures[name])])));
  let tightCase;
  for (const detail of cases) {
    const { owner: [cx, cz, section], top, fixture = 'desert-contact-upper', opaqueBytes, uploadBytes, backingPeak,
      roof: [cellCount, roofVertices, roofInputs, roofUploadBytes] = [84, 9054, 23052, 372048], output } = detail;
    await t.test(`${fixture} at natural physical owner ${cx},${cz},${section}`, () => {
      const terrain = meshChunk(world, cx, cz, section), water = pack2WaterSectionVertices(world, cx, cz, section);
      assert.equal(terrain.byteLength, opaqueBytes);
      assert.equal(water.byteLength, 0);
      const originalDigest = hash(terrain);
      const cells = positionRoof(fixtures.get(fixture).geometry, cx, cz, top);
      assert.ok(cells.every(({ at }) => !world.get(...at)));
      const runtime = createPack3RuntimeStage(world, { worldId: 'upper-staging-native-witness', allowIndexed: true });
      assert.equal(runtime.placeMany(cells), cellCount);
      const savedRoof = runtime.serialize(), roof = runtime.compactChunkMesh(cx, cz, section);
      assert.equal(roof.vertices.length / 9, roofVertices);
      assert.equal(roof.indices.length, roofInputs);
      assert.equal(roof.vertices.byteLength + roof.indices.byteLength, roofUploadBytes);
      const plain = indexTerrainTriangles([terrain]);
      const mesh = composeTerrainMesh(terrain, runtime, empty, null, cx, cz, section);
      const vertexOffset = plain.vertices.length / 9;
      assert.deepEqual(mesh.vertices.subarray(0, plain.vertices.length), plain.vertices);
      assert.deepEqual(mesh.vertices.subarray(plain.vertices.length), roof.vertices);
      assert.deepEqual(mesh.indices.subarray(0, plain.indices.length), plain.indices);
      assert.deepEqual(mesh.indices.subarray(plain.indices.length), roof.indices.map(index => vertexOffset + index));
      if (output) assert.deepEqual([hash(mesh.vertices), hash(mesh.indices)], output);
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
  await t.test('exact Wood and Slate sources still overlap the separate natural owner at every checked lift', () => {
    const { minY, maxY } = runtimeSectionBounds(6);
    for (const name of fixtureNames.slice(1)) {
      const { geometry } = fixtures.get(name);
      for (let top = maxY; top >= minY + 2; top--)
        assert.ok(positionRoof(geometry, 2, 2, top).some(({ at }) => world.get(...at)), name);
    }
  });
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
