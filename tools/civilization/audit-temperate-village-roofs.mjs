import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { meshPack3PhysicalAsset, createPack3RuntimeStage, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { CHUNK_SIZE, chunkCoord } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, ...extra] = process.argv.slice(2);
assert.ok(builder && !extra.length, 'Pass the pinned Builder checkout');
const { builderHead, inherited } = await openPinnedBuilderSources(builder);
const seed = 180;
const world = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const before = world.save();
const sources = [
  { id: 'r1:house:temperate:small:001', version: 'efb56353ef4fa9c23cfbc65c43cf23d8dfc3f59e6122aeb082cd7ee0fbf7bbf0',
    origin: [3370, 8, -1104] },
  { id: 'r1:house:temperate:small:002', version: 'ed2c0a885d59b0f09f5a716746527357833fca385b840d7d0c6054c073a10593',
    origin: [3470, 11, -1025] },
];

function verticesByOwner(roof, offsetX, offsetZ) {
  const owners = new Map();
  for (const { at: [x, y, z], vertices } of roof) {
    const key = [chunkCoord(x + offsetX), chunkCoord(z + offsetZ), runtimeSectionForY(y)].join(',');
    owners.set(key, (owners.get(key) ?? 0) + vertices);
  }
  return owners;
}

const refusals = [];
for (const { id, version, origin } of sources) {
  const { blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
  assert.equal(createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'), version);
  assert.equal(fixture, null);
  assert.equal(await inherited.loadBlueprint(id, { settlement: 'village', version }), null);
  const roof = blueprint.placements.filter(row => row.asset === 'pack3:023').map(row => ({
    asset: row.asset, orientation: row.orientation, at: row.at.map((value, axis) => value + origin[axis]),
  }));
  assert.ok(roof.length > 0);
  const candidate = createPack3RuntimeStage(world);
  assert.throws(() => candidate.placeMany(roof), /Pack 3 physical chunk GPU budget exceeded/);
  assert.equal(candidate.size(), 0);

  const measuredRoof = roof.map(({ at, asset, orientation }) =>
    ({ at, vertices: meshPack3PhysicalAsset(asset, orientation).vertexCount }));
  let minimumPeak = Infinity;
  for (let dz = 0; dz < CHUNK_SIZE; dz++) for (let dx = 0; dx < CHUNK_SIZE; dx++) {
    const peak = Math.max(...verticesByOwner(measuredRoof, dx, dz).values());
    minimumPeak = Math.min(minimumPeak, peak);
  }
  assert.ok(minimumPeak > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT);
  refusals.push({ id, title: blueprint.title, sourceVersion: version, origin, roofCells: roof.length,
    roofElevations: [...new Set(roof.map(row => row.at[1]))].sort((a, b) => a - b),
    proposedPlacementOwnerVertices: Object.fromEntries(verticesByOwner(measuredRoof, 0, 0)),
    horizontalOwnerOffsets: CHUNK_SIZE ** 2, minimumPeakOwnerVertices: minimumPeak,
    nativePlacementRefused: true, retainedPack3Cells: candidate.size() });
}
assert.deepEqual(world.save(), before);
console.log(JSON.stringify({ builderHead, generator, seed, vertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
  refusals, sourceWorldRetained: true }, null, 2));
