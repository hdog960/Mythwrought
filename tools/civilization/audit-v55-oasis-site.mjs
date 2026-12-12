import assert from 'node:assert/strict';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { surveyVillageOases } from '../../src/civilization/settlement-oasis-access.mjs';
import { openSettlementSiteSurvey } from '../../src/civilization/site-survey.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';

const locations = process.argv.slice(2);
assert.ok(locations.length && new Set(locations).size === locations.length &&
  locations.every(location => /^-?\d+,-?\d+,-?\d+$/.test(location)), 'Pass distinct regions from one v55 seed as SEED,X,Z.');
const regions = locations.map(location => location.split(',').map(Number));
const [[seed]] = regions;
assert.equal(seed, seed | 0);
assert.ok(regions.every(([currentSeed]) => currentSeed === seed));
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const original = world.save();
const scopes = regions.map(([, rx, rz]) => {
  const bounds = { minX: rx, maxX: rx, minZ: rz, maxZ: rz };
  const survey = openSettlementSiteSurvey(() => world, bounds, { includeMountainAlternates: true });
  const { sites: [site] } = survey.read(1);
  assert.equal(site?.biome, 'desert');
  const { oases } = surveyVillageOases(world, site.center);
  const result = survey.readOasisAccess(rx, rz);
  assert.equal(result.ok, true);
  if (result.oasis) {
    assert.equal(result.oasis.sourceCells, 49);
    assert.equal(result.oasis.forward.reached, result.oasis.route.length);
    assert.equal(result.oasis.reverse.reached, result.oasis.route.length);
  }
  return { survey, rx, rz, site, result, sources: oases.map(({ center, water }) => ({ center, nativeWaterCells: water.length })) };
});
assert.deepEqual(world.save(), original);
const at = [0, 256, 0];
assert.equal(world.get(...at), BLOCK.AIR);
assert.equal(world.set(...at, BLOCK.STONE), true);
assert.equal(world.set(...at, BLOCK.AIR), true);
for (const { survey, rx, rz } of scopes) assert.deepEqual(survey.readOasisAccess(rx, rz), { ok: false, reason: 'stale-source' });
assert.deepEqual(world.save(), original);
const checks = scopes.map(({ site, sources, result }) => ({ site, sources, result }));
console.log(JSON.stringify({ seed, generator, ...(checks.length === 1 ? checks[0] : { checks }),
  sourceRevocationVerified: true, savePreserved: true }, null, 2));
