import test from 'node:test';
import assert from 'node:assert/strict';
import { VEILREACH_GENERATOR, WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR } from '../src/environment-ground.mjs';
import { discoverProceduralSettlementSite, discoverSettlementSite, proceduralSettlementSites,
  settlementBiomeAt, settlementRegionAt } from '../src/civilization/site-discovery.mjs';
import { openSettlementSiteSurvey } from '../src/civilization/site-survey.mjs';
import { BLOCK, worldKey } from '../src/voxel.mjs';

const seed = -1928978366;
const offsets = [-16, -8, 0, 8, 16];

function forestWithBearingColumns(centers, generator = WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR, radius = 16) {
  const bearing = new Set();
  const offsets = [-radius, -radius / 2, 0, radius / 2, radius];
  for (const [cx, cz] of centers)
    for (const dx of offsets) for (const dz of offsets) bearing.add([cx + dx, cz + dz].join(','));
  return { seed, generationProfile: { generator }, edits: new Map(), environmentCaves: new Map(),
    naturalUnderworldCutAt: () => false, shatteredPeaksDiscoveryReserves: () => false,
    shatteredPeaksTerraceTopY: () => undefined,
    get: (x, y, z) => y <= 9 && bearing.has([x, z].join(',')) ? BLOCK.STONE : BLOCK.AIR,
  };
}

test('a refused Forest Village region can discover a nearby naturally bearing clearing', () => {
  const world = forestWithBearingColumns([[321, -1860]]);
  const bounds = { minX: 0, maxX: 0, minZ: -3, maxZ: -3 };
  assert.equal(discoverSettlementSite(world, 0, -3), null);
  const sites = [...proceduralSettlementSites(world, 0, -3)];
  assert.equal(sites.length, 1);
  const [site] = sites;
  assert.deepEqual(site, {
    id: 'civ:surface-v1:-1928978366:0:-3', classification: 'village', biome: 'enchanted-forest',
    center: [321, 10, -1860], radius: 16, minY: 9, maxY: 9,
    bearingSamples: 25, surfaceMaterials: [BLOCK.STONE], waterSamples: 0,
  });
  for (const dx of offsets) for (const dz of offsets) {
    const [x, z] = [site.center[0] + dx, site.center[2] + dz];
    assert.deepEqual(settlementRegionAt(x, z), { regionX: 0, regionZ: -3 });
    assert.equal(settlementBiomeAt(x, z, seed), site.biome);
  }
  assert.deepEqual(discoverProceduralSettlementSite(world, 0, -3), site);
  assert.equal(discoverProceduralSettlementSite(world, 0, -3, 1), null);
  assert.deepEqual(openSettlementSiteSurvey(() => world, bounds, { includeMountainAlternates: true }).read().sites, [site]);
  assert.equal(world.edits.size, 0);
});

test('nearby clearings respect the same protected bearing and profile gates', () => {
  const center = [321, -1860];
  const edited = forestWithBearingColumns([center]);
  edited.edits.set(worldKey(321, 9, -1860), BLOCK.STONE);
  const protectedCave = forestWithBearingColumns([center]);
  protectedCave.environmentCaves.get = (x, y, z) =>
    (x === 321 && y === 8 && z === -1860) ? BLOCK.STONE : undefined;
  for (const world of [edited, protectedCave, forestWithBearingColumns([center], VEILREACH_GENERATOR)])
    assert.equal(discoverProceduralSettlementSite(world, 0, -3), null);
});

test('Forest Town and City districts preserve the seeded class, primary precedence and protected terrain', () => {
  const generator = WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR;
  const fixtures = [
    { region: [-6, -7], classification: 'town', radius: 30, primary: [-4267, -4934], next: [-4267, -5054], fallback: [-4387, -4934] },
    { region: [-5, -4], classification: 'city', radius: 48, primary: null, next: [-3391, -2747], fallback: [-3511, -2627] },
  ];
  for (const { region, classification, radius, primary, next, fallback } of fixtures) {
    const centers = [...(primary ? [primary] : []), next, fallback];
    const world = forestWithBearingColumns(centers, generator, radius);
    const sites = [...proceduralSettlementSites(world, ...region)];
    assert.deepEqual(sites.map(site => site.center), centers.map(([x, z]) => [x, 10, z]));
    assert.deepEqual(discoverSettlementSite(world, ...region), primary ? sites[0] : null);
    for (const site of sites) {
      assert.deepEqual([site.id, site.classification, site.biome, site.radius, site.bearingSamples],
        ['civ:surface-v1:' + [seed, ...region].join(':'), classification, 'enchanted-forest', radius, 25]);
      for (const dx of [-radius, radius]) for (const dz of [-radius, radius]) {
        const x = site.center[0] + dx, z = site.center[2] + dz;
        assert.deepEqual(settlementRegionAt(x, z), { regionX: region[0], regionZ: region[1] });
        assert.equal(settlementBiomeAt(x, z, seed), 'enchanted-forest');
      }
    }
    const [x, z] = next;
    world.environmentCaves.get = (cx, y, cz) => cx === x && y === 8 && cz === z ? BLOCK.STONE : undefined;
    const safe = [...proceduralSettlementSites(world, ...region)];
    assert.deepEqual(safe.map(site => site.center), centers.filter(center => center !== next).map(([x, z]) => [x, 10, z]));
    assert.equal(world.edits.size, 0);
  }
});

test('existing primary and legacy Forest Village alternates keep their order and identity', () => {
  const region = [0, 0];
  const primary = [459, 357], firstLegacy = [459, 309], secondLegacy = [411, 405], nearby = [459, 381];
  const center = ([x, z]) => [x, 10, z];
  for (const earlier of [[primary, firstLegacy, secondLegacy], [firstLegacy, secondLegacy]]) {
    const world = forestWithBearingColumns([...earlier, nearby]);
    const sites = [...proceduralSettlementSites(world, ...region)];
    assert.deepEqual(sites.map(site => site.center), earlier.map(center));
    assert.ok(sites.every(site => site.id === 'civ:surface-v1:-1928978366:0:0'));
  }
});
