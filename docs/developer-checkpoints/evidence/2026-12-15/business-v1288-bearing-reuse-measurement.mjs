import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
const [output, candidate] = process.argv.slice(2);
const load = path => import(pathToFileURL(join(path.startsWith('src/') ? candidate : process.cwd(), path)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const originalPath = 'docs/developer-checkpoints/evidence/2026-12-14/original-desert-large-shops-v1237-first-authored-turns-native.json';
const [original, placed, stage, replay, m2, construction, discovery, bearing] = await Promise.all([
  readFile(originalPath), readFile(originalPath + '.r2-bookshop-desert-large-03.stage.json.gz').then(gunzipSync),
  load('src/civilization/placement-stage.mjs'), load('tools/civilization/village-plot-replay.mjs'), load('src/manual-biomes/m2-runtime-bridge.mjs'),
  load('src/civilization/settlement-materializer.mjs'), load('src/civilization/site-discovery.mjs'), load('src/civilization/settlement-foundation-centers.mjs'),
]);
assert.equal(sha(original), 'c75b9aa450bbe79a944b04713851114f196bffc921ec80c0cc40ac424f1d2041');
assert.equal(sha(placed), 'c4ed79250ada5c28f70f037b378f02360ef70cd87e167a865a60670feb5af479');
const { site } = JSON.parse(original);
const scope = stage.villagePlacementStageScope(placed.toString());
const { before } = stage.openVillagePlacementStage(placed.toString(), scope).stage;
const beforeSha = sha(JSON.stringify(before));
const boot = performance.now();
const storage = replay.storageForVillageImage(scope.seed, before);
const { world, source } = m2.openM2World(storage, m2.planM2WorldChoice(String(scope.seed)));
assert.equal(source, 'primary');
assert.equal(world.base.generationProfile.generator, scope.generator);
construction.mountSettlementConstruction(world, storage, { includePack3: Object.hasOwn(before, 'pack3'), allowCompactPack1: true });
const bootMs = Math.round(performance.now() - boot);
console.error(JSON.stringify({ worldBootMs: bootMs, scope }));
let rawReads = 0, observations = 0;
const regional = discovery.createRegionalBearingReader(world, 3, -1, site.biome, (...args) => {
  rawReads++;
  return discovery.readSettlementPlotBearing(...args);
});
const open = () => {
  const read = regional();
  return (...args) => { observations++; return read(...args); };
};
const reach = 64, current = () => true;
const originalIndex = () => {
  const read = open();
  return bearing.scanVillageBearingTerrain(world, site, (x, z) => read(world, x, z, site.biome), current, reach);
};
const revisedIndex = bearing.createSettlementBearingTerrainReader(world, open);
function measure(scan) {
  const start = performance.now(), cpu = process.cpuUsage(), beforeReads = rawReads, beforeObservations = observations;
  let result = scan.next(), rows = 0;
  while (!result.done) { rows++; result = scan.next(); }
  const used = process.cpuUsage(cpu);
  return [result.value, { ms: Number((performance.now() - start).toFixed(3)), cpuMs: (used.user + used.system) / 1000,
    rows, naturalObservations: observations - beforeObservations, physicalReads: rawReads - beforeReads }];
}
const [first, firstOriginal] = measure(originalIndex());
console.error(JSON.stringify({ firstOriginal }));
const [prepared, firstRevisedWithWarmRegional] = measure(revisedIndex(site, current, reach));
const [retry, originalRetryWithWarmRegional] = measure(originalIndex());
const [reused, revisedRetry] = measure(revisedIndex(site, current, reach));
assert.deepEqual(first, prepared);
assert.deepEqual(first, retry);
assert.equal(reused, prepared);
assert.equal(revisedRetry.rows + revisedRetry.naturalObservations + revisedRetry.physicalReads, 0);
assert.equal(sha(JSON.stringify(before)), beforeSha);
const report = { scope, site: site.center, grid: [first.size, first.size], exactGridBytes: first.top.byteLength + first.missing.byteLength,
  sourceStageSha256: sha(placed), beforeSha, bootMs, firstOriginal, firstRevisedWithWarmRegional, originalRetryWithWarmRegional, revisedRetry,
  identicalIndexBytes: true, zeroGeometryReads: true };
await writeFile(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
