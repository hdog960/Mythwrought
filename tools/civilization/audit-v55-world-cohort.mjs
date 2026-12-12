import assert from 'node:assert/strict';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { canAdmitCombinedRandomSeed } from '../../src/manual-biomes/profile-world.mjs';

const inputs = process.argv.slice(2);
const seeds = inputs.map(Number);
assert.ok(seeds.length && inputs.every(value => /^-?\d+$/.test(value)) &&
  seeds.every(seed => (seed | 0) === seed) && new Set(seeds).size === seeds.length,
'Pass distinct signed 32-bit seeds to the original v55 world admission guard.');

for (const seed of seeds) {
  const start = performance.now();
  const admitted = canAdmitCombinedRandomSeed(seed, generator);
  console.log(JSON.stringify({ seed, generator, admitted, elapsedMs: Math.round(performance.now() - start) }));
}
