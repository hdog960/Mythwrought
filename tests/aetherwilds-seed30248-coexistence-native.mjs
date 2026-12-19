import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { gatewayBlueprint } from '../src/aetherwilds/gateway.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage, V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMountainV8IsolatedWorld } from '../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { BIOME_PROFILE_SUFFIX } from '../src/manual-biomes/profile-storage.mjs';
import { worldSlotKey } from '../src/seeds.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { NATURAL_FRONTIER_GATEWAY } from '../src/world-ascension/aetherwilds-gateway.mjs';
import { validAetherwildsWildlife } from '../src/world-ascension/aetherwilds-native-wildlife.mjs';
import { isAetherwildsRecipeOre } from '../src/world-ascension/aetherwilds-ore.mjs';
import { aetherwildsRodPair } from '../src/world-ascension/aetherwilds-rod.mjs';

const [output] = process.argv.slice(2);
assert.ok(output, 'Pass a fresh report path for the bounded native check');
const { seed, generator } = NATURAL_FRONTIER_GATEWAY;
const start = performance.now(), cpu = process.cpuUsage();
const hash = raw => createHash('sha256').update(raw).digest('hex');
const digest = value => hash(JSON.stringify(value));
const native = new URL('../docs/developer-checkpoints/evidence/2026-12-13/', import.meta.url);
async function pinned(name, expected) {
  const raw = await readFile(new URL('v936-business-original-seed30248-' + name + '.json', native));
  assert.equal(hash(raw), expected);
  return JSON.parse(raw);
}
const [plan, meadow, historical, expedition] = await Promise.all([
  pinned('stock-expedition-plan', '9662749a5c581f174cbc3054276c97d8c1a0eb7878f0edd9eecf318bcb10d1c6'),
  pinned('meadow-native', 'e300094aa1a6dfb9479198cd71e831d92ce920accb37872ef290db2bc5df0bad'),
  pinned('prior-saves-native', 'ad144c67ea2221c0b4c947367019377a788a000f6bcbe9a6fadda347346d7cc7'),
  pinned('stock-expedition-native', 'dd90cd92b4814c3bd2f9f773d835b1a185f9dc7efae771af471d0e787b22d3bd'),
]);
assert.deepEqual([expedition.seed, expedition.generator, expedition.site], [seed, generator, plan.site]);
const report = { seed, generator, scope: 'Native world coexistence, occupied-slot refusal and original Aetherwilds arrival',
  historical: [] };
const write = flag => writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag });
await write('wx');

function freshStorage() {
  const values = new Map();
  return {
    get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key), snapshot: () => [...values],
  };
}

