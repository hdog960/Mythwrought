import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { meshManual14Chunk } from '../src/builder-assets/manual14-mesh.mjs';
import { pack3RoofInstanceBytes } from '../src/builder-assets/pack3-roof-instancing.mjs';
import { meshPack3PhysicalAsset, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
  PACK3_RUNTIME_INDEX_INPUT_LIMIT } from '../src/builder-assets/pack3-runtime.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { sectionChunkRadius, sectionWindow, surfaceOpeningNearby } from '../src/depth.mjs';
import { meshDepthSection } from '../src/depth-mesh.mjs';
import { pack2WaterSectionVertices } from '../src/pack2-integration.mjs';
import { combineTerrainVertices, composeTerrainMesh } from '../src/terrain-mesh-composition.mjs';
import { chunkCoord, chunkWindow, collides, meshChunk } from '../src/voxel.mjs';
import { admitUpperGpuBatch, terrainGpuChunkBytes, upperGpuStats, validateUpperSectionGeometry } from '../src/world-height-budget.mjs';
import { physicalBodyRegions, physicalEditKeys, runtimeMeshKey, runtimeSectionForY, upperOccupancy } from '../src/world-height.mjs';
import { planHeightStream } from '../src/world-height-stream.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';

const [output] = process.argv.slice(2);
assert.ok(output, 'Pass a fresh report path.');
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-16/', import.meta.url);
const started = performance.now();
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const bundle = await readFile(new URL('business-v1331-cloverstead-thistle-extension.json.gz', evidence));
const installed = await readFile(new URL('business-v1331-cloverstead-publican-stock.json', evidence));
assert.equal(sha256(bundle), '7051e887d6c240a33c8539d60edc1f712acd2cdbd6750e1b3af0153f8aac380d');
assert.equal(sha256(installed), '18b16ebce081d7c9256f4c9ea4bb81be304fef51c98882fdd9258fb4586dc349');
const { record, report } = JSON.parse(gunzipSync(bundle));
const live = JSON.parse(installed);
assert.equal(sha256(record), report.native.stage.sha256);
assert.deepEqual(live.saved, live.independentCold);
assert.equal(live.independentCold.revision, 3);
assert.equal(live.stoppedOrigin, 'ECONNREFUSED');
const scope = villagePlacementStageScope(record);
const { stage } = openVillagePlacementStage(record, scope);
assert.deepEqual(stage.plots.at(-1), live.independentCold.finalPlots.at(-1));
assert.deepEqual(Object.fromEntries(Object.entries(stage.staged).map(([owner, [raw]]) => [owner, sha256(raw ?? '')])),
  live.independentCold.primary);

function rows(image, owner) {
  const raw = image[owner]?.[0];
  if (!raw) return new Map();
  const document = JSON.parse(raw);
  return new Map((document.edits ?? document.cells ?? document.entries).map(row => {
    const cell = Array.isArray(row) ? row.slice(0, 3) : row.at;
    return [cell.join(','), JSON.stringify(row)];
  }));
}

