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
  { owner: [5, 4, 8], top: 147, opaqueBytes: 549720, uploadBytes: 769068, backingPeak: 2271096, directPeak: 1690836,
    output: ['40162da83b1ddcad559d54f7946aece9d9cdf69449c5f8a7ebf66bfc33e1281c',
      'aac403612c20707e692034a81e2a9d8c622a6c1066126665d84660f882efb076'] },
  { owner: [5, 4, 8], top: 147, fixture: 'forest-compact-cottage', opaqueBytes: 549720, uploadBytes: 769260, backingPeak: 2271480,
    directPeak: 1691220, roof: [66, 9042, 23364, 372240], output: ['afe0f7b60986e103c291674658b062a20d82fc4e76347bf7cae3c934d2915264',
      'bcddcdbca01b35a41eb7aab3214e32709ab45682f6a7213e2ca0da6073804e6c'] },
  { owner: [5, 4, 8], top: 147, fixture: 'snow-large-literal', opaqueBytes: 549720, uploadBytes: 714108, backingPeak: 2161176,
    directPeak: 1580916, roof: [72, 7704, 19872, 317088], output: ['df48074fa88ce40606d1cc50db3eb3e8a2db9fe7f052e5d8bfcaeb2b12bec448',
      'ecee9a650e0491e8df2de9c02028ba53299a15846437e1ecc73fbe638c0e6759'] },
  { owner: [5, 4, 8], top: 147, fixture: 'desert-compact-medium', opaqueBytes: 549720, uploadBytes: 774156, backingPeak: 2281272,
    directPeak: 1701012, roof: [81, 9153, 23814, 377136], output: ['a3d3d44c53b4ba83c69c12f98538b36bc5d3350d9e69903053df4c375c6caef6',
      '678937d1d817d35e72d99c04f987d5bf284c28a6acae95bd41571003899f5261'] },
  { owner: [5, 4, 8], top: 147, fixture: 'desert-windcatcher', opaqueBytes: 549720, uploadBytes: 769500, backingPeak: 2271960,
    directPeak: 1691700, roof: [80, 9040, 23520, 372480], output: ['9c3cfd3d1eb1af6c24bcf28215674daceba045d5031723a7e68105d94acfb451',
      '4ab1b92bd67fdc78f9be4953969094afb8b7bc8f042e62e36dde826b74846eaf'] },
];
const ordinaryCases = [
  { fixture: 'snow-small', inputs: 15456, bytes: 798876, peak: 1905012, legacyAllocation: 1167588,
    output: ['b6fde53a8afbe122ca4309e9331fb453be45f1da604271c6aa58d7df8c33d647',
      '5f7b3583e4f66c0a91c64e9b571331354c07037045521461a9b3545ce814e9eb'] },
  { fixture: 'snow-medium', inputs: 16560, bytes: 827580, peak: 1973460, legacyAllocation: 1209540,
    output: ['2ddc1201de31b791adb4378c439673c03b8852b488a7c1e9f9577582503b8418',
      'd6f58576252b53febb72a962c1c536a5fdf844ec6be06b12219db37a4f7b4322'] },
  { fixture: 'snow-large-mixed', inputs: 16200, bytes: 818220, peak: 1951140, legacyAllocation: 1195860,
    output: ['a3e63daa1e28e44b9c4184f089ac7439961e8b9e6d1783b2872499b19678f89d',
      'c3487eeca35666eca3118fd67efced5ccd9ab4e997a1c9943393ea2096ee59dd'] },
  { fixture: 'temperate-small', inputs: 15930, bytes: 811200, peak: 1934400, legacyAllocation: 1185600,
    output: ['1d56a207d87ef323f2b07f3c852e9b57e50d151babb6142084f7c034df30ba01',
      '44fcff1cff474fa568c6e43def145ac54eb47b0cfb334a5fdcbd7d698f64120a'] },
];
const empty = new Float32Array();
const hash = values => createHash('sha256').update(Buffer.from(values.buffer, values.byteOffset, values.byteLength)).digest('hex');

