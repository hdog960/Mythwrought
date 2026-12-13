import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';
import { physicalRegionAt } from '../../src/world-height.mjs';
import { createAetherwildsArrival } from '../../src/world-ascension/aetherwilds-arrival.mjs';
import { observeAetherwildsHarvest } from '../../src/world-ascension/aetherwilds-local-harvest.mjs';

const [output, fixturePath] = process.argv.slice(2);
assert.ok(output, 'Pass a fresh Aetherwilds overland report path');
const directory = new URL('../../docs/developer-checkpoints/evidence/2026-12-12/', import.meta.url);
const load = async name => JSON.parse(await readFile(new URL(name, directory), 'utf8'));
const { seed, generator, arrival, cases, archivedPrefix } = fixturePath
  ? JSON.parse(await readFile(fixturePath, 'utf8'))
  : await load('v910-aetherwilds-overland-fixture.json');
const { qualifications } = await load('v877-aetherwilds-native-flora.json');
if (archivedPrefix) {
  const { route } = await load(archivedPrefix.file);
  assert.equal(route.length, archivedPrefix.positions);
  assert.equal(createHash('sha256').update(JSON.stringify(route)).digest('hex'), archivedPrefix.digest);
  const prefix = route.map(({ x, feet, z }) => [x, feet, z]);
  const { oldResume, newResume, rodBypass } = archivedPrefix;
  assert.equal(newResume, rodBypass.length - 1);
  assert.deepEqual(rodBypass[0], prefix[0]);
  assert.deepEqual(rodBypass.at(-1), prefix[oldResume]);
  const expected = [...rodBypass.slice(0, -1), ...prefix.slice(oldResume)];
  for (const { path } of cases) assert.deepEqual(path.slice(0, expected.length), expected);
}
const terrain = createAetherwildsArrival(seed, { generator });
assert.deepEqual(terrain.arrival, arrival);
const { world } = terrain;
const start = [Math.floor(arrival.x), arrival.feet, Math.floor(arrival.z)];
const { rod } = arrival;
const position = ([x, feet, z]) => ({ x, feet, z });

const results = cases.map(({ id, path, digest, resource, crossed, forward, reverse }) => {
  assert.deepEqual(path[0], start);
  assert.deepEqual(path.at(-1), resource.stance);
  assert.deepEqual(resource, qualifications.find(row => row.material === resource.material));
  assert.equal(createHash('sha256').update(JSON.stringify(path)).digest('hex'), digest);
  const transitions = [];
  const sections = new Set();
  for (const [index, cell] of path.entries()) {
    const [x, feet, z] = cell;
    const prior = path[index - 1];
    sections.add(physicalRegionAt(x, feet, z).key);
    assert.ok(x !== rod.x || z !== rod.z || feet < rod.y - 1 || feet > rod.y + 3);
    assert.notEqual(world.get(x, feet - 1, z), BLOCK.AIR);
    assert.ok(collides(world, x + .5, feet - .002, z + .5));
    assert.equal(collides(world, x + .5, feet, z + .5), false);
    if (prior) {
      assert.equal(Math.abs(x - prior[0]) + Math.abs(z - prior[2]), 1);
      assert.ok(Math.abs(feet - prior[1]) <= 1);
      const biome = terrain.biomeAt(x, z);
      if (biome !== terrain.biomeAt(prior[0], prior[2])) transitions.push({ p: cell, biome });
    }
  }
  assert.deepEqual(transitions, crossed);
  const approach = path.map(position);
  assert.deepEqual(traverseRetainedDescent(world, approach), forward);
  assert.deepEqual(traverseRetainedDescent(world, approach.toReversed()), reverse);
  assert.ok(forward.ok && reverse.ok);
  const [x, feet, z] = resource.stance;
  const eye = [x + .5, feet + 1.55, z + .5];
  const ray = resource.point.map((value, axis) => value - eye[axis]);
  const range = Math.hypot(...ray), facing = ray.map(value => value / range);
  const player = { x: eye[0], feet, z: eye[2], onGround: true };
  assert.deepEqual(observeAetherwildsHarvest(terrain, player, eye, facing, () => true), resource.observation);
  assert.equal(terrain.harvestRevision(), 0);
  return { id, digest, positions: path.length, sections: sections.size, forward, reverse, transitions,
    unchangedOriginalObservation: resource.observation, unharvested: true };
});
await writeFile(output, JSON.stringify({ seed, generator, arrival, results }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ seed, cases: results.map(({ id, positions, sections }) => ({ id, positions, sections })) }));
