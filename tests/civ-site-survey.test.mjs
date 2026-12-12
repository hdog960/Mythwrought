import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { discoverSettlementSite, surveyMountainSettlementAlternate } from '../src/civilization/site-discovery.mjs';
import { openSettlementSiteSurvey } from '../src/civilization/site-survey.mjs';
import { surveySettlement, surveySettlementBatched } from '../src/civilization/settlement-survey.mjs';
import { markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
import { BLOCK } from '../src/voxel.mjs';

test('procedural discovery reports the same native mountain site that placement uses', () => {
  for (const [seed, rx, rz, kind] of [[-2026, 0, 10, 'town'], [9502, -4, -10, 'city']]) {
    const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
    const before = world.save();
    assert.equal(discoverSettlementSite(world, rx, rz), null);
    const alternate = surveyMountainSettlementAlternate(world, rx, rz);
    assert.equal(alternate?.classification, kind);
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
  const bounds = { minX: rx, maxX: rx, minZ: rz, maxZ: rz };
  const survey = openSettlementSiteSurvey(() => world, bounds, { includeMountainAlternates: true });
  assert.deepEqual(survey.read(1).sites, [primary]);
});

function obstructedVillage() {
  const regionX = 4, regionZ = -2;
  const world = {
    seed: 180, generationProfile: { generator }, edits: new Map(), environmentCaves: new Map(),
    naturalUnderworldCutAt: () => false, shatteredPeaksDiscoveryReserves: () => false,
    shatteredPeaksTerraceTopY: () => undefined, get: (_x, y) => y <= 5 ? BLOCK.STONE : BLOCK.AIR,
  };
  const site = discoverSettlementSite(world, regionX, regionZ);
  assert.equal(site?.classification, 'village');
  const [cx, y, cz] = site.center;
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
      const centers = entry.category === 'tailor' || entry.category === 'bookshop'
        ? [[x, y, cz], [x + 12, y, cz]]
        : [[x, y, cz]];
      return { centers, radius: 1, stride: 1 };
    },
    verifyPlot(entry, { plan }) {
      const [, x] = plots.find(([category]) => entry.category === category);
      const centerX = plan.origin[0] + 1;
      // These two trades contend for the same first lot. Whichever is
      // selected first can use the spare lot; the other has only one fit.
      if (entry.category === 'tailor' || entry.category === 'bookshop')
        return plan.origin[2] === cz - 1 && (centerX === x || centerX === x + 12 && entry.category === alternateTrade);
      return centerX === x && plan.origin[2] === cz - 1;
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