test('indexed upper fittings support an existing section cap overflow without exceeding staging', () => {
  const terrain = new Float32Array(18000 * 9);
  const fittings = new Float32Array(7000 * 9 + 18).fill(31);
  const furniture = new Float32Array(27).fill(9);
  const compose = source=>composeTerrainMesh(source, null, fittings, furniture, 0, 0, 1);
  const mesh=compose(terrain);
  assert.equal(mesh.indexedUpperFittings,true);
  let indexOffset=0;
  for(const source of [terrain,fittings,furniture]){
    for(let i=0;i<source.length;i+=9){
      const vertex=mesh.indices[indexOffset++]*9;
      assert.equal(mesh.vertices[vertex],source[i]);
      assert.equal(mesh.vertices[vertex+8],source[i+8]);
    }
  }
  assert.ok(mesh.vertices.byteLength+mesh.indices.byteLength<=UPPER_SECTION_BYTES);
  const padded=new Float32Array(UPPER_STAGE_BYTES/4).subarray(0,terrain.length);
  assert.throws(()=>compose(padded),UpperTerrainBudgetExceeded);
});

test('mixed indexed fittings retain ordered terrain, furniture and compact roof at the exact staging cap', () => {
  const triangles = (material, triangles = 2) => Float32Array.from({ length: triangles * 27 },
    (_, index) => index % 9 === 8 ? material : (index % 27) / 8);
  const terrain = triangles(2);
  const fittings = indexTerrainTriangles([triangles(31)]);
  const furniture = triangles(0, 1);
  const roof = indexTerrainTriangles([triangles(9)]);
  const roofOwner = { chunkNeedsIndex: () => true, compactChunkMesh: () => roof };
  const assemble = input => composeTerrainMesh(input, roofOwner, empty, furniture, 0, 0, 1, null, fittings);
  const output = assemble(terrain);
  const expanded = [];
  for (const index of output.indices) expanded.push(...output.vertices.subarray(index * 9, index * 9 + 9));
  assert.deepEqual(expanded, [...terrain, ...triangles(31), ...furniture, ...triangles(9)]);
  const backing = [terrain, fittings.vertices, fittings.indices, furniture, roof.vertices, roof.indices,
    output.vertices, output.indices].reduce((total, part) => total + part.buffer.byteLength, 0);
  const padded = extra => {
    const input = new Float32Array(terrain.length + (UPPER_STAGE_BYTES - backing) / 4 + extra);
    input.set(terrain);
    return input.subarray(0, terrain.length);
  };
  assert.deepEqual(assemble(padded(0)), output);
  assert.throws(() => assemble(padded(1)), UpperTerrainBudgetExceeded);
});

test('a compact fan suffix preserves the ordered indexed fitting prefix and counts its restart', () => {
  const terrain = new Float32Array(27).fill(1);
  const fittings = indexTerrainTriangles([new Float32Array(27).fill(2)]);
  const furniture = new Float32Array(27).fill(3);
  const roof = { vertices: Float32Array.from({ length: 36 }, (_, index) => index / 4),
    indices: new Uint16Array([0, 1, 2, 3, 65535]), fanIndexOffset: 0 };
  const roofOwner = { chunkNeedsIndex: () => true, compactChunkMesh: () => roof };
  const assemble = original => composeTerrainMesh(original, roofOwner, empty, furniture, 0, 0, 1, null, fittings);
  const output = assemble(terrain);
  assert.equal(output.fanIndexOffset,9);
  assert.deepEqual(output.indices,new Uint16Array([0,0,0,1,1,1,2,2,2,3,4,5,6,65535]));
  assert.deepEqual(output.vertices.subarray(27),roof.vertices);
  const staged = admitUpperGpuBatch(new Map(), [{ key:'sky:0,0,0', section:1, ...output, water:empty }]).staged;
  assert.equal(staged,output.vertices.byteLength+output.indices.byteLength);
  assert.throws(() => admitUpperGpuBatch(new Map(),
    [{ key:'sky:0,0,0',section:1,...output,fanIndexOffset:8,water:empty }]), /Invalid upper terrain indices/);
  const peak = [terrain,fittings.vertices,fittings.indices,furniture,roof.vertices,roof.indices,output.vertices,output.indices]
    .reduce((bytes,part)=>bytes+part.buffer.byteLength,0);
  const atLimit = new Float32Array(terrain.length+(UPPER_STAGE_BYTES-peak)/4+1);
  atLimit.set(terrain);
  assert.throws(() => assemble(atLimit.subarray(0,terrain.length)), UpperTerrainBudgetExceeded);
  assert.deepEqual(assemble(atLimit.slice(0,-1).subarray(0,terrain.length)),output);
  roof.indices[4]=0;
  assert.throws(() => assemble(terrain), /Invalid terrain fan restart/);
  roof.indices[4]=65535;
  roof.indices[0]=65535;
  assert.throws(() => assemble(terrain), /Indexed terrain triangle refers to an unavailable vertex/);
});

