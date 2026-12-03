import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root = resolve(import.meta.dirname, '../..'), count = '3'] = process.argv.slice(2);
const samples = Number(count);
assert.ok(Number.isInteger(samples) && samples > 0 && samples <= 5, 'Pass a repository checkout and 1–5 samples');
const load = name => import(pathToFileURL(resolve(root, 'src', name)));
const [{ FourRegionWorld, fourRegionProfile }, { WORLD_ASCENSION_WILDS_GENERATOR, WORLD_ASCENSION_FROSTBOUND_GENERATOR },
  { chunkWindow, meshChunk }, { planHeightStream }] = await Promise.all([
  load('manual-biomes/profile-world.mjs'), load('environment-ground.mjs'), load('voxel.mjs'), load('world-height-stream.mjs')
]);
const cases = [
  ['Frozen Worldwyrm', -743, -187, 13, 543], ['Crown of Winter', -743, 149, 10, 658],
  ['Glacier Bridge', 19777, -145, 11, 438], ['Whispering Stones', 19777, -320, 8, 1003]
];
function approach(generator, seed, x, feet, z) {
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
for (const seed of new Set(cases.map(([, seed]) => seed))) {
  new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_WILDS_GENERATOR));
}
const rows = cases.map(([name, ...point], i) => {
  const versions = [WORLD_ASCENSION_WILDS_GENERATOR, WORLD_ASCENSION_FROSTBOUND_GENERATOR];
  const runs = versions.map(() => []);
  for (let sample = 0; sample < samples; sample++) {
    const first = (i + sample) % 2;
    for (const j of [first, 1 - first]) runs[j].push(approach(versions[j], ...point));
  }
  return { name, v4: runs[0], v5: runs[1] };
});
console.log(JSON.stringify(rows, null, 2));
