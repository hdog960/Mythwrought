import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { WORLD_ASCENSION_PEAKS_GENERATOR, WORLD_ASCENSION_SANDS_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { chunkCoord, meshChunk } from '../../src/voxel.mjs';

const profiles = [WORLD_ASCENSION_PEAKS_GENERATOR, WORLD_ASCENSION_SANDS_GENERATOR];
const signedBasins = [
  { seed: -743, basin: [619, -108], outside: [650, -108] },
  { seed: 10301, basin: [454, -149], outside: [490, -149] },
];

function mesh(world, [x, z]) {
  const start = performance.now();
  const vertices = meshChunk(world, chunkCoord(x), chunkCoord(z));
  const ms = Math.round(performance.now() - start);
  const bytes = new Uint8Array(vertices.buffer, vertices.byteOffset, vertices.byteLength);
  assert.ok(bytes.length > 0);
  return { ms, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
}

function summarize(samples) {
  const { bytes, sha256 } = samples[0];
  assert.ok(samples.every(sample => sample.bytes === bytes && sample.sha256 === sha256));
  const timingsMs = samples.map(sample => sample.ms);
  return { timingsMs, medianMs: timingsMs.toSorted((a, b) => a - b)[1], bytes, sha256 };
}

const cases = signedBasins.map(({ seed, basin, outside }) => {
  const [x, z] = basin;
  const adjacent = [x, z + 16];
  const points = { basin, adjacent, outside };
  const trials = new Map(profiles.map(profile => [profile, { basin: [], adjacent: [], outside: [] }]));
  for (let round = 0; round < 3; round++) {
    for (const generator of round % 2 ? profiles.toReversed() : profiles) {
      const world = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
      const sample = trials.get(generator);
      // Neighbor loads share the first chunk's immutable terrain and tile cache.
      sample.basin.push(mesh(world, basin));
      sample.adjacent.push(mesh(world, adjacent));
      sample.outside.push(mesh(new FourRegionWorld(seed, world.generationProfile), outside));
      assert.deepEqual(world.save().edits, []);
    }
  }
  const results = profiles.map(generator => ({ generator, ...Object.fromEntries(Object.entries(trials.get(generator))
    .map(([region, samples]) => [region, summarize(samples)])) }));
  assert.notEqual(results[0].basin.sha256, results[1].basin.sha256);
  assert.equal(results[0].outside.sha256, results[1].outside.sha256);
  return { seed, points, results };
});
console.log(JSON.stringify({ node: process.version, platform: process.platform, cases }, null, 2));