function positionRoof(geometry, cx, cz, top) {
  const localTop = Math.max(...geometry.map(row => row.at[1]));
  return geometry.map(({ at: [x, y, z], ...row }) => ({ ...row, at: [16 * cx + x, top - localTop + y, 16 * cz + z] }));
}

test('natural upper owners compose three authenticated compact roof materials within both inherited budgets', async t => {
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR)));
  const previous = world.save();
  const fixtureNames = ['desert-contact-upper', 'forest-compact-cottage', 'snow-large-literal', 'desert-compact-medium', 'desert-windcatcher'];
  const fixtures = new Map(await Promise.all(fixtureNames.map(async name =>
    [name, await readOriginalRoof(indexedRoofFixtures[name] ?? literalRoofMaterialFixtures[name])])));
  let tightCase;
  for (const detail of cases) {
    const { owner: [cx, cz, section], top, fixture = 'desert-contact-upper', opaqueBytes, uploadBytes, backingPeak, directPeak,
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
      if (directPeak) {
        assert.ok(backingPeak > UPPER_STAGE_BYTES);
        assert.equal(retained + mesh.vertices.buffer.byteLength + mesh.indices.buffer.byteLength, directPeak);
        assert.ok(directPeak <= UPPER_STAGE_BYTES);
      } else {
        assert.ok(backingPeak <= UPPER_STAGE_BYTES);
      }
      assert.ok(uploadBytes <= UPPER_SECTION_BYTES);
      assert.equal(admitUpperGpuBatch(new Map(), [{ key: runtimeMeshKey(cx, cz, section), section, ...mesh, water }]).staged, uploadBytes);
      if (directPeak && !tightCase) tightCase = { detail, terrain, runtime, beforeVertices: retained + roof.vertices.byteLength + mesh.indices.byteLength };
    });
  }
  await t.test('exact Wood and Slate sources still overlap the separate natural owner at every checked lift', () => {
    const { minY, maxY } = runtimeSectionBounds(6);
    for (const name of ['forest-compact-cottage', 'snow-large-literal']) {
      const { geometry } = fixtures.get(name);
      for (let top = maxY; top >= minY + 2; top--)
        assert.ok(positionRoof(geometry, 2, 2, top).some(({ at }) => world.get(...at)), name);
    }
  });
  assert.deepEqual(world.save(), previous);

  await t.test('direct composition bounds the exact final backing bytes before both allocations', () => {
    const { detail, terrain, runtime, beforeVertices } = tightCase;
    const padded = extra => {
      const backing = new Float32Array(terrain.length + extra / Float32Array.BYTES_PER_ELEMENT);
      backing.set(terrain);
      return backing.subarray(0, terrain.length);
    };
    const { directPeak } = detail, [cx, cz, section] = detail.owner;
    const padding = UPPER_STAGE_BYTES - directPeak;
    const compose = input => composeTerrainMesh(input, runtime, empty, null, cx, cz, section);
    const atLimit = compose(padded(padding));
    assert.equal(atLimit.vertices.byteLength + atLimit.indices.byteLength, detail.uploadBytes);
    assert.throws(() => compose(padded(padding + 4)), UpperTerrainBudgetExceeded);
    assert.throws(() => compose(padded(UPPER_STAGE_BYTES - beforeVertices + 4)), UpperTerrainBudgetExceeded);
  });
  await t.test('direct composition preserves the separate opaque fitting and furniture triangle streams', () => {
    const { detail, terrain, runtime } = tightCase;
    const fittings = terrain.subarray(0, 6 * 9), furniture = terrain.subarray(6 * 9, 9 * 9);
    const prefix = indexTerrainTriangles([terrain, fittings, furniture]);
    const suffix = runtime.compactChunkMesh(...detail.owner);
    const joined = composeTerrainMesh(terrain, runtime, fittings, furniture, ...detail.owner);
    assert.deepEqual(joined.vertices.subarray(0, prefix.vertices.length), prefix.vertices);
    assert.deepEqual(joined.vertices.subarray(prefix.vertices.length), suffix.vertices);
    assert.deepEqual(joined.indices.subarray(0, prefix.indices.length), prefix.indices);
    assert.deepEqual(joined.indices.subarray(prefix.indices.length), suffix.indices.map(index => prefix.vertices.length / 9 + index));
  });
});

