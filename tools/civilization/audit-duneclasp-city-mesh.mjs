import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { meshManual14Chunk } from '../../src/builder-assets/manual14-mesh.mjs';
import { sectionChunkRadius, sectionWindow, surfaceOpeningNearby } from '../../src/depth.mjs';
import { meshDepthSection } from '../../src/depth-mesh.mjs';
import { desertSeamEditAffectedChunks } from '../../src/manual-biomes/desert-seam-invalidation.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { chunkCoord, chunkWindow, collides, meshChunk } from '../../src/voxel.mjs';
import { admitUpperGpuBatch, createUpperBatchBuilder, upperGpuStats, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { physicalBodyRegions, runtimeEditSections, runtimeMeshKey, runtimeSectionForY, upperOccupancy } from '../../src/world-height.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, stagePath, ...extra] = process.argv.slice(2);
assert.ok(builder && stagePath && !extra.length, 'Pass the pinned Builder checkout and regenerated wall stage.');
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const [{ inherited, builderHead }, { placement }, native, siting, compact] = await Promise.all([
  openPinnedBuilderSources(builder), read(stagePath), read(new URL('v318-duneclasp-city-native.json', archive)),
  read(new URL('v318-duneclasp-city-siting.json', archive)), read(new URL('v319-duneclasp-compact-native.json', archive)),
]);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
assert.equal(builderHead, native.builderHead);
assert.equal(sha256(placement), compact.materialized.placementSha256);
const wall = await inherited.inspectBlueprint(native.canonicalId, native.version);
assert.equal(sha256(JSON.stringify(wall)), native.version);
const { accepted: { approaches } } = siting.explored.find(row => row.accepted);
assert.equal(native.turns, 2);
const [ox, oy, oz] = native.origin;
const orient = (x, y, z) => [ox + wall.envelope.width - x, oy + y, oz + wall.envelope.depth - z];

const report = await inspectSavedVillageStage(placement, (world, image) => {
  assert.equal(sha256(JSON.stringify(image)), native.constructionSha256);
  assert.equal(Object.hasOwn(image, 'pack3'), false);
  const empty = new Float32Array();
  const combine = (first, second) => {
    if (!second.length) return first;
    const result = new Float32Array(first.length + second.length);
    result.set(first);
    result.set(second, first.length);
    return result;
  };
  function sectionMesh(cx, cz, section) {
    const key = runtimeMeshKey(cx, cz, section);
    const fixtures = meshManual14Chunk(world.manual14Layer, cx, cz, section);
    const terrain = section > 0 && !upperOccupancy(world, key) ? empty :
      section < 0 ? meshDepthSection(world, cx, cz, section, undefined, world.base.aetherwildsGatewayMaterial) :
        meshChunk(world, cx, cz, section);
    let vertices = combine(terrain, fixtures.opaque);
    if (section > 0) vertices = combine(vertices, world.pack5Layer.upperMesh(key));
    return { key, section, vertices, water: combine(pack2WaterSectionVertices(world, cx, cz, section), fixtures.transparent) };
  }
  const measured = new Map();
  const meshDigest = createHash('sha256');
  function measure(cx, cz, section, digest) {
    const key = runtimeMeshKey(cx, cz, section);
    if (measured.has(key)) return measured.get(key);
    const { vertices, water } = sectionMesh(cx, cz, section);
    if (section > 0) validateUpperSectionGeometry(vertices, water);
    const counts = { section, count: vertices.length / 9, waterCount: water.length / 9 };
    measured.set(key, counts);
    if (digest) {
      digest.update(key);
      for (const data of [vertices, water]) digest.update(Buffer.from(data.buffer, data.byteOffset, data.byteLength));
    }
    return counts;
  }
  const affected = new Map();
  for (const [x, y, z] of world.save().edits) {
    const section = runtimeSectionForY(y), cx = chunkCoord(x), cz = chunkCoord(z);
    affected.set(runtimeMeshKey(cx, cz, section), [cx, cz, section]);
  }
  let maximumWallUpperBytes = 0;
  for (const coords of affected.values()) {
    const { count, waterCount, section } = measure(...coords, meshDigest);
    if (section > 0) maximumWallUpperBytes = Math.max(maximumWallUpperBytes, (count + waterCount) * 36);
  }
  function viewPlan([x, feet, z]) {
    const viewer = { x, feet, z };
    const sections = sectionWindow(feet, surfaceOpeningNearby(world, x, z));
    const legacy = sections.flatMap(section =>
      chunkWindow(x, z, sectionChunkRadius(section, sections[0])).map(chunk => ({ ...chunk, section })));
    const plan = planHeightStream(world, viewer, legacy);
    assert.ok(plan.length <= 25);
    const chosen = new Map(plan.map(({ cx, cz, section }) => [runtimeMeshKey(cx, cz, section), measure(cx, cz, section)]));
    for (const { key } of physicalBodyRegions(viewer)) assert.ok(chosen.has(key), 'Missing physical body owner ' + key);
    admitUpperGpuBatch(chosen, []);
    return chosen;
  }
  const positions = wall.navigation.nodes.map(({ x, y, z }) => orient(x + .6, y, z + .5));
  for (const { threshold, lane } of approaches) for (const [x, y, z] of [threshold, ...lane])
    positions.push([x + .4, y, z + .5]);
  let maximumOwners = 0, maximumUpperOwners = 0, maximumUpperResidentBytes = 0;
  for (const point of positions) {
    assert.equal(collides(world, ...point), false, 'Original navigation position overlaps current terrain ' + point);
    const view = viewPlan(point);
    const { owners, bytes } = upperGpuStats(view);
    maximumOwners = Math.max(maximumOwners, view.size);
    maximumUpperOwners = Math.max(maximumUpperOwners, owners);
    maximumUpperResidentBytes = Math.max(maximumUpperResidentBytes, bytes);
  }
  const originalGates = world.pack2Snapshot();
  const nodes = new Map(wall.navigation.nodes.map(row => [row.id, row]));
  const gates = wall.gateAssemblies.map(({ openingId, cells }) => {
    const { x, y, z } = nodes.get(openingId);
    const resident = viewPlan(orient(x + .6, y, z + .5));
    const panels = cells.map(([x, y, z]) => orient(x + 1, y, z + 1));
    const neighbors = new Map();
    for (const [x, y, z] of panels) for (const section of runtimeEditSections(y))
      for (const { cx, cz } of desertSeamEditAffectedChunks(world, x, z, y)) {
        const key = runtimeMeshKey(cx, cz, section);
        if (resident.has(key)) neighbors.set(key, [cx, cz, section]);
      }
    const originals = new Map([...neighbors].map(([key, coords]) => [key, sectionMesh(...coords)]));
    for (const at of panels) {
      assert.ok(world.getPack2State(...at).open);
      assert.ok(world.updatePack2State(...at, { ...world.getPack2State(...at), open: false }));
    }
    const batch = createUpperBatchBuilder(key => resident.has(key));
    let changed = 0;
    for (const [key, coords] of neighbors) {
      const closed = sectionMesh(...coords);
      if (sha256(Buffer.from(closed.vertices.buffer)) !== sha256(Buffer.from(originals.get(key).vertices.buffer))) changed++;
      assert.deepEqual(closed.water, originals.get(key).water);
      batch.add(closed);
    }
    assert.ok(changed > 0);
    const budget = admitUpperGpuBatch(resident, batch.finish());
    for (const at of panels) assert.ok(world.updatePack2State(...at, { ...world.getPack2State(...at), open: true }));
    for (const [key, coords] of neighbors) assert.deepEqual(sectionMesh(...coords), originals.get(key));
    return { openingId, affectedResidentOwners: neighbors.size, changedMeshOwners: changed, budget, exactReopen: true };
  });
  assert.deepEqual(world.pack2Snapshot(), originalGates);
  return { wallOwners: affected.size, allMeasuredOwners: measured.size, maximumWallUpperBytes,
    wallMeshSha256: meshDigest.digest('hex'), navigationPositions: positions.length, maximumOwners, maximumUpperOwners,
    maximumUpperResidentBytes, gates };
});
console.log(JSON.stringify({ builderHead, scope: native.scope, sourceVersion: native.version,
  stageSha256: compact.materialized.placementSha256, ...report }, null, 2));
