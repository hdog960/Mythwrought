import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const [checkout, output] = process.argv.slice(2);
const root = pathToFileURL(`${checkout}/src/`);
const [{ createMountainV8IsolatedWorld }, { mountainV8Storage }, { readFourRegionProfile },
  { saveM2World, openM2World, planM2WorldChoice }, registry, { NATURAL_FRONTIER_GATEWAY }, { BLOCK }] = await Promise.all([
  'manual-biomes/mountain-v8-new-world-admission.mjs', 'manual-biomes/mountain-v8-isolated-storage.mjs',
  'manual-biomes/profile-storage.mjs', 'manual-biomes/m2-runtime-bridge.mjs', 'environment-ground.mjs',
  'world-ascension/aetherwilds-gateway.mjs', 'voxel.mjs',
].map(path => import(new URL(path, root))));
class Storage {
  data = new Map();
  get length() { return this.data.size; }
  key(index) { return [...this.data.keys()][index] ?? null; }
  getItem(key) { return this.data.get(String(key)) ?? null; }
  setItem(key, value) { this.data.set(String(key), String(value)); }
  removeItem(key) { this.data.delete(String(key)); }
}
const { seed, generator } = NATURAL_FRONTIER_GATEWAY;
const factory = { databases: async () => [], open: () => assert.fail('Unexpected native database opening') };
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const priors = [registry.WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR, registry.WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR];
const results = [];
for (const original of priors) {
  const storage = new Storage();
  const scoped = mountainV8Storage(storage);
  const options = { confirmed: true, factory, storage };
  const existing = await createMountainV8IsolatedWorld(String(seed), { ...options, generator: original });
  const terrainEdit = [42, 240, -42], waterEdit = [42, 241, -42];
  assert.equal(existing.base.aetherwildsGatewaySite, undefined);
  assert.equal(existing.world.set(...terrainEdit, BLOCK.STONE), true);
  assert.equal(existing.world.set(...waterEdit, 76), true);
  assert.equal(saveM2World(scoped, existing.world, { select: false }).ok, true);
  const originalFeatures = world => ({ gate: world.celestialFrontierGate ?? null,
    ravine: world.celestialFrontierRavine ?? null, lower: world.generatedDungeonSite,
    landing: world.lowestUnderworldLanding, cutDigest: hash([...world.generatedUnderworldCutKeys()]) });
  const before = [...storage.data];
  const beforeProfile = readFourRegionProfile(scoped, seed).profile;
  const beforeTerrain = existing.world.save();
  const beforePack2 = existing.world.pack2Snapshot();
  const beforeFeatures = originalFeatures(existing.base);
  assert.ok(beforeFeatures.lower && beforeFeatures.landing);
  await assert.rejects(createMountainV8IsolatedWorld(String(seed), { ...options, generator,
    allowSurveyedFrontierFallback: true, allowRotatedStairFallback: true }), /claims this seed|Additional local seed ownership/);
  assert.deepEqual([...storage.data], before);
  const reopened = openM2World(scoped, planM2WorldChoice(String(seed)));
  assert.equal(reopened.base.aetherwildsGatewaySite, undefined);
  assert.deepEqual(reopened.base.generationProfile, beforeProfile);
  assert.deepEqual(originalFeatures(reopened.base), beforeFeatures);
  assert.deepEqual(reopened.world.save(), beforeTerrain);
  assert.deepEqual(reopened.world.pack2Snapshot(), beforePack2);
  assert.deepEqual([...storage.data], before);
  results.push({ original, attempted: generator, terrain: beforeTerrain, pack2: beforePack2,
    oldFrontierRetained: Boolean(beforeFeatures.gate), oldDungeonSha256: hash(beforeFeatures.lower),
    oldDescentSha256: beforeFeatures.cutDigest, storageEntries: before.length, storageSha256: hash(before),
    exactAfterRefusedCreationAndColdReopen: true });
  console.log(JSON.stringify(results.at(-1)));
}
await writeFile(output, JSON.stringify({ seed, results }, null, 2) + '\n', { flag: 'wx' });
