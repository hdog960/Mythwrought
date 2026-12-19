import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createPack3LiveBridge } from '../src/builder-assets/pack3-live.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { createPack3RuntimeStage, meshPack3PhysicalAsset, pack3HasFullRoofUnderlay,
  Pack3ChunkBudgetExceeded, validatePack3ChunkVertexBudget } from '../src/builder-assets/pack3-runtime.mjs';
import { compactPack3LiteralSurface, COMPACT_PACK3_ROOF_MATERIAL, PACK3_LITERAL_ROOF_CODE_SCALE,
  PACK3_LITERAL_ROOF_TAG } from '../src/builder-assets/pack3-roof-compaction.mjs';
import { buildPack3RoofInstances, planPack3RoofInstances, pack3RoofInstanceBytes,
  PACK3_ROOF_STRIP_SELECTORS, PACK3_ROOF_INSTANCE_FIELDS } from '../src/builder-assets/pack3-roof-instancing.mjs';
import { removeHiddenRoofUnderlayFaces, touchingRoofUnderlays } from '../src/builder-assets/pack3-roof-contact.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';
import { runtimeSectionForY, runtimeMeshKey } from '../src/world-height.mjs';
import { VEILREACH_GENERATOR } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { meshChunk } from '../src/voxel.mjs';
import { pack2WaterSectionVertices } from '../src/pack2-integration.mjs';
import { composeTerrainMesh } from '../src/terrain-mesh-composition.mjs';
import { admitUpperGpuBatch, validateUpperSectionGeometry, UPPER_STAGE_BYTES, UpperTerrainBudgetExceeded } from '../src/world-height-budget.mjs';

const [builder, archivedScreen, output] = process.argv.slice(2);
assert.ok(builder && archivedScreen && output);
const empty = new Float32Array();
const limits = { inputs: 24000, vertices: 12000, bytes: 432000 };
const options = { allowIndexed: true, allowRoofInstancing: true };
const buildOptions = { allowAuthoredRoofs: true };
const ids = ['r1:house:enchanted-forest:small:006', 'r1:house:snow:small:006', 'r1:house:temperate:small:005'];
const size = 9;
const uv = [[0, 0], [0, 1], [1, 1], [1, 0]];
const hash = input => createHash('sha256').update(input).digest('hex');
const bytes = input => Buffer.from(input.buffer, input.byteOffset, input.byteLength);

function expandRoof({ vertices, indices, roofInstances }) {
  const suffixInputs = roofInstances.length / PACK3_ROOF_INSTANCE_FIELDS * 6;
  const triangles = new Float32Array((indices.length + suffixInputs) * size);
  for (const [i, index] of indices.entries()) {
    const point = index * size, target = i * size;
    const last = indices[i + 2 - i % 3] * size;
    const tag = (vertices[point + 8] - COMPACT_PACK3_ROOF_MATERIAL - PACK3_LITERAL_ROOF_TAG) * PACK3_LITERAL_ROOF_CODE_SCALE;
    assert.ok(Number.isInteger(tag) && tag >= 0 && tag < 64);
    triangles.set(vertices.subarray(point, point + 3), target);
    triangles.set(vertices.subarray(last + 3, last + 6), target + 3);
    for (let axis = 0; axis < 2; axis++) {
      const channel = vertices[last + 6 + axis];
      assert.ok(Number.isInteger(channel) && channel >= 0 && channel < 12);
      triangles[target + 6 + axis] = ((tag >> (channel >> 1)) & 1) ^ (channel & 1);
    }
    triangles[target + 8] = 3;
  }
  let cursor = indices.length * size;
  for (let i = 0; i < roofInstances.length; i += PACK3_ROOF_INSTANCE_FIELDS) {
    const [x, y, z, uEnd, vEnd, r, g, b, mode] = roofInstances.subarray(i, i + PACK3_ROOF_INSTANCE_FIELDS);
    const flag = mode % 9, u = flag % 3, v = Math.floor(flag / 3);
    for (let strip = 0; strip < PACK3_ROOF_STRIP_SELECTORS.length - 2; strip++) {
      const first = strip + strip % 2, second = strip + Number(strip % 2 === 0), third = strip + 2;
      const corners = [first, second, third].map(index => PACK3_ROOF_STRIP_SELECTORS[index]);
      if (new Set(corners).size < 3) {
        assert.equal(strip, 0);
        continue;
      }
      for (const corner of corners) {
        const [s, t] = uv[corner], pos = [x, y, z];
        if (s) pos[u] = uEnd;
        if (t) pos[v] = vEnd;
        if (corner >= 2) assert.equal(mode >= 9, pos[1] >= 35);
        triangles.set([...pos, r, g, b, s, t, 3], cursor);
        cursor += size;
      }
    }
  }
  assert.equal(cursor, triangles.length);
  return triangles;
}