const changed = new Set();
const counts = {};
for (const owner of ['base', 'pack2', 'manual14', 'pack3', 'pack5']) {
  const before = rows(stage.before, owner), after = rows(stage.staged, owner);
  for (const key of new Set([...before.keys(), ...after.keys()]))
    if (before.get(key) !== after.get(key)) changed.add(key);
  counts[owner] = { before: before.size, after: after.size };
}
const affected = new Set([...changed].flatMap(key => physicalEditKeys(...key.split(',').map(Number))));
const result = await inspectSavedVillageStage(record, world => {
  const measured = new Map(), rawRoofVertices = new Map();
  for (const { at: [x, y, z], asset, yaw, authoredRoof } of world.pack3Runtime.entries()) {
    const key = runtimeMeshKey(chunkCoord(x), chunkCoord(z), runtimeSectionForY(y));
    const { vertexCount } = meshPack3PhysicalAsset(asset, yaw, authoredRoof);
    rawRoofVertices.set(key, (rawRoofVertices.get(key) ?? 0) + vertexCount);
  }
  function mesh(cx, cz, section) {
    const key = runtimeMeshKey(cx, cz, section);
    if (measured.has(key)) return measured.get(key);
    const terrain = section > 0 && !upperOccupancy(world, key) ? new Float32Array() :
      section < 0 ? meshDepthSection(world, cx, cz, section, undefined, world.base.aetherwildsGatewayMaterial) :
        meshChunk(world, cx, cz, section);
    const fittings = meshManual14Chunk(world.manual14Layer, cx, cz, section);
    const furniture = section > 0 ? world.pack5Layer.upperMesh(key) : null;
    const composed = composeTerrainMesh(terrain, world.pack3Runtime, fittings.opaque, furniture,
      cx, cz, section, fittings.packedOpaque, fittings.indexedOpaque, { reuseSurfaceSource: true });
    const naturalWater = pack2WaterSectionVertices(world, cx, cz, section);
    const water = fittings.packedOpaque || fittings.indexedOpaque ? naturalWater :
      combineTerrainVertices(naturalWater, fittings.transparent);
    const { vertices, indices, roofInstances, indexedRoofSelectors, styledOpaque } = composed;
    const guarded = section > 0 || Boolean(roofInstances);
    const validatedBytes = guarded ? validateUpperSectionGeometry(vertices, water, indices, fittings.packedOpaque,
      roofInstances, indexedRoofSelectors, styledOpaque) : null;
    const entry = { key, section, count: vertices.length / 9, waterCount: water.length / 9,
      indexCount: styledOpaque ? 0 : (indices?.length ?? 0), manualVertices: fittings.vertices,
      roofInputVertices: rawRoofVertices.get(key) ?? 0,
      ...(roofInstances && { instancedRoof: { bytes: pack3RoofInstanceBytes(roofInstances, indexedRoofSelectors) + indices.byteLength } }),
      ...(fittings.packedOpaque && { packedOpaque: { bytes: fittings.packedOpaque.vertices.byteLength + fittings.packedOpaque.indices.byteLength } }),
      ...(styledOpaque && { styledOpaque: { bytes: styledOpaque.geometryBytes } }) };
    const budget = { ...entry, bytes: terrainGpuChunkBytes(entry), validatedBytes };
    measured.set(key, budget);
    return budget;
  }
  const affectedSections = [...affected].sort().map(key => {
    const upper = key.startsWith('sky:');
    const [cx, cz, index = 0] = (upper ? key.slice(4) : key).split(',').map(Number);
    const section = upper ? index + 1 : index;
    assert.equal(runtimeMeshKey(cx, cz, section), key);
    const composed = mesh(cx, cz, section);
    const compactRoof = world.pack3Runtime.compactChunkMesh(cx, cz, section);
    if (!compactRoof?.vertices) return composed;
    const compact = { vertices: compactRoof.vertices.length / 9, inputs: compactRoof.indices.length,
      bytes: compactRoof.vertices.byteLength + compactRoof.indices.byteLength };
    assert.ok(compact.vertices <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT);
    assert.ok(compact.inputs <= PACK3_RUNTIME_INDEX_INPUT_LIMIT);
    assert.ok(compact.bytes <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT * 9 * Float32Array.BYTES_PER_ELEMENT);
    return { ...composed, compactRoof: compact };
  });
  const positions = [...report.approach.routes[0], [1994, 10, 332]];
  const distinctViews = new Map();
  for (const [x, feet, z] of positions) {
    const player = { x: x + .5, feet, z: z + .5 };
    assert.equal(collides(world, player.x, feet, player.z), false);
    const sections = sectionWindow(feet, surfaceOpeningNearby(world, player.x, player.z));
    const legacy = sections.flatMap(section => chunkWindow(player.x, player.z, sectionChunkRadius(section, sections[0]))
      .map(chunk => ({ ...chunk, section })));
    const view = planHeightStream(world, player, legacy);
    const resident = new Map(view.map(({ cx, cz, section }) => [runtimeMeshKey(cx, cz, section), mesh(cx, cz, section)]));
    for (const { key } of physicalBodyRegions(player)) assert.ok(resident.has(key), 'Missing body owner ' + key);
    admitUpperGpuBatch(resident, []);
    distinctViews.set([...resident.keys()].sort().join(';'), { resident: resident.size, upper: upperGpuStats(resident) });
  }
  return { affectedSections, views: [...distinctViews.values()], testedPositions: positions.length,
    composedSections: measured.size };
}, { allowCompactPack1: true });
const evidenceReport = { scope, sourceVersion: report.sourceVersion, stageSha256: report.native.stage.sha256,
  exactColdPrimary: live.independentCold.primary, manifest: live.manifest, changedCells: changed.size,
  counts, ...result, milliseconds: Math.round(performance.now() - started) };
await writeFile(output, JSON.stringify(evidenceReport, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(evidenceReport, null, 2));
