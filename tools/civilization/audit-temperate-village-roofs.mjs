import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { meshPack3PhysicalAsset, createPack3RuntimeStage, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { CHUNK_SIZE, chunkCoord } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, ...extra] = process.argv.slice(2);
const compactRegions = extra[0] === '--compact-regions';
assert.ok(builder && (!extra.length || (compactRegions && extra.length === 1)),
  'Pass the pinned Builder checkout and optionally --compact-regions');
const { builderHead, inherited } = await openPinnedBuilderSources(builder);
const seed = 180;
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const world = compactRegions ? new Pack2LiveWorld(base) : base;
const before = world.save();
const pack2Before = world.pack2Snapshot?.();
const sources = compactRegions ? [
  { id: 'r1:house:snow:small:001', version: 'fe4f348ad2062c1e35a174e86d3b3c6ea52c99c30a84d855bae6620936bc39da',
    region: [1, -4], origin: [1240, 11, -2664] },
  { id: 'r1:house:enchanted-forest:small:001', version: '23e681323e93f5baef7fbd9e04ecddfe02ce005dfb746e4a08f23f264824b1eb',
    region: [0, -1], origin: [474, 10, -487] },
] : [
  { id: 'r1:house:temperate:small:001', version: 'efb56353ef4fa9c23cfbc65c43cf23d8dfc3f59e6122aeb082cd7ee0fbf7bbf0',
    origin: [3370, 8, -1104] },
  { id: 'r1:house:temperate:small:002', version: 'ed2c0a885d59b0f09f5a716746527357833fca385b840d7d0c6054c073a10593',
    origin: [3470, 11, -1025] },
];

const loadBuilder = path => import(pathToFileURL(resolve(builder, path)));
const planner = compactRegions ? await loadBuilder('src/building-pool/unified/placement.mjs') : null;
const contracts = compactRegions ? await loadBuilder('tools/building-pool/fixture-placement-contracts.mjs') : null;

function verticesByOwner(roof, offsetX, offsetZ) {
  const owners = new Map();
  for (const { at: [x, y, z], vertices } of roof) {
    const key = [chunkCoord(x + offsetX), chunkCoord(z + offsetZ), runtimeSectionForY(y)].join(',');
    owners.set(key, (owners.get(key) ?? 0) + vertices);
  }
  return owners;
}

const refusals = [];
for (const { id, version, origin, region } of sources) {
  const { blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
  assert.equal(createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'), version);
  assert.equal(fixture, null);
  assert.equal(await inherited.loadBlueprint(id, { settlement: 'village', version }), null);
  let terrain;
  if (region) {
    const site = discoverSettlementSite(world, ...region);
    assert.equal(site.biome, blueprint.biome);
    const foundationContacts = blueprint.placements.filter(cell => cell.role === 'foundation').length;
    const contract = contracts.createHearthFixtureContract(blueprint, {
      sourceVersion: version, turns: 0, maxFoundationCells: foundationContacts * 4,
    });
    const [x, y, z] = site.center;
    const { candidate, attempts, refusals: terrainRefusals } = surveyHearthVillagePlot(world, site, contract,
      planner.planBuildingPlacement, { radius: 16, stride: 2,
        centers: [[x, y, z], [x - 22, y, z], [x + 22, y, z], [x, y, z - 22], [x, y, z + 22]] });
    assert.deepEqual(candidate.plan.origin, origin);
    assert.equal(prepareHearthVillagePlacement(() => world, site, contract,
      planner.planBuildingPlacement, candidate).ok, true);
    terrain = { site: site.id, footprint: blueprint.footprint, attempts, refusals: terrainRefusals,
      foundationCells: candidate.plan.foundationCells, approaches: candidate.approaches };
  }
  const roof = blueprint.placements.filter(row => compactRegions ? row.asset.startsWith('pack3:') :
    row.asset === 'pack3:023').map(row => ({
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
  if (!region) assert.ok(minimumPeak > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT);
  if (region) {
    const roofSurface = roof.find(row => row.asset === 'pack3:023' || row.asset === 'pack3:025');
    assert.throws(() => meshPack3PhysicalAsset(roofSurface.asset, 'east'), /not certified/);
  }
  refusals.push({ id, title: blueprint.title, sourceVersion: version, origin, roofCells: roof.length,
    roofElevations: [...new Set(roof.map(row => row.at[1]))].sort((a, b) => a - b),
    proposedPlacementOwnerVertices: Object.fromEntries(verticesByOwner(measuredRoof, 0, 0)),
    horizontalOwnerOffsets: CHUNK_SIZE ** 2, minimumPeakOwnerVertices: minimumPeak,
    nativePlacementRefused: true, retainedPack3Cells: candidate.size(), ...(terrain ? { terrain } : {}) });
}
assert.deepEqual(world.save(), before);
assert.deepEqual(world.pack2Snapshot?.(), pack2Before);
console.log(JSON.stringify({ builderHead, generator, seed, vertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
  refusals, sourceWorldRetained: true }, null, 2));
