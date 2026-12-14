import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const [runtime, output, ...trials] = process.argv.slice(2);
assert.ok(runtime && output && trials.length,
  'Pass a runtime checkout, report path and trials such as v47:27051 v48:30248 v120:167826651');
const source = path => import(new URL(path, pathToFileURL(runtime + '/')));
const [
  { FourRegionWorld, fourRegionProfile, isCombinedSeedAdmissionRefusal },
  { WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR: v48, WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR: v47,
    WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR: v120 },
] = await Promise.all([source('src/manual-biomes/profile-world.mjs'), source('src/environment-ground.mjs')]);
const generators = { v47, v48, v120 };
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const results = [];
for (const value of trials) {
  const match = /^(v47|v48|v120):(-?\d+)$/.exec(value);
  assert.ok(match, 'Invalid dungeon trial ' + value);
  const seed = Number(match[2]), generator = generators[match[1]];
  assert.ok(seed === (seed | 0), 'Expected a signed 32-bit seed');
  const start = performance.now();
  try {
    const world = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
    const elapsedMs = performance.now() - start, site = world.generatedDungeonSite;
    assert.ok(site, 'The requested profile published no dungeon site');
    results.push({ seed, generator, admits: true, site, cutDigest: digest([...world.generatedUnderworldCutKeys()]),
      saveDigest: digest(world.save()), landing: world.lowestUnderworldLanding, elapsedMs });
  } catch (error) {
    if (!isCombinedSeedAdmissionRefusal(error)) throw error;
    results.push({ seed, generator, admits: false, refusal: error.message, elapsedMs: performance.now() - start });
  }
  console.log(JSON.stringify(results.at(-1)));
}
await writeFile(output, JSON.stringify(results, null, 2) + '\n');