const options = {
  confirmed: true, allowRotatedStairFallback: true, allowSurveyedFrontierFallback: true,
  factory: { databases: async () => [], open() { throw Error('The native control must not open an empty optional store'); } },
  locks: { request: (name, { mode }, use) => use({ name, mode }) },
};
const create = (storage, selected) => createMountainV8IsolatedWorld(String(seed), { ...options, storage, generator: selected });
const digests = base => ({
  dungeonSha256: digest(base.generatedDungeonSite), descentSha256: digest(base.generatedUnderworldDescentCells),
  cutKeysSha256: digest(base.generatedUnderworldCutKeys()), frontier: base.celestialFrontierGate ?? null,
});
try {
  report.stage = 'new v123 and exact native arrival';
  const storage = freshStorage();
  const { world, base } = await create(storage, generator);
  assert.equal(base.generationProfile.generator, generator);
  assert.deepEqual(base.aetherwildsGatewaySite, plan.site);
  const pristine = world.save(), initialPack2 = world.pack2Snapshot();
  assert.deepEqual(pristine, { schema: 1, seed, edits: [] });
  assert.deepEqual(initialPack2.cells, []);
  const blueprint = gatewayBlueprint();
  for (const { x, y, z, material } of blueprint.cells) {
    const anchor = plan.site.origin;
    const materialAt = base.aetherwildsGatewayMaterial(world.get(anchor.x + x, anchor.y + y, anchor.z + z));
    assert.equal(materialAt?.symbol, 'aw:' + material);
  }
  const terrain = createAetherwildsArrival(seed, { generator });
  assert.deepEqual(terrain.arrival, meadow.originalArrival);
  const { batch, budget } = terrain.stageArrival();
  assert.deepEqual(batch.map(owner => owner.key).sort(), [...meadow.owned].sort());
  assert.equal(budget.owners, 4);
  const { home, distance, checkpoint } = meadow.chosen;
  assert.ok(terrain.admitNativeHabitat('aw:meadow-glider', home,
    { playerDistance: distance, resident: true, capacityAvailable: true, occupied: false }));
  assert.ok(validAetherwildsWildlife(checkpoint, seed, generator));
  const pair = aetherwildsRodPair(plan.site, terrain.arrival);
  assert.deepEqual({ dimension: 'main', x: pair.a.x - 1, y: pair.a.y, z: pair.a.z - 1 }, plan.returned);
  assert.deepEqual(world.save(), pristine);
  assert.deepEqual(world.pack2Snapshot(), initialPack2);
  report.fresh = { ...digests(base), gateway: plan.site.id, exactGatewayCells: blueprint.cells.length,
    arrival: terrain.arrival, pair, renderedOwners: batch.map(owner => owner.key), budget,
    originalActor: checkpoint.entities[0].id, originalActorRecordValidated: true, unchangedSchema1: true, unchangedPack2: true };
  await write();

  report.stage = 'cold v123 terrain with the five original ore edits';
  const scopedV123 = mountainV8Storage(storage);
  for (const [x, y, z, id] of expedition.mined) {
    const symbol = base.aetherwildsGatewayMaterial(world.get(x, y, z))?.symbol;
    assert.ok(isAetherwildsRecipeOre(plan.site, [x, y, z], symbol));
    assert.ok(world.set(x, y, z, id));
  }
  assert.ok(saveM2World(scopedV123, world).ok);
  const beforeV123 = storage.snapshot();
  const coldV123 = openM2World(scopedV123, planM2WorldChoice(String(seed)));
  assert.equal(coldV123.base.generationProfile.generator, generator);
  assert.deepEqual(coldV123.base.aetherwildsGatewaySite, plan.site);
  assert.deepEqual(coldV123.world.save(), { ...pristine, edits: expedition.mined });
  assert.deepEqual(coldV123.world.pack2Snapshot(), initialPack2);
  assert.deepEqual(storage.snapshot(), beforeV123);
  report.coldV123 = { exactEdits: expedition.mined, gateway: coldV123.base.aetherwildsGatewaySite.id,
    exactStorageAfterCold: true, saveSha256: digest(beforeV123), unchangedPack2: true };
  await write();

  for (const expected of historical.results) {
    report.stage = 'occupied ' + expected.original + ' slot';
    const priorStorage = freshStorage(), scoped = mountainV8Storage(priorStorage);
    const { world: prior } = await create(priorStorage, expected.original);
    for (const [x, y, z, id] of expected.terrain.edits) assert.ok(prior.set(x, y, z, id));
    for (const [x, y, z, id, state] of expected.pack2.cells) assert.ok(prior.placePack2(x, y, z, id, state));
    assert.ok(saveM2World(scoped, prior).ok);
    const before = priorStorage.snapshot();
    const historicalGeometry = digests(prior.base);
    const profileJournal = V8_STORAGE_PREFIX + worldSlotKey(seed) + BIOME_PROFILE_SUFFIX + '-journal';
    await assert.rejects(create(priorStorage, generator), { message: 'Additional local seed ownership: ' + profileJournal });
    assert.deepEqual(priorStorage.snapshot(), before);
    const cold = openM2World(scoped, planM2WorldChoice(String(seed)));
    assert.equal(cold.base.generationProfile.generator, expected.original);
    assert.deepEqual(cold.world.save(), expected.terrain);
    assert.deepEqual(cold.world.pack2Snapshot(), expected.pack2);
    assert.deepEqual(priorStorage.snapshot(), before);
    assert.equal(Boolean(cold.base.celestialFrontierGate), expected.oldFrontierRetained);
    assert.equal(cold.base.aetherwildsGatewaySite, undefined);
    const observed = digests(cold.base);
    assert.deepEqual(observed, historicalGeometry);
    assert.equal(observed.dungeonSha256, expected.oldDungeonSha256);
    if (expected.oldFrontierRetained) assert.deepEqual(observed, digests(base));
    report.historical.push({ generator: expected.original, exactStorageAfterRefusalAndCold: true,
      currentStorageSha256: digest(before), ...observed });
    await write();
  }

  report.stage = 'preserve the original v121 landing and paired rod for seed -757';
  const legacyBytes = await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/original-prismatic-facet-orchid-v1220-stock-harvest-and-return.json.gz',
    import.meta.url));
  assert.equal(hash(legacyBytes), '27c827f0729bdecaed940b8fdd80758e48b9ca925455087b432feaa640f6e7ad');
  const legacy = JSON.parse(gunzipSync(legacyBytes));
  assert.deepEqual([legacy.seed, legacy.generator, legacy.pass], [-757, 'mythwrought-world-ascension-v121', true]);
  const { arrival } = createAetherwildsArrival(legacy.seed, { generator: legacy.generator });
  const installed = legacy.overland.actualArrival;
  assert.deepEqual([arrival.x, arrival.feet, arrival.z], [installed.x, Math.floor(installed.feet), installed.z]);
  assert.deepEqual(arrival.rod, JSON.parse(legacy.overland.returnReceipt.request.evidence).sourceRod);
  report.v121 = { seed: legacy.seed, generator: legacy.generator, arrival, archivedInstalledSha256: hash(legacyBytes) };
  report.state = 'passed';
} catch (error) {
  report.state = 'failed';
  report.error = error.stack ?? String(error);
  throw error;
} finally {
  report.elapsedMs = Math.round(performance.now() - start);
  report.cpu = process.cpuUsage(cpu);
  await write();
}
