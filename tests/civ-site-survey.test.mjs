import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { discoverSettlementSite, surveyMountainSettlementAlternate } from '../src/civilization/site-discovery.mjs';
import { openSettlementSiteSurvey } from '../src/civilization/site-survey.mjs';
import { surveySettlement } from '../src/civilization/settlement-survey.mjs';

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
