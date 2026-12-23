import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, mayHaveSettlementBiome, settlementClassAtRegion } from '../../src/civilization/site-discovery.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length, 'Pass FRESH_REPORT.json');
const started = performance.now();
const canonicalId = 'r2:temple:mountain:medium:02';
const sourceVersion = '766d57c3e4a83dc51b758b8cc597120d8000c795331461af118f866c748a2349';
const sourceScope = { seed: 1518278573, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:1518278573:-1:0' };
const scopeRegions = [[-6, 5], [0, -6]];
const input = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/original-cragpost-v1208-natural-stage-pair.json.gz', import.meta.url);
const bytes = await readFile(input);
assert.equal(createHash('sha256').update(bytes).digest('hex'), 'ac1826239fed7f23f5a02a49fa2f5009f379bd96b8dcc30c0f7e58e0dbd6134e');
const { placement } = JSON.parse(gunzipSync(bytes));
const { stage } = openVillagePlacementStage(placement, sourceScope);
const storage = storageForVillageImage(sourceScope.seed, stage.before);
const opened = openM2World(storage, planM2WorldChoice(String(sourceScope.seed)));
assert.equal(opened.source, 'primary');
assert.equal(opened.world.base.generationProfile.generator, sourceScope.generator);
const { world } = opened;
mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
const worldMilliseconds = Math.round(performance.now() - started);
const snapshot = () => [world.save(), world.pack2Snapshot(), readVillagePlacementSave(storage, sourceScope.seed, { includePack3: true })];
const before = snapshot();

const discoveries = scopeRegions.map(region => {
  assert.equal(settlementClassAtRegion(sourceScope.seed, ...region), 'town');
  assert.ok(mayHaveSettlementBiome(sourceScope.seed, ...region, 'mountain', false));
  return { region, site: discoverProceduralSettlementSite(world, ...region) };
});
assert.deepEqual(snapshot(), before);
const report = { canonicalId, sourceVersion, sourceScope, discoveries, probes: [], geometryReads: 0, transferReads: 0,
  worldMilliseconds, milliseconds: Math.round(performance.now() - started), sourceSaveUnchanged: true, productionQualified: false };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(report));
