import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const source = pathToFileURL(`${process.argv[2]}/src/`);
const [{ createMountainV8IsolatedWorld }, { mountainV8Storage }, { readFourRegionProfile },
  { saveM2World, openM2World, planM2WorldChoice }, { worldSlotKey }, registry] = await Promise.all([
  import(new URL('manual-biomes/mountain-v8-new-world-admission.mjs', source)),
  import(new URL('manual-biomes/mountain-v8-isolated-storage.mjs', source)),
  import(new URL('manual-biomes/profile-storage.mjs', source)),
  import(new URL('manual-biomes/m2-runtime-bridge.mjs', source)),
  import(new URL('seeds.mjs', source)),
  import(new URL('environment-ground.mjs', source)),
]);
class Storage {
  data = new Map();
  get length() { return this.data.size; }
  key(index) { return [...this.data.keys()][index] ?? null; }
  getItem(key) { return this.data.get(String(key)) ?? null; }
  setItem(key, value) { this.data.set(String(key), String(value)); }
  removeItem(key) { this.data.delete(String(key)); }
}
const seed = -757, seedText = String(seed);
const storage = new Storage();
const scope = mountainV8Storage(storage);
const factory = { databases: async () => [], open: () => assert.fail('Unexpected database open') };
const original = registry.WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR;
const attempted = registry.WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR;
const options = { confirmed: true, factory, storage };
const existing = await createMountainV8IsolatedWorld(seedText, { ...options, generator: original });
const ore = [92, -27, 154];
assert.ok(existing.world.get(...ore) !== 0 && existing.world.set(...ore, 0));
assert.ok(saveM2World(scope, existing.world, {select:false}).ok);
const terrain = scope.getItem(worldSlotKey(seed));
const snapshot = [...storage.data];
const oldGateway = existing.base.aetherwildsGatewaySite;
assert.ok(oldGateway);
await assert.rejects(createMountainV8IsolatedWorld(seedText, { ...options, generator: attempted,
  allowSurveyedFrontierFallback: true, allowRotatedStairFallback: true }), /claims this seed|Additional local seed ownership/);
assert.deepEqual([...storage.data], snapshot);
const reopened = openM2World(scope, planM2WorldChoice(seedText));
assert.deepEqual(readFourRegionProfile(scope, seed).profile, existing.base.generationProfile);
assert.deepEqual(reopened.base.aetherwildsGatewaySite, oldGateway);
assert.equal(reopened.world.get(...ore), 0);
assert.equal(scope.getItem(worldSlotKey(seed)), terrain);
assert.deepEqual([...storage.data], snapshot);
const sha256 = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
console.log(JSON.stringify({ seed, original, attempted, ore, oldGateway, editsRetained: reopened.world.save().edits,
  storageEntries: snapshot.length, storageSha256: sha256(snapshot), exactAfterRefusalAndCold: true }));
