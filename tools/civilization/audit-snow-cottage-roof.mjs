import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createPack3LiveBridge } from '../../src/builder-assets/pack3-live.mjs';
import { PACK3_RUNTIME_CHUNK_VERTEX_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { chunkCoord } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, ...extra] = process.argv.slice(2);
assert.ok(builder && !extra.length, 'Pass the exact Builder checkout');
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ inherited, builderHead }, { createHearthFixtureContract }, { planBuildingPlacement }] = await Promise.all([
  openPinnedBuilderSources(builder), load('tools/building-pool/fixture-placement-contracts.mjs'),
  load('src/building-pool/unified/placement.mjs'),
]);
const canonicalId = 'r1:house:snow:small:001';
const { sourceVersion } = inherited.get(canonicalId);
const { blueprint } = await inherited.inspectPlacementSource(canonicalId, sourceVersion);
const hash = data => createHash('sha256').update(data).digest('hex');
assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
const contract = createHearthFixtureContract(blueprint, { sourceVersion, turns: 0,
  maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4 });
const seed = 180;
const makeWorld = () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const world = makeWorld();
const site = discoverSettlementSite(world, -3, 0);
assert.equal(site?.biome, 'snow');
const original = world.save(), originalPack2 = world.pack2Snapshot();
const exactOrigin = [-1895, 14, 360];
const [x, y, z] = exactOrigin;
const [width, , depth] = contract.dimensions;
const { candidate } = surveyHearthVillagePlot(world, site, contract, planBuildingPlacement, {
  centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]], radius: 2, stride: 2,
  supportApproach: true,
  acceptPlacement: ({ plan }) => plan.origin.every((value, axis) => value === exactOrigin[axis]),
});
assert.ok(candidate);

const records = blueprint.placements.filter(cell => cell.asset.startsWith('pack3:')).map(cell => {
  const shape = resolveManualFivePackAsset(cell.asset, { orientation: cell.orientation === 'none' ? 'north' : cell.orientation });
  return { at: cell.at.map((value, axis) => value + exactOrigin[axis]), asset: cell.asset, orientation: shape.orientation };
});
const saved = new Map();
const storage = { getItem: name => saved.get(name) ?? null, setItem: (name, value) => saved.set(name, value),
  removeItem: name => saved.delete(name) };
const originalRoof = createPack3LiveBridge(world, storage);
assert.equal(originalRoof.runtime.placeMany(records), records.length);
const raw = originalRoof.runtime.serialize();
storage.setItem(originalRoof.key, raw);
const reopenedWorld = makeWorld();
const reopened = createPack3LiveBridge(reopenedWorld, storage);
assert.equal(reopened.blocked, null);
assert.equal(reopened.runtime.serialize(), raw);
const owners = new Map();
for (const { at } of records) {
  const key = [chunkCoord(at[0]), chunkCoord(at[2]), runtimeSectionForY(at[1])];
  owners.set(key.join(','), key);
}
const meshes = [];
for (const [owner, coordinates] of owners) {
  const mesh = reopened.runtime.chunkMesh(...coordinates, { maxVertices: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT });
  assert.deepEqual(mesh, originalRoof.runtime.chunkMesh(...coordinates, { maxVertices: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT }));
  assert.ok(mesh.length > 0);
  meshes.push({ owner, vertices: mesh.length / 9, sha256: hash(new Uint8Array(mesh.buffer)) });
}
assert.deepEqual(world.save(), original);
assert.deepEqual(world.pack2Snapshot(), originalPack2);
assert.deepEqual(reopenedWorld.save(), original);
console.log(JSON.stringify({ builderHead, canonicalId, sourceVersion, site, plan: candidate.plan,
  approach: candidate.approaches, approachFill: candidate.approachFill, roofCells: records.length,
  roofSidecarSha256: hash(raw), peakVertices: Math.max(...meshes.map(row => row.vertices)), meshes,
  exactColdRoof: true, nativeTerrainPreserved: true }, null, 2));
