import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createPack3RuntimeStage, meshPack3PhysicalAsset, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT }
  from '../../src/builder-assets/pack3-runtime.mjs';
import { buildSunreedKitchenMount } from '../../src/building-pool/unified/sunreed-kitchen-mount.mjs';
import { buildSunreedNativeRoofDoorOverlay } from '../../src/building-pool/unified/sunreed-native-roof.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR, restoreFourRegionWorld }
  from '../../src/manual-biomes/profile-world.mjs';
import { CHUNK_SIZE, meshChunk } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { planHearthTerrain, replayHearthFixture, stageHearthFoundation } from './native-hearth-fixture.mjs';

const docs = new URL('../../docs/building-pool/unified/', import.meta.url);
const authored = JSON.parse(await readFile(new URL('authored-sunreed.json', docs)));
const source = authored.kitchenMountSource ?? authored.rows[0];
const blueprint = buildSunreedKitchenMount();
const hash = data => createHash('sha256').update(data).digest('hex');
assert.equal(hash(JSON.stringify(blueprint)), source.version);

const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
const world = new FourRegionWorld(profile.seed, profile);
const baseline = world.save();
const origin = [361, 11, -130];
const [x, y, z] = origin;
const turns = 1;
const { depth } = blueprint.footprint;
const { plan, contactColumns, approach } = planHearthTerrain(world, blueprint, {
  sourceVersion: source.version, origin, turns, maxFoundationCells: 2100,
});
assert.deepEqual(plan.entrances, [{ at: [387, 12, -116], facing: 'east', road: true }]);
assert.equal(plan.foundationCells, 1552);
assert.equal(plan.foundation.length, 753);
assert.equal(approach.length, 5);
assert.deepEqual(world.save(), baseline);
const staged = stageHearthFoundation(baseline, profile, plan);
const save = staged.save();
assert.equal(save.edits.length, plan.foundationCells);
const restarted = restoreFourRegionWorld(JSON.parse(JSON.stringify(save)), profile);
assert.deepEqual(restarted.save(), save);
const sampleChunk = [Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)];
const preSaveMesh = meshChunk(staged, ...sampleChunk);
const postSaveMesh = meshChunk(restarted, ...sampleChunk);
assert.ok(postSaveMesh.byteLength > 0);
assert.deepEqual(postSaveMesh, preSaveMesh);

const roof = blueprint.placements.filter(cell => cell.asset.startsWith('pack3:'));
const roofStage = createPack3RuntimeStage(world, { worldId: 'unified-sunreed-terrain-audit' });
const rotatedRoof = roof.map(({ asset, at: [a, b, c] }) => ({
  asset, at: [x + depth - 1 - c, y + b, z + a], orientation: 'east',
}));
assert.throws(() => roofStage.placeMany(rotatedRoof), /Roof-surface rotations 109–112 are not certified/);
const northRoof = roof.map(({ asset, at: [a, b, c], orientation }) => ({
  asset, at: [x + a, y + b, z + c], orientation,
}));
assert.throws(() => roofStage.placeMany(northRoof), /Pack 3 physical chunk GPU budget exceeded/);
assert.equal(roofStage.size(), 0);
assert.deepEqual(world.save(), baseline);
const vertexBuckets = new Map();
for (const { asset, at: [x, y, z], orientation } of northRoof) {
  const key = [Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE), runtimeSectionForY(y)].join(',');
  const count = meshPack3PhysicalAsset(asset, orientation).vertexCount;
  vertexBuckets.set(key, count + (vertexBuckets.get(key) ?? 0));
}

const successor = buildSunreedNativeRoofDoorOverlay();
const nativeVersion = hash(JSON.stringify(successor.original));
if (authored.kitchenMountSource) assert.equal(nativeVersion, authored.rows[0].version);
const successorRoof = successor.original.placements.filter(cell => cell.role === 'roof');
assert.deepEqual(successorRoof.map(cell => cell.at), roof.map(cell => cell.at));
assert.ok(successorRoof.every(cell => cell.asset === 'live:wood' && cell.occupancy.kind === 'full-cell'));
assert.deepEqual(successor.original.portals, blueprint.portals);
assert.deepEqual(successor.original.walkable, blueprint.walkable);
const nativeSuccessor = replayHearthFixture(staged, profile, successor, plan);
assert.deepEqual(world.save(), baseline);

const output = {
  scope: 'Actual V6 desert terrain, schema-1 replay, foundation chunk remesh, Pack3 refusal and isolated native replay of a same-ID roof and mount repair.',
  canonicalId: blueprint.id, sourceVersion: source.version, profile, origin, turns,
  bounds: plan.bounds, contactColumns, fillColumns: plan.foundation.length,
  fillVoxels: plan.foundationCells, entrances: plan.entrances, naturalRoadApproach: approach,
  savedFillOnly: { schema: save.schema, edits: save.edits.length, sha256: hash(JSON.stringify(save)),
    sampleChunk, meshBytesAfterReload: postSaveMesh.byteLength },
  roofHold: { placements: roof.length, rejectedQuarterTurn: turns, rejection: 'uncertified Pack3 roof yaw',
    northOrientationChunkVertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
    northOrientationMaxChunkVertices: Math.max(...vertexBuckets.values()),
    northOrientationOverBudgetChunks: [...vertexBuckets.values()].filter(n => n > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT).length,
    registeredRoofCells: roofStage.size() },
  nativeSuccessor,
};
const target = new URL('qualification/sunreed-terrain-audit.json', docs);
const contents = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) {
  assert.equal(contents, await readFile(target, 'utf8'));
} else {
  await writeFile(target, contents);
}
console.log(`Terrain plan and native Sunreed successor replay passed with ${save.edits.length} foundation fill cells.`);
