import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { createRegionalBearingReader, discoverSettlementSite, proceduralSettlementSites,
  settlementRegionAt, surveyMountainSettlementAlternate } from '../src/civilization/site-discovery.mjs';
import { rankExactVillageFoundationCenters } from '../src/civilization/settlement-foundation-centers.mjs';
import { settlementClassForSite } from '../src/civilization/settlement-identity.mjs';
import { openSettlementSiteSurvey } from '../src/civilization/site-survey.mjs';
import { surveySettlement, surveySettlementBatched } from '../src/civilization/settlement-survey.mjs';
import { markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
import { BLOCK, chunkCoord } from '../src/voxel.mjs';

test('nearby attempts reuse exact bearing only for the same biome and source revision', () => {
  const world = { get() {} }, sibling = { get() {} };
  let reads = 0, topY = 9;
  const repeat = createRegionalBearingReader(world, -1, 0, 'enchanted-forest', (_world, x) => {
    reads++;
    if (x === -767) return { water: true };
    if (x === -766) return null;
    return { topY, id: 405 };
  });
  for (let attempt = 0; attempt < 3; attempt++) {
    const measure = repeat();
    assert.deepEqual(measure(world, -768, 0, 'enchanted-forest'), { topY: 9, id: 405 });
    assert.deepEqual(measure(world, -767, 0, 'enchanted-forest'), { water: true });
    assert.equal(measure(world, -766, 0, 'enchanted-forest'), null);
  }
  assert.equal(reads, 3);
  const fresh = repeat();
  fresh(world, 0, 0, 'enchanted-forest');
  fresh(world, -768, 0, 'temperate');
  fresh(sibling, -768, 0, 'enchanted-forest');
  assert.equal(reads, 6);
  topY = 13;
  markMobSourceMutation(world);
  assert.deepEqual(repeat()(world, -768, 0, 'enchanted-forest'), { topY: 13, id: 405 });
  assert.equal(reads, 7);
});

test('a reservation refusal leaves the same natural bearing available to a later layout', () => {
  const size = 9, stride = size + 1;
  const terrain = { size, stride, startX: 0, startZ: 0,
    top: new Int16Array(size * size).fill(5), missing: new Uint32Array(stride * stride) };
  const site = { center: [4, 6, 4] };
  const contract = { dimensions: [3, 4, 3], orientations: [0], setbacks: 1 };
  assert.deepEqual(rankExactVillageFoundationCenters(site, contract, terrain, () => true), []);
  assert.deepEqual(rankExactVillageFoundationCenters(site, contract, terrain, () => false), [[4, 6, 4]]);
  const tooWide = { ...contract, dimensions: [9, 4, 3] };
  assert.deepEqual(rankExactVillageFoundationCenters(site, tooWide, terrain, () => false), []);
  assert.deepEqual(rankExactVillageFoundationCenters(site, tooWide, terrain, () => false), []);
  assert.deepEqual(rankExactVillageFoundationCenters(site, contract, terrain, () => false), [[4, 6, 4]]);
});

test('the exact bearing shortlist respects a smaller requested batch before fallback', () => {
  const size = 49, stride = size + 1;
  const terrain = { size, stride, startX: 0, startZ: 0,
    top: new Int16Array(size * size).fill(5), missing: new Uint32Array(stride * stride) };
  const site = { center: [24, 6, 24] };
  const contract = { dimensions: [3, 4, 3], orientations: [0], setbacks: 1 };
  let reads = 0;
  const rank = (limit, screen) => rankExactVillageFoundationCenters(site, contract, terrain, () => false, [], 40, true,
    (...args) => { reads++; return screen(...args); }, limit);
  const defaultOrder = rank(16, () => undefined);
  const defaultReads = reads;
  assert.equal(defaultOrder.length, 16);
  reads = 0;
  assert.deepEqual(rank(8, () => undefined), defaultOrder.slice(0, 8));
  assert.ok(reads < defaultReads);
  const screenFallback = (_contract, x) => x < 22 ? 'foundation-depth' : undefined;
  assert.deepEqual(rank(8, screenFallback), rank(16, screenFallback).slice(0, 8));
  const allRefused = () => 'foundation-depth';
  assert.deepEqual(rank(8, allRefused), rank(16, allRefused).slice(0, 8));
});

test('procedural discovery reports the same native mountain site that placement uses', () => {
  for (const [seed, rx, rz, kind] of [[-2026, 0, 10, 'town'], [9502, -4, -10, 'city']]) {
    const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
    const before = world.save();
    assert.equal(discoverSettlementSite(world, rx, rz), null);
    const alternate = surveyMountainSettlementAlternate(world, rx, rz);
    assert.equal(alternate?.classification, kind);
    assert.equal(settlementClassForSite(alternate.id), kind);
    assert.equal(alternate.biome, 'mountain');
    const bounds = { minX: rx, maxX: rx, minZ: rz, maxZ: rz };
    const host = { getWorld: () => world, regionX: rx, regionZ: rz,
      catalog: { query: () => [], get: () => null, planPlacement: () => null }, isGeographicallyEligible: () => false };
    const placement = surveySettlement(host);
    assert.equal(placement.state, 'insufficient-eligible-buildings');
    assert.deepEqual(placement.site, alternate);
    const survey = openSettlementSiteSurvey(host.getWorld, bounds, { includeMountainAlternates: true });
    assert.deepEqual(survey.read().sites, [alternate]);
    assert.deepEqual(survey.read().sites, []);
    assert.deepEqual(openSettlementSiteSurvey(host.getWorld, bounds).read().sites, []);
    assert.deepEqual(world.save(), before);
  }
});

test('procedural discovery leaves a suitable primary site first and unique', () => {
  const seed = 42, rx = -9, rz = -10;
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const primary = discoverSettlementSite(world, rx, rz);
  assert.equal(primary?.classification, 'city');
  assert.equal(settlementClassForSite(primary.id), 'city');
  assert.equal(settlementClassForSite('civ:surface-v1:042:-9:-10'), null);
  const bounds = { minX: rx, maxX: rx, minZ: rz, maxZ: rz };
  const survey = openSettlementSiteSurvey(() => world, bounds, { includeMountainAlternates: true });
  assert.deepEqual(survey.read(1).sites, [primary]);
});

test('an original wall source refusal avoids district searches and reports zero tried poses', async () => {
  const seed = 42, regionX = -9, regionZ = -10;
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const site = discoverSettlementSite(world, regionX, regionZ);
  assert.equal(site?.classification, 'city');
  const sourceVersion = 'd'.repeat(64);
  const entries = Array.from({ length: 24 }, (_, i) => {
    const [category, size] = i < 2 ? ['city-wall', 'large'] : ['house', 'medium'];
    const canonicalId = ['r3', category, site.biome, size, i + 1].join(':');
    return { canonicalId, category, sourceVersion, biome: site.biome, size,
      settlements: ['city'], placement: { canonicalId, sourceVersion, dimensions: [83, 16, 73], orientations: [0],
        setbacks: 1, surfaceKinds: [site.biome] } };
  });
  const refused = [];
  const result = await surveySettlementBatched({ getWorld: () => world, regionX, regionZ, candidatesPerPlot: 2,
    catalog: { query: () => entries, get: id => entries.find(entry => entry.canonicalId === id),
      planPlacement: () => assert.fail('A source refusal cannot reach placement') },
    isGeographicallyEligible: () => true,
    plotOptions(entry) {
      assert.equal(entry.category, 'house', 'An invariant wall refusal needs no terrain centers');
      return { centers: [] };
    },
    onPlotSurvey(report) { if (report.canonicalId.startsWith('r3:city-wall:')) refused.push(report); },
  }, { yieldToHost: () => {}, preparePlot: () => ({ sourceRefusal: 'original-wall-pack3-capacity' }) });
  assert.equal(result.state, 'incomplete-settlement');
  assert.equal(refused.length, 1);
  assert.ok(refused.every(({ attempts, centers, refusals }) => attempts === 0 && centers === 0 &&
    refusals['original-wall-pack3-capacity'] === 1));
});

test('Desert Town terrain alternatives preserve the primary, region and seeded class', () => {
  const world = { seed: 1467945716, generationProfile: { generator }, edits: new Map(), environmentCaves: new Map(),
    naturalUnderworldCutAt: () => false, shatteredPeaksDiscoveryReserves: () => false,
    shatteredPeaksTerraceTopY: () => undefined, get: (_x, y) => y <= 5 ? BLOCK.STONE : BLOCK.AIR };
  const regionX = 5, regionZ = 1;
  const alternatives = [...proceduralSettlementSites(world, regionX, regionZ)];
  assert.ok(alternatives.length > 1);
  assert.deepEqual(alternatives[0], discoverSettlementSite(world, regionX, regionZ));
  assert.equal(new Set(alternatives.map(site => site.center.join(','))).size, alternatives.length);
  for (const site of alternatives) {
    assert.equal(site.id, alternatives[0].id);
    assert.equal(site.classification, 'town');
    assert.equal(site.biome, 'desert');
    assert.deepEqual(settlementRegionAt(site.center[0], site.center[2]), { regionX, regionZ });
  }
  assert.equal(world.edits.size, 0);
});

function obstructedVillage({ spareLots = 1, houseAlternate = false } = {}) {
  const regionX = 4, regionZ = -2;
  const world = {
    seed: 180, generationProfile: { generator }, edits: new Map(), environmentCaves: new Map(),
    naturalUnderworldCutAt: () => false, shatteredPeaksDiscoveryReserves: () => false,
    shatteredPeaksTerraceTopY: () => undefined, get: (_x, y) => y <= 5 ? BLOCK.STONE : BLOCK.AIR,
  };
  const site = discoverSettlementSite(world, regionX, regionZ);
  assert.equal(site?.classification, 'village');
  assert.equal(settlementClassForSite(site.id), 'village');
  const [cx, y, cz] = site.center;
  const alternateHouseZ = cz + 16;
  const spareCenters = Array.from({ length: spareLots }, (_, index) => cx + 20 + index * 12);
  const plots = [
    ['house', cx - 24], ['greenhouse', cx - 16], ['bakery', cx - 8],
    ['tavern', cx], ['tailor', cx + 8], ['bookshop', cx + 8],
  ];
  const sourceVersion = 'd'.repeat(64);
  const entries = plots.map(([category]) => {
    const canonicalId = 'r1:' + category + ':' + site.biome + ':small:001';
    const placement = { canonicalId, sourceVersion, dimensions: [3, 4, 3], orientations: [0],
      setbacks: 1, surfaceKinds: [site.biome] };
    return { canonicalId, category, placement, sourceVersion, size: 'small',
      biome: site.biome, settlements: ['village'] };
  });
  const catalog = {
    query: () => entries,
    get: id => entries.find(entry => entry.canonicalId === id),
    planPlacement(id, { origin, turns }, ground) {
      const [x, py, z] = origin;
      const bounds = { min: [x - 1, py, z - 1], max: [x + 4, py + 4, z + 4] };
      const entrance = { at: [x + 1, py, z], facing: 'north' };
      if (!ground.isClear(bounds) || !ground.canUseEntrance(entrance) || !ground.canConnectRoad(entrance))
        return { ok: false, reason: 'fixture-clearance' };
      return { ok: true, origin, turns, bounds, entrances: [entrance] };
    },
  };
  const host = {
    getWorld: () => world, regionX, regionZ, catalog, requireFunctionalComposition: true,
    isGeographicallyEligible: () => true,
    plotOptions(entry) {
      const [, x] = plots.find(([category]) => entry.category === category);
      const centers = [[x, y, cz]];
      if (houseAlternate && entry.category === 'house') centers.push([x, y, alternateHouseZ]);
      if (entry.category === 'tailor' || entry.category === 'bookshop')
        centers.push(...spareCenters.map(center => [center, y, cz]));
      return { centers, radius: 1, stride: 1 };
    },
    verifyPlot(entry, { plan }) {
      const [, x] = plots.find(([category]) => entry.category === category);
      const centerX = plan.origin[0] + 1;
      // These two trades contend for the same first lot. Whichever is
      // selected first can use the spare lot; the other has only one fit.
      if (entry.category === 'tailor' || entry.category === 'bookshop')
        return plan.origin[2] === cz - 1 &&
          (centerX === x || spareCenters.includes(centerX) && entry.category === alternateTrade);
      return centerX === x && (plan.origin[2] === cz - 1 ||
        houseAlternate && entry.category === 'house' && plan.origin[2] === alternateHouseZ - 1);
    },
  };
  // Determine the seed's first trade preference without steering production
  // catalog order or the geographic checks.
  let alternateTrade;
  const greedy = surveySettlement({ ...host,
    verifyPlot(entry, candidate) {
      if (entry.category === 'tailor' || entry.category === 'bookshop') alternateTrade ??= entry.category;
      return host.verifyPlot(entry, candidate);
    },
  });
  return { world, host, greedy, alternateTrade, displacedOrigin: [cx + 19, y, cz - 1] };
}

test('procedural survey withdraws an obstructing plot and preserves the other lots and connections', async () => {
  const { host, world, greedy, alternateTrade, displacedOrigin } = obstructedVillage();
  assert.equal(greedy.state, 'incomplete-settlement');
  assert.equal(greedy.plotsFound, 5);
  const labels = [];
  const result = await surveySettlementBatched({ ...host, retryObstructedLayouts: true }, {
    yieldToHost: label => labels.push(label),
  });
  assert.equal(result.ok, true, JSON.stringify({ result, labels }));
  assert.equal(result.plots.length, 6);
  assert.equal(result.links.length, 5);
  assert.deepEqual(result.plots.find(({ entry }) => entry.category === alternateTrade)?.candidate.plan.origin, displacedOrigin);
  assert.equal(labels.filter(label => label === 'alternate-layout').length, 1);
  assert.equal(world.edits.size, 0);
});

test('a revision change during a layout retry invalidates the whole survey', async () => {
  const { host, world } = obstructedVillage();
  const result = await surveySettlementBatched({ ...host, retryObstructedLayouts: true }, {
    yieldToHost(label) {
      if (label === 'alternate-layout') markMobSourceMutation(world);
    },
  });
  assert.deepEqual(result, { ok: false, state: 'stale-world' });
  assert.equal(world.edits.size, 0);
});

test('a native paving refusal lets the survey offer a different complete layout', async () => {
  const { host, world, alternateTrade } = obstructedVillage({ spareLots: 2 });
  const proposed = [];
  const result = await surveySettlementBatched({ ...host, retryObstructedLayouts: true }, {
    yieldToHost: () => {},
    async verifyLayout(layout) {
      assert.equal(layout.plots.length, 6);
      assert.equal(layout.links.length, 5);
      proposed.push(layout);
      return proposed.length === 1 ? { ok: false, state: 'road-navigation', retry: true } : { ok: true };
    },
  });
  assert.equal(proposed.length, 2);
  assert.equal(result, proposed[1]);
  const origin = layout => layout.plots.find(({ entry }) => entry.category === alternateTrade).candidate.plan.origin;
  assert.notDeepEqual(origin(proposed[0]), origin(result));
  assert.equal(world.edits.size, 0);
});

test('a native mesh budget refusal reconsiders the plot in the reported section', async () => {
  const { host, world } = obstructedVillage({ houseAlternate: true });
  const houses = [];
  const result = await surveySettlementBatched({ ...host, retryObstructedLayouts: true }, {
    yieldToHost: () => {},
    verifyLayout(layout) {
      const [x, , z] = layout.plots.find(({ entry }) => entry.category === 'house').candidate.plan.origin;
      const sectionKey = [chunkCoord(x), chunkCoord(z), 0].join(',');
      houses.push(sectionKey);
      if (houses.length === 1) return { ok: false, state: 'construction-layout-refused', sectionKey, retry: true };
      return { ok: true };
    },
  });
  assert.equal(result.ok, true);
  assert.equal(houses.length, 2);
  assert.notEqual(houses[0], houses[1]);
  assert.equal(world.edits.size, 0);
});

test('an asynchronous native preview is invalid after a source revision change', async () => {
  for (const interrupted of [false, true]) {
    const { host, world } = obstructedVillage();
    const result = await surveySettlementBatched({ ...host, retryObstructedLayouts: true }, {
      yieldToHost: () => {},
      async verifyLayout() {
        await Promise.resolve();
        markMobSourceMutation(world);
        if (interrupted) throw Error('Native source changed during draft');
        return { ok: true };
      },
    });
    assert.deepEqual(result, { ok: false, state: 'stale-world' });
  }
});
