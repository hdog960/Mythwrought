import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { authenticatePinnedBlueprint, openPinnedBuilderSources, readPinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { createManual14Layer } from '../src/builder-assets/manual14-layer.mjs';
import { manual14ChunkKey, meshManual14Chunk } from '../src/builder-assets/manual14-mesh.mjs';
import { biome130Block } from '../src/biome130-registry.mjs';
import { createPack5LiveAdapter } from '../src/pack5-integration/live-adapter.mjs';
import { pack2WaterSectionVertices } from '../src/pack2-integration.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, VoxelWorld, meshChunk } from '../src/voxel.mjs';
import { composeTerrainMesh } from '../src/terrain-mesh-composition.mjs';
import { runtimeMeshKey } from '../src/world-height.mjs';
import { UPPER_STAGE_BYTES, admitUpperGpuBatch, createUpperBatchBuilder, validateUpperSectionGeometry } from '../src/world-height-budget.mjs';

// node tests/civ-mixed-workshop-renderer-native.mjs <pinned-builder-root> <new-report.json> [authenticated-transfer-cache]
const [builder, output, transferCache] = process.argv.slice(2);
assert.ok(builder && output, 'Provide the frozen Builder checkout and a new report path');
const exactBase = '471ae2ddfec552f473947de73330b7a8d945b9a9';
const historicalPath = 'src/builder-assets/manual14-mesh.mjs';
const historicalBytes = execFileSync('git', ['show', exactBase + ':' + historicalPath]);
const historicalUrl = new URL('../' + historicalPath, import.meta.url);
const historical = historicalBytes.toString().replace(/(from\s+)(['"])(\.[^'"]+)\2/g,
  (_match, token, quote, name) => token + quote + new URL(name, historicalUrl).href + quote);
const before = await import('data:text/javascript;base64,' + Buffer.from(historical).toString('base64'));
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const fixtures = [
  { id: 'r3:blacksmith:desert:medium:1', origin: [4,16,4], section: [0,1,1], version: 'b613ecfcafdd6a8a65f4843c416fd7d3b5d63e782ae767ef66c89e02aef7ef2d' },
  { id: 'r3:blacksmith:desert:large:1', origin: [4,16,0], section: [0,1,1], version: '8ed5be2c79cc6979830ac7bc2791a8a536d6eb2c032fbe91394895e154e8715c' },
];
const bytes = view => Buffer.from(view.buffer, view.byteOffset, view.byteLength);
const sha = value => createHash('sha256').update(value).digest('hex');
const same = (actual, expected) => assert.ok(bytes(actual).equals(bytes(expected)), 'Ordered vertex attribute bytes differ');
const extent = parts => parts.reduce((total, part) => total + part.length, 0);

function expanded({ vertices, indices }) {
  if (!indices) return vertices;
  const raw = new Float32Array(indices.length * 9);
  for (const [i, value] of indices.entries()) raw.set(vertices.subarray(value * 9, value * 9 + 9), i * 9);
  return raw;
}

function mountFurnishings(world) {
  const adapter = createPack5LiveAdapter(world, { upperRebuild: () => {} });
  world.pack5Layer = adapter.layer;
  return adapter.layer;
}

function mountOriginal(cells) {
  const world = new Pack2LiveWorld(new VoxelWorld(180));
  const manual = [], furniture = [];
  let legacy = 0, pack2 = 0;
  for (const row of cells) {
    if (row.asset.startsWith('builtin:') || row.asset.startsWith('biome130:')) {
      const material = row.asset === 'builtin:stone' ? BLOCK.STONE : row.asset === 'builtin:wood' ? BLOCK.WOOD : biome130Block(row.asset).blockId;
      assert.equal(world.set(...row.at, material), true);
      legacy++;
      continue;
    }
    const shape = resolveManualFivePackAsset(row.asset, row);
    if (shape.sourcePack === 2) {
      assert.equal(world.placePack2(...row.at, shape.numericId, { rotation: shape.orientation }), true);
      pack2++;
    } else if (shape.sourcePack === 5) {
      furniture.push(row);
    } else {
      assert.ok(shape.sourcePack === 1 || shape.sourcePack === 4, 'Unverified original owner');
      manual.push({ ...row, shape, numericId: shape.numericId, orientation: shape.orientation,
        variant: shape.variant, sourcePack: shape.sourcePack });
    }
  }
  const layer = createManual14Layer(world, { allowCompactPack1: true });
  // Use the same canonical replay ordering as the saved fixture.
  manual.sort((a,b) => a.at[1]-b.at[1] || a.at[2]-b.at[2] || a.at[0]-b.at[0]);
  let historicalRefusal;
  assert.throws(() => before.validateManual14ChunkBudgets(manual, { allowCompactPack1: true }), error => {
    if (!(error instanceof before.Manual14ChunkBudgetExceeded)) return false;
    historicalRefusal = { section: error.sectionKey, reason: error.message };
    return true;
  });
  assert.equal(layer.placeMany(manual), manual.length);
  world.manual14Layer = layer;
  const pack5 = mountFurnishings(world);
  for (const row of furniture) {
    const result = pack5.place(row.asset, row.at, row.orientation, row.variant);
    assert.ok(result.ok, result.reason);
  }
  return { world, historicalRefusal, counts: { legacy, pack2, manual: manual.length, furniture: furniture.length } };
}

function coldWorld(original, cells) {
  const legacy = original.save(), pack2 = original.pack2Snapshot();
  const manual = original.manual14Layer.snapshot(), pack5 = original.pack5Layer.snapshot();
  const cold = new Pack2LiveWorld(VoxelWorld.restore(legacy), pack2.cells);
  cold.manual14Layer = createManual14Layer(cold, { allowCompactPack1: true });
  assert.equal(cold.manual14Layer.restore(manual), manual.entries.length);
  assert.equal(mountFurnishings(cold).restore(pack5), true);
  assert.deepEqual([cold.save(), cold.pack2Snapshot(), cold.manual14Layer.snapshot(), cold.pack5Layer.snapshot()],
    [legacy, pack2, manual, pack5]);
  for (const { at } of cells) {
    for (const kind of ['collision', 'selection']) {
      assert.deepEqual(cold.manual14Layer.readShape(...at, kind), original.manual14Layer.readShape(...at, kind));
    }
  }
  return cold;
}

function compose(world, [cx,cz,section]) {
  const key = runtimeMeshKey(cx,cz,section);
  const base = meshChunk(world,cx,cz,section);
  const manual = meshManual14Chunk(world.manual14Layer,cx,cz,section);
  const furniture = section > 0 ? world.pack5Layer.upperMesh(key) : null;
  const result = composeTerrainMesh(base,null,manual.opaque,furniture,cx,cz,section,manual.packedOpaque,manual.indexedOpaque);
  const naturalWater = pack2WaterSectionVertices(world,cx,cz,section);
  const water = new Float32Array(naturalWater.length + manual.transparent.length);
  water.set(naturalWater);
  water.set(manual.transparent,naturalWater.length);
  const geometry = { key, section, ...result, water, packedOpaque: manual.packedOpaque };
  const gpuBytes = section > 0 ? validateUpperSectionGeometry(result.vertices,water,result.indices,manual.packedOpaque) : 0;
  return { base, manual, furniture, geometry, gpuBytes };
}

function referenceManual(layer, section) {
  const rows = layer.entriesInSection(...section);
  // Each exact original stone piece uses the runtime's established compact-texture
  // variant. Its match to the whole mixed branch is compared at full byte width.
  const view = rows.map(row => {
    const maxVertices = row.sourcePack === 4 ? 12000 :
      row.asset === 'pack1:007' ? 36 : row.asset === 'pack1:010' ? 132 : 0;
    assert.ok(maxVertices, 'Unclassified material in frozen comparison');
    const part = before.meshManual14Chunk({ entries: () => [row], allowCompactPack1: true }, ...section, { maxVertices });
    assert.equal(part.transparent.length, 0);
    assert.equal(part.compactPack1, row.sourcePack === 1);
    return part.opaque;
  });
  return { view, rows };
}

function recordExact(current, layer, section) {
  const { base, manual, furniture, geometry, gpuBytes } = current;
  const mixed = manual.indexedOpaque;
  assert.ok(mixed);
  const { view, rows } = referenceManual(layer, section);
  const original = new Float32Array(extent(view));
  let cursor = 0;
  for (const part of view) {
    original.set(part,cursor);
    cursor += part.length;
  }
  same(expanded(mixed),original);
  const expected = new Float32Array(base.length + original.length + furniture.length);
  expected.set(base);
  expected.set(original,base.length);
  expected.set(furniture,base.length+original.length);
  same(expanded(geometry),expected);
  const storedVertices = mixed.vertices.length / 9;
  const manualBytes = mixed.vertices.byteLength + mixed.indices.byteLength;
  assert.ok(mixed.indices.length <= 24000 && storedVertices <= 12000 && manualBytes <= 432000);
  const buffers = new Set([base.buffer, manual.opaque.buffer, furniture.buffer, mixed.vertices.buffer, mixed.indices.buffer,
    geometry.vertices.buffer, geometry.indices.buffer]);
  const composeStagingBytes = [...buffers].reduce((total, buffer) => total + buffer.byteLength,0);
  assert.ok(composeStagingBytes <= UPPER_STAGE_BYTES);
  return { section, sourcePacks: [...new Set(rows.map(row => row.sourcePack))],
    manualOrderedInputs: mixed.indices.length, manualStoredVertices: storedVertices, manualBytes,
    gpuBytes, composeStagingBytes, manualExpandedSha256: sha(bytes(original)), composedExpandedSha256: sha(bytes(expected)),
    materialCodes: [...new Set(Array.from({length:storedVertices},(_,index) => mixed.vertices[index*9+8]))].sort() };
}

const results = [];
for (const fixture of fixtures) {
  const { id, origin, section, version } = fixture;
  const start = performance.now(), source = sources.get(id);
  assert.equal(source.version, version);
  const { blueprint, archiveRead } = await readPinnedBlueprint(inherited, source, transferCache);
  const payload = authenticatePinnedBlueprint(blueprint,source);
  const cells = originalModuleStaticPlacements(blueprint,version)
    .map(row => ({ ...row, at: row.at.map((value,axis) => value+origin[axis]) }));
  const { world, counts, historicalRefusal } = mountOriginal(cells);
  assert.equal(historicalRefusal.section, section.join(','));
  const cold = coldWorld(world,cells);
  const keys = [...new Set(cells.map(row => manual14ChunkKey(row.at)))].map(key => key.split(',').map(Number));
  const resident = createUpperBatchBuilder(key => key === runtimeMeshKey(...section));
  let maxSectionBytes = 0, furnishingSections = 0, measured;
  for (const key of keys) {
    const current = compose(world,key), reopened = compose(cold,key);
    same(expanded(current.geometry),expanded(reopened.geometry));
    if (current.manual.packedOpaque) {
      same(current.manual.packedOpaque.vertices,reopened.manual.packedOpaque.vertices);
      same(current.manual.packedOpaque.indices,reopened.manual.packedOpaque.indices);
    }
    same(current.geometry.water,reopened.geometry.water);
    furnishingSections += Number(current.furniture?.length > 0);
    maxSectionBytes = Math.max(maxSectionBytes,current.gpuBytes);
    resident.add(current.geometry);
    if (key.join(',') === section.join(',')) {
      measured = recordExact(current,world.manual14Layer,section);
      assert.deepEqual(recordExact(reopened,cold.manual14Layer,section),measured);
    }
  }
  assert.ok(measured && counts.furniture === 1 && resident.finish().length === 1);
  const upload = admitUpperGpuBatch(new Map(),resident.finish());
  assert.equal(upload.staged,measured.gpuBytes);
  results.push({ ...fixture, payload, archiveRead, counts, historicalRefusal, touchedSections: keys.length,
    upperSections: keys.filter(key => key[2] > 0).length,
    furnishingSections, maxSectionBytes, measured, upload, elapsedMs: Math.round(performance.now()-start) });
}
await writeFile(output, JSON.stringify({ exactBase, historicalMeshSha256: sha(historicalBytes), builderHead, builderTree,
  scope: 'Prepared native original mounts, cold sidecars, ordered float bytes, one bounded resident GPU upload model per pose',
  results },null,2)+'\n',{ flag: 'wx' });
console.log(results.map(({ id, measured }) => ({ id, ...measured })));