function tilesFor(rows) {
  const sorted = [...rows].sort(({ at: a }, { at: b }) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
    .map(({ orientation, ...row }) => ({ ...row, yaw: orientation }));
  const contacts = touchingRoofUnderlays(sorted, pack3HasFullRoofUnderlay);
  return sorted.map(row => {
    const { at, asset, yaw } = row;
    const raw = meshPack3PhysicalAsset(asset, yaw, true).vertices;
    const contact = contacts.get(row) ?? 0;
    const visible = contact ? removeHiddenRoofUnderlayFaces(raw, contact) : raw;
    return { at, packed: compactPack3LiteralSurface(visible), readSource: () => visible };
  });
}

function auditMesh(rows, mesh) {
  const tiles = tilesFor(rows), expanded = expandRoof(mesh), source = new Float32Array(expanded.length);
  let cursor = 0;
  for (const { at, readSource } of tiles) {
    const tile = readSource();
    source.set(tile, cursor);
    for (let index = 0; index < tile.length; index += size)
      for (let axis = 0; axis < 3; axis++) source[cursor + index + axis] += at[axis];
    cursor += tile.length;
  }
  assert.equal(cursor, source.length);
  assert.equal(hash(bytes(expanded)), hash(bytes(source)));
  const outputs = mesh.roofInstances.length / PACK3_ROOF_INSTANCE_FIELDS * PACK3_ROOF_STRIP_SELECTORS.length;
  const physicalInputs = mesh.indices.length + outputs;
  const physicalVertices = mesh.vertices.length / size + outputs;
  const sectionBytes = mesh.vertices.byteLength + mesh.indices.byteLength + pack3RoofInstanceBytes(mesh.roofInstances);
  assert.ok(physicalInputs <= limits.inputs && physicalVertices <= limits.vertices);
  assert.ok(sectionBytes + mesh.indices.byteLength <= limits.bytes);
  return { oldInputs: source.length / size, physicalInputs, physicalVertices, sectionBytes,
    metalPrefixBytes: mesh.indices.byteLength, tiles: rows.length, instances: outputs / PACK3_ROOF_STRIP_SELECTORS.length,
    sourceAttributes: hash(bytes(source)), prefixVertexSha256: hash(bytes(mesh.vertices)),
    prefixIndexSha256: hash(bytes(mesh.indices)), instancesSha256: hash(bytes(mesh.roofInstances)) };
}

const start = performance.now();
const archived = await readFile(archivedScreen);
const screen = JSON.parse(gunzipSync(archived));
const pinned = await openPinnedBuilderSources(builder);
assert.deepEqual([pinned.builderHead, pinned.builderTree], [screen.builderHead, screen.builderTree]);
const make = () => createPack3RuntimeStage({ seed: 180, edits: new Map(), get: () => 0 }, options);
const cases = [];
let natural, controls;
for (const id of ids) {
  const previous = screen.results.find(row => row.id === id), source = pinned.sources.get(id);
  assert.equal(source.version, previous.version);
  const { alignment } = previous.metrics.current;
  const { blueprint } = await readPinnedBlueprint(pinned.inherited, source);
  const rows = (blueprint.placements ?? blueprint.voxels).flatMap(row => {
    const asset = row.asset ?? row.material;
    if (!asset.startsWith('pack3:')) return [];
    const at = (row.at ?? [row.x, row.y, row.z]).map((value, axis) => value + alignment[axis]);
    return [{ asset, at, orientation: row.orientation ?? 'north', authoredRoof: true }];
  });
  assert.throws(() => validatePack3ChunkVertexBudget(rows, { allowIndexed: true }), Pack3ChunkBudgetExceeded);
  const warm = make(), cold = make();
  if (id.endsWith('005')) {
    const previousSave = warm.serialize();
    assert.throws(() => warm.placeMany(rows, buildOptions), Pack3ChunkBudgetExceeded);
    assert.equal(warm.serialize(), previousSave);
    cases.push({ id, version: source.version, alignment, overlayCells: rows.length, refusedBeforePublication: true });
    continue;
  }
  validatePack3ChunkVertexBudget(rows, options);
  assert.equal(warm.placeMany(rows, buildOptions), rows.length);
  const saved = warm.serialize();
  assert.equal(cold.restore(saved), rows.length);
  assert.equal(cold.serialize(), saved);
  const ordinary = make(), ordinaryCold = make();
  const certifiedRows = rows.map(({ authoredRoof, ...record }) => record);
  assert.equal(ordinary.placeMany(certifiedRows), rows.length);
  const ordinarySave = ordinary.serialize();
  assert.deepEqual(JSON.parse(saved).entries.map(({ authoredRoof, ...record }) => record), JSON.parse(ordinarySave).entries);
  assert.equal(ordinaryCold.restore(ordinarySave), rows.length);
  assert.equal(ordinaryCold.serialize(), ordinarySave);
  const sections = new Map();
  for (const row of rows) {
    const [x, y, z] = row.at;
    const section = [Math.floor(x / 16), Math.floor(z / 16), runtimeSectionForY(y)].join(',');
    if (!sections.has(section)) sections.set(section, []);
    sections.get(section).push(row);
    assert.deepEqual(warm.readShape(...row.at), cold.readShape(...row.at));
    assert.deepEqual(warm.readShape(...row.at), ordinary.readShape(...row.at));
  }
  const results = [];
  for (const [section, sectionRows] of sections) {
    const at = section.split(',').map(Number);
    const mesh = warm.compactChunkMesh(...at);
    assert.deepEqual(cold.compactChunkMesh(...at), mesh);
    assert.deepEqual(ordinary.compactChunkMesh(...at), mesh);
    assert.deepEqual(ordinaryCold.compactChunkMesh(...at), mesh);
    if (!mesh?.roofInstances) continue;
    const proof = auditMesh(sectionRows, mesh);
    const prior = sectionRows[0], originalShape = warm.readShape(...prior.at);
    assert.ok(warm.remove(prior.at));
    assert.equal(warm.readShape(...prior.at), null);
    assert.doesNotThrow(() => composeTerrainMesh(empty, warm, empty, null, ...at));
    assert.equal(warm.placeMany([prior], buildOptions), 1);
    assert.deepEqual(warm.readShape(...prior.at), originalShape);
    assert.equal(warm.serialize(), saved);
    assert.deepEqual(warm.compactChunkMesh(...at), mesh);
    results.push({ section, ...proof });
    if (id.includes('enchanted-forest')) {
      natural = auditNatural(sectionRows, at, proof);
      const tiles = tilesFor(sectionRows);
      const blank = planPack3RoofInstances([], limits);
      assert.equal(blank, null);
      const last = tiles.at(-1), colored = last.readSource().slice();
      colored[colored.length - 1] = 22;
      assert.equal(planPack3RoofInstances([...tiles.slice(0, -1), { ...last, readSource: () => colored }], limits), null);
      controls = { blankRefused: true, mixedMaterialRefused: true };
    }
  }
  assert.equal(results.length, 1);
  cases.push({ id, version: source.version, alignment, overlayCells: rows.length, physicalSections: sections.size, results,
    saveSha256: hash(saved), ordinarySaveSha256: hash(ordinarySave), certifiedOrdinaryShapeAndMeshMatch: true, coldAndEditMatch: true });
}
await writeFile(output, JSON.stringify({ scope: 'Native isolated prototype. No installed browser, iPhone, settlement or production approval.',
  base: '6e0703ce43b01d2a8798706a18dc5680bffac3d9', builderHead: pinned.builderHead, builderTree: pinned.builderTree,
  priorEvidenceSha256: hash(archived), cases, limits, controls, natural, elapsedMs: Math.round(performance.now() - start) }, null, 2) + '\n', { flag: 'wx' });

function auditNatural(rows, [x, z], old) {
  const seed = 180, owner = [2, 1, 6], section = owner[2], key = runtimeMeshKey(...owner);
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR)));
  const originalSave = world.save(), top = Math.max(...rows.map(({ at }) => at[1]));
  const geometry = rows.map(({ at, ...row }) => ({ ...row, at: [at[0] + (owner[0] - x) * 16, at[1] + 115 - top, at[2] + (owner[1] - z) * 16] }));
  assert.ok(geometry.every(({ at }) => !world.get(...at)));
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key) };
  const pack3 = createPack3LiveBridge(world, storage, options);
  const { runtime } = pack3;
  const construction = mountSettlementConstruction(world, storage, { pack3Bridge: pack3 });
  assert.deepEqual(pack3.placeMany(geometry, buildOptions), { ok: true, added: rows.length });
  const roof = runtime.compactChunkMesh(...owner), terrain = meshChunk(world, ...owner);
  const water = pack2WaterSectionVertices(world, ...owner);
  const attributes = auditMesh(geometry, roof);
  assert.equal(attributes.physicalInputs, old.physicalInputs);
  const compose = source => composeTerrainMesh(source, runtime, empty, null, ...owner);
  const mesh = compose(terrain);
  const bytes = validateUpperSectionGeometry(mesh.vertices, water, mesh.indices, undefined, mesh.roofInstances);
  assert.equal(admitUpperGpuBatch(new Map(), [{ key, section, ...mesh, water }]).staged, bytes);
  construction.registerUpperTradeCell(...geometry[0].at);
  assert.deepEqual(construction.validateUpperFurnishings(), [{ key, bytes }]);
  const staging = terrain.buffer.byteLength + roof.vertices.buffer.byteLength + roof.indices.buffer.byteLength +
    pack3RoofInstanceBytes(roof.roofInstances) + roof.roofInstanceScratchBytes + mesh.vertices.buffer.byteLength + mesh.indices.buffer.byteLength;
  const pad = overflow => {
    const source = new Float32Array(terrain.length + (UPPER_STAGE_BYTES - staging) / 4 + overflow);
    source.set(terrain);
    return source.subarray(0, terrain.length);
  };
  assert.deepEqual(compose(pad(0)), mesh);
  assert.throws(() => compose(pad(1)), UpperTerrainBudgetExceeded);
  const coldWorld = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR)));
  const cold = createPack3LiveBridge(coldWorld, storage, options);
  assert.equal(cold.blocked, null);
  assert.equal(cold.runtime.size(), rows.length);
  assert.equal(cold.runtime.serialize(), runtime.serialize());
  assert.deepEqual(composeTerrainMesh(meshChunk(coldWorld, ...owner), cold.runtime, empty, null, ...owner), mesh);
  assert.deepEqual(coldWorld.save(), originalSave);
  assert.deepEqual(world.save(), originalSave);
  return { seed, owner, top: 115, exactStagingBoundary: true, coldBuffersMatch: true,
    staging, committedAndMetalBytes: bytes, settlementReceivingBytes: bytes,
    terrainSha256: hash(Buffer.from(terrain.buffer, terrain.byteOffset, terrain.byteLength)), attributes };
}

