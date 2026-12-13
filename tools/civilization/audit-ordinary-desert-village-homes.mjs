import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { inspectOrdinaryDesertVillageHomes } from '../../src/civilization/desert-village-residents.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [output, ...sources] = process.argv.slice(2);
assert.ok(output && sources.length > 0);
const sha = value => createHash('sha256').update(value).digest('hex');
const results = [];
for (const path of sources) {
  const bytes = await readFile(path);
  const { placement, paving } = JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
  const scope = villagePlacementStageScope(placement);
  const { stage } = openVillagePlacementStage(paving, scope);
  assert.ok(stage?.road.length);
  const storage = storageForVillageImage(scope.seed, stage.staged);
  const before = Array.from({ length: storage.length }, (_, index) => storage.key(index)).map(key => [key, storage.getItem(key)]);
  const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  assert.equal(source, 'primary');
  assert.equal(world.base.generationProfile.generator, scope.generator);
  mountSettlementConstruction(world, storage, { includePack3: Object.hasOwn(stage.staged, 'pack3') });
  const homes = inspectOrdinaryDesertVillageHomes(world, scope.site, stage.plots);
  assert.deepEqual(Array.from({ length: storage.length }, (_, index) => storage.key(index)).map(key => [key, storage.getItem(key)]), before);
  const row = { scope, placementSha256: sha(placement), pavingSha256: sha(paving), plots: stage.plots, pavingCells: stage.road.length,
    homes: homes.map(({ id, house, sourceVersion, bed, route }) => ({ id, house, sourceVersion, bed,
      positions: route.length, door: route[0], home: route.at(-1) })), exactNativeReopen: true };
  console.log(JSON.stringify({ site: scope.site, houses: stage.plots.filter(plot => plot.canonicalId.includes(':house:')).length,
    routes: homes.length, pavingCells: row.pavingCells }));
  results.push(row);
}
await writeFile(output, JSON.stringify({ scope: 'Read-only native portable Desert residence qualification', results }, null, 2) + '\n', { flag: 'wx' });
