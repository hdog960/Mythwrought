import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { createAetherwildsArrival } from '../../src/world-ascension/aetherwilds-arrival.mjs';
import { observeAetherwildsHarvest } from '../../src/world-ascension/aetherwilds-local-harvest.mjs';
import { aetherwildsSeedPlot, observeAetherwildsSeedPlot } from '../../src/world-ascension/aetherwilds-seed-propagation.mjs';

const [output] = process.argv.slice(2);
assert.ok(output, 'Pass a fresh Aetherwilds seed propagation report path');
const witnessPath = new URL('../../docs/developer-checkpoints/evidence/2026-12-12/v574-surveyed-native-propagation.json',
  import.meta.url);
const { seed, worldDayMs, sites, landing } = JSON.parse(await readFile(witnessPath, 'utf8'));
const terrain = createAetherwildsArrival(seed, { generator });
const { world, arrival } = terrain;
assert.deepEqual([arrival.x, arrival.feet, arrival.z], landing);
const standing = { ...arrival, onGround: true };

function observe(observer, player, point) {
  const eye = [player.x, player.feet + 1.55, player.z];
  const ray = point.map((position, axis) => position - eye[axis]);
  const distance = Math.hypot(...ray);
  return observer(terrain, player, eye, ray.map(delta => delta / distance), () => true);
}

const results = sites.map(crop => {
  const path = crop.original.native.path.map(([x, feet, z]) => ({ x, feet, z }));
  const { x, feet, z } = path.at(-1);
  const player = { x: x + .5, feet, z: z + .5, onGround: true };
  const forward = traverseRetainedDescent(world, path);
  const reverse = traverseRetainedDescent(world, path.toReversed());
  assert.ok(forward.ok && reverse.ok);
  const seedSource = observe(observeAetherwildsHarvest, player, crop.original.aim);
  assert.deepEqual(seedSource?.cell, crop.original.cell);
  assert.equal(seedSource.item, crop.item);
  assert.ok(terrain.hasOriginalSeedSoil(aetherwildsSeedPlot(seed, crop.plot.cell, generator)));
  const { action, cell } = observe(observeAetherwildsSeedPlot, standing, crop.plot.aim);
  assert.equal(action, 'plant');
  assert.deepEqual(cell, crop.plot.cell);
  return { plant: crop.plant, seedSource, plot: cell, forward, reverse };
});

const dayStart = 1000;
const readyAt = dayStart + worldDayMs;
const records = sites.map(({ plot, plant, item }) => ({ cell: plot.cell, plant, item, cycles: 1, readyAt }));
terrain.applySeedPropagation(records, dayStart);
for (const crop of sites) assert.equal(observe(observeAetherwildsSeedPlot, standing, crop.plot.aim)?.action, 'growing');
assert.deepEqual(terrain.refreshSeedPropagation(readyAt - 1), []);
assert.deepEqual(terrain.refreshSeedPropagation(readyAt), records.map(({ cell }) => cell));
for (const [index, crop] of sites.entries()) {
  const mature = observe(observeAetherwildsSeedPlot, standing, crop.matureAim);
  assert.equal(mature?.action, 'harvest');
  assert.deepEqual(mature.cell, crop.plot.cell);
  results[index].mature = mature;
}
await writeFile(output, JSON.stringify({ seed, generator, arrival, worldDayMs, results,
  immatureAtMs: readyAt - 1, matureAtMs: readyAt, projectionOnly: true }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ seed, generator, plots: results.length, worldDayMs, matureAtMs: readyAt }));
