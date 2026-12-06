import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root = resolve(import.meta.dirname, '../..'), count = '3', baselineRoot] = process.argv.slice(2);
const samples = Number(count);
assert.ok(Number.isInteger(samples) && samples > 0 && samples <= 5, 'Pass a repository checkout and 1–5 samples');
async function loadApproach(checkout) {
  const load = name => import(pathToFileURL(resolve(checkout, 'src', name)));
  const [profiles, generators, voxel, heights] = await Promise.all([
    load('manual-biomes/profile-world.mjs'), load('environment-ground.mjs'), load('voxel.mjs'), load('world-height-stream.mjs'),
  ]);
  return { ...profiles, ...generators, chunkWindow: voxel.chunkWindow, meshChunk: voxel.meshChunk,
    planHeightStream: heights.planHeightStream };
}
const current = await loadApproach(root);
const baseline = baselineRoot ? await loadApproach(baselineRoot) : current;
const cases = baselineRoot ? [
  ['Sleeping Titan', 42, -358, 9, 677], ['Frostfire Shrine', 179, 1434, 9, 1632],
  ['Frozen Worldwyrm', -743, -187, 13, 543],
] : [
  ['Frozen Worldwyrm', -743, -187, 13, 543], ['Crown of Winter', -743, 149, 10, 658],
  ['Glacier Bridge', 19777, -145, 11, 438], ['Whispering Stones', 19777, -320, 8, 1003]
];
function approach(runtime, generator, seed, x, feet, z) {
  const { FourRegionWorld, fourRegionProfile, chunkWindow, meshChunk, planHeightStream } = runtime;
  const started = performance.now();
  const world = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  const ground = chunkWindow(x, z, 2).map(chunk => ({ ...chunk, section: 0 }));
  const owners = planHeightStream(world, { x: x + .5, feet, z: z + .5 }, ground);
  const meshes = owners.filter(owner => owner.section === 0 || owner.occupied).map(({ cx, cz, section }) => meshChunk(world, cx, cz, section));
  const ms = Math.round(performance.now() - started);
  const hash = createHash('sha256');
  for (const mesh of meshes) hash.update(Buffer.from(mesh.buffer, mesh.byteOffset, mesh.byteLength));
  return { ms, sha256: hash.digest('hex'), owners: owners.length, meshed: meshes.length,
    bytes: meshes.reduce((total, mesh) => total + mesh.byteLength, 0) };
}
// Pay the identical inherited cave-source boot cost once for each seed before
// comparing the cold rendering window of fresh world instances.
for (const runtime of new Set([current, baseline])) for (const seed of new Set(cases.map(([, seed]) => seed))) {
  new runtime.FourRegionWorld(seed, runtime.fourRegionProfile(seed, runtime.WORLD_ASCENSION_WILDS_GENERATOR));
}
const rows = cases.map(([name, ...point], i) => {
  const versions = baselineRoot ? [baseline.WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR, current.WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR] :
    [current.WORLD_ASCENSION_WILDS_GENERATOR, current.WORLD_ASCENSION_FROSTBOUND_GENERATOR];
  const runs = [[], []];
  for (let sample = 0; sample < samples; sample++) {
    const first = (i + sample) % 2;
    for (const j of [first, 1 - first]) runs[j].push(approach(j === 0 ? baseline : current, versions[j], ...point));
  }
  if (baselineRoot) {
    const geometry = ({ sha256, owners, meshed, bytes }) => ({ sha256, owners, meshed, bytes });
    const exact = geometry(runs[0][0]);
    for (const run of runs.flat()) assert.deepEqual(geometry(run), exact, name);
    const medianMs = group => group.map(run => run.ms).toSorted((a, b) => a - b)[Math.floor(samples / 2)];
    return { name, point, baseline: runs[0], candidate: runs[1],
      baselineMedianMs: medianMs(runs[0]), candidateMedianMs: medianMs(runs[1]) };
  }
  return { name, v4: runs[0], v5: runs[1] };
});
console.log(JSON.stringify(rows, null, 2));
