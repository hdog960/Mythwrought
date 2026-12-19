import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [baseline, candidate, construction, native, ...extra] = process.argv.slice(2);
assert.ok(baseline && candidate && construction && native && !extra.length,
  'Pass BASELINE_RUNTIME CANDIDATE_RUNTIME VERIFIED_STAGE NATIVE_DRAFT');
const read = async path => {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
};
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ placement, paving }, { rows }] = await Promise.all([construction, native].map(read));
const scope = villagePlacementStageScope(placement);
const expected = rows.find(row => row.site.id === scope.site && row.generator === scope.generator && row.state === 'native-draft');
assert.ok(expected);
const { stage } = openVillagePlacementStage(paving, scope);
const { seed, generator } = scope;
assert.deepEqual([digest(placement), digest(paving)], [expected.placementSha256, expected.pavingSha256]);

async function open(runtime) {
  const files = ['nonblock-stage-assets.json', 'src/builder-assets/manual14-layer.mjs'];
  const [manifest, owner] = await Promise.all(files.map(file => readFile(resolve(runtime, file))));
  const { version, assets } = JSON.parse(manifest);
  assert.equal(digest(owner), assets['./' + files[1]]);
  const fromRuntime = path => import(pathToFileURL(resolve(runtime, path)).href);
  const [{ openM2World, planM2WorldChoice }, { mountClosedV41Entrance }, { mountSettlementConstruction }] =
    await Promise.all(['src/manual-biomes/m2-runtime-bridge.mjs', 'src/forgotten-depths/closed-v41-entrance.mjs',
      'src/civilization/settlement-materializer.mjs'].map(fromRuntime));
  const storage = storageForVillageImage(seed, stage.staged);
  const { world: live, source } = openM2World(storage, planM2WorldChoice(String(seed)));
  assert.equal(source, 'primary');
  assert.equal(live.base.generationProfile.generator, generator);
  const world = mountClosedV41Entrance(live, storage);
  const { manual14 } = mountSettlementConstruction(world, storage,
    { includePack3: Object.hasOwn(stage.staged, 'pack3'), allowCompactPack1: true });
  return { version, sha256: digest(manifest), manual14, storage };
}

const runs = await Promise.all([baseline, candidate].map(open));
const snapshot = ({ manual14 }) => JSON.stringify(manual14.snapshot());
const saved = ({ storage }) => Array.from({ length: storage.length }, (_, index) => {
  const key = storage.key(index);
  return [key, storage.getItem(key)];
});
const snapshots = runs.map(snapshot);
const saves = runs.map(saved);
assert.equal(snapshots[0], snapshots[1]);
assert.deepEqual(saves[0], saves[1]);
const cells = runs[0].manual14.layer.entries();
const probeMap = new Map();
for (const cell of [...stage.road.map(row => row.at), ...cells.map(row => row.at), ...cells.flatMap(row => row.supports)])
  probeMap.set(cell.join(','), cell);
const probes = [...probeMap.values()];
const measure = ({ manual14 }, repeats) => {
  const started = performance.now(), cpuStart = process.cpuUsage();
  let matches = 0;
  for (let pass = 0; pass < repeats; pass++)
    for (const cell of probes) if (manual14.supportsLegacyCell(cell)) matches++;
  const cpu = process.cpuUsage(cpuStart);
  return { elapsedMs: performance.now() - started, cpuMs: (cpu.user + cpu.system) / 1000, matches };
};
const firstPass = runs.map(run => measure(run, 1));
for (const cell of probes) assert.equal(runs[0].manual14.supportsLegacyCell(cell), runs[1].manual14.supportsLegacyCell(cell));
const samples = runs.map(() => []);
for (let i = 0; i < 5; i++) {
  for (const index of i % 2 ? [1, 0] : [0, 1]) samples[index].push(measure(runs[index], 6));
}
assert.deepEqual(samples[0].map(result => result.matches), samples[1].map(result => result.matches));
assert.deepEqual(runs.map(snapshot), snapshots);
assert.deepEqual(runs.map(saved), saves);
console.log(JSON.stringify({ node: process.version, scope, stage: { placement: digest(placement), paving: digest(paving) },
  manualCells: cells.length, uniqueProbes: probes.length, queriesPerSample: probes.length * 6,
  snapshotIdentical: true, storageIdentical: true,
  runtimes: runs.map(({ version, sha256 }, index) => ({ version, manifestSha256: sha256, firstPass: firstPass[index], samples: samples[index] }))
}, null, 2));