test('ordinary indexed originals use exact final terrain buffers within the same upper budgets', async t => {
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR)));
  const before = world.save(), owner = [5, 4, 8], [cx, cz, section] = owner;
  const terrain = meshChunk(world, ...owner), water = pack2WaterSectionVertices(world, ...owner);
  assert.equal(terrain.byteLength, 549720);
  assert.equal(water.byteLength, 0);
  for (const { fixture, inputs, bytes, peak, legacyAllocation, output } of ordinaryCases) {
    await t.test(fixture, async () => {
      const { geometry } = await readOriginalRoof(indexedRoofFixtures[fixture]);
      const cells = positionRoof(geometry, cx, cz, 147);
      assert.ok(cells.every(({ at }) => !world.get(...at)));
      const runtime = createPack3RuntimeStage(world, { worldId: 'ordinary-indexed-upper-staging', allowIndexed: true });
      assert.equal(runtime.placeMany(cells), cells.length);
      assert.equal(runtime.chunkNeedsIndex(...owner), true);
      assert.equal(runtime.compactChunkMesh(...owner), null);
      const raw = runtime.chunkMesh(...owner, { maxVertices: 24000 });
      assert.equal(raw.length / 9, inputs);
      const retained = terrain.buffer.byteLength + raw.buffer.byteLength;
      const reference = indexTerrainTriangles([terrain, raw]);
      assert.equal(reference.vertices.buffer.byteLength + reference.indices.buffer.byteLength, legacyAllocation);
      assert.ok(retained + legacyAllocation > UPPER_STAGE_BYTES);
      const compose = original => composeTerrainMesh(original, runtime, empty, null, ...owner);
      const mesh = compose(terrain);
      assert.deepEqual(mesh, reference);
      assert.deepEqual([hash(mesh.vertices), hash(mesh.indices)], output);
      assert.equal(retained + mesh.vertices.buffer.byteLength + mesh.indices.buffer.byteLength, peak);
      assert.ok(peak <= UPPER_STAGE_BYTES);
      assert.equal(admitUpperGpuBatch(new Map(), [{ key: runtimeMeshKey(...owner), section, ...mesh, water }]).staged, bytes);
      if (fixture === 'snow-medium') {
        const padding = UPPER_STAGE_BYTES - peak;
        const backing = new Float32Array(terrain.length + padding / Float32Array.BYTES_PER_ELEMENT + 1);
        backing.set(terrain);
        assert.throws(() => compose(backing.subarray(0, terrain.length)), UpperTerrainBudgetExceeded);
        const atLimit = backing.slice(0, backing.length - 1).subarray(0, terrain.length);
        assert.deepEqual(compose(atLimit), reference);
      }
    });
  }
  assert.deepEqual(world.save(), before);
});
