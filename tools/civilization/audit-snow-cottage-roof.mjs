import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createPack3LiveBridge } from '../../src/builder-assets/pack3-live.mjs';
import { PACK3_RUNTIME_CHUNK_VERTEX_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { chunkCoord } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillagePlot } from './village-plot-replay.mjs';

const [builder, ...extra] = process.argv.slice(2);
const stagePath = extra[0]?.startsWith('--cottage-stage=') ? extra[0].slice('--cottage-stage='.length) : null;
assert.ok(builder && extra.length === Number(Boolean(stagePath)), 'Pass the exact Builder checkout and optional --cottage-stage=PATH');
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
const surveyOptions = {
  centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]], radius: 2, stride: 2,
  supportApproach: true,
  acceptPlacement: ({ plan }) => plan.origin.every((value, axis) => value === exactOrigin[axis]),
};
const { candidate } = surveyHearthVillagePlot(world, site, contract, planBuildingPlacement, surveyOptions);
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
let cottage;
if (stagePath) {
  const [{ buildHearthsDoorSuccessor, hearthsDoorCrossing }, { auditM1PhysicalSources }] = await Promise.all([
    load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
    load('src/building-pool/roadmap-1a/m1-physical-sources.mjs'),
  ]);
  const sourceAudit = auditM1PhysicalSources(blueprint);
  assert.deepEqual(sourceAudit.errors, []);
  const physicalVariants = new Map(sourceAudit.descriptors.filter(row => row.startsWith('pack5:')).map(row => {
    const [asset, facing, variant] = row.split('/');
    return [asset + '/' + facing, variant];
  }));
  const doors = buildHearthsDoorSuccessor(blueprint);
  const mount = { asset: 'pack4:064', at: [2, 1, 2], originalFacing: 'north',
    supportedFacing: 'south', wallAt: [2, 1, 1] };
  assert.equal(blueprint.placements.find(cell => cell.at.join(',') === mount.wallAt.join(','))?.asset, 'live:wood');
  const wallFixture = resolveManualFivePackAsset(mount.asset, { orientation: mount.supportedFacing });
  assert.deepEqual(wallFixture.supportOffsets.map(offset => mount.at.map((n, i) => n + offset[i])), [mount.wallAt]);
  const overlay = { ...doors, staticPlacements: doors.staticPlacements.map(cell => {
    if (cell.asset === mount.asset && cell.at.join(',') === mount.at.join(',')) {
      assert.equal(cell.orientation, mount.originalFacing);
      return { ...cell, orientation: mount.supportedFacing };
    }
    if (!cell.asset.startsWith('pack5:') || cell.variant) return cell;
    const variant = physicalVariants.get(cell.asset + '/' + cell.orientation);
    assert.ok(variant, 'Source Pack 5 fixture variant');
    return { ...cell, variant };
  }) };
  const fresh = makeWorld();
  const prepared = prepareHearthVillagePlacement(() => fresh, site, contract, planBuildingPlacement, candidate, surveyOptions);
  assert.ok(prepared.ok, prepared.reason);
  let placement;
  const replay = await replayVillagePlot({ world: fresh, overlay, plan: candidate.plan,
    approach: candidate.approaches[0], approachFill: candidate.approachFill, doorCrossing: hearthsDoorCrossing, site,
    measureUpper: true, placementPreflight: prepared, capture: record => { placement = record; } });
  assert.equal(replay.pack3Cells, records.length);
  assert.equal(replay.pack5Instances, physicalVariants.size);
  await writeFile(stagePath, JSON.stringify({ placement }), { flag: 'wx' });
  const { origin, turns, entrances, foundationCells } = candidate.plan;
  cottage = { seed, accepted: { origin, turns, entrances, foundationCells }, replay, placementSha256: hash(placement),
    pack5SourceVariants: Object.fromEntries(physicalVariants), mount };
}
console.log(JSON.stringify({ builderHead, canonicalId, sourceVersion, site, plan: candidate.plan,
  approach: candidate.approaches, approachFill: candidate.approachFill, roofCells: records.length,
  roofSidecarSha256: hash(raw), peakVertices: Math.max(...meshes.map(row => row.vertices)), meshes,
  exactColdRoof: true, nativeTerrainPreserved: true, ...cottage }, null, 2));
