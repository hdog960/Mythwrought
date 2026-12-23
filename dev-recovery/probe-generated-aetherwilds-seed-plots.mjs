import assert from 'node:assert/strict';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { GENERATED_AETHERWILDS_GATEWAY_SEED } from '../src/world-ascension/aetherwilds-gateway.mjs';
import { observeAetherwildsHarvest } from '../src/world-ascension/aetherwilds-local-harvest.mjs';
import { aetherwildsSeedPlot, observeAetherwildsSeedPlot } from '../src/world-ascension/aetherwilds-seed-propagation.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { SKY_DAY_MS } from '../src/world-clock.mjs';

const seed = GENERATED_AETHERWILDS_GATEWAY_SEED;
const terrain = createAetherwildsArrival(seed);
const landing = [225, 25, -557];
const sites = [
  {
    plant: 'aw:cloud-clover',
    original: { cell: [221, 26, -556], aim: [221.5, 26.25, -555.5], route: [landing] },
    plot: { cell: [222, 27, -553], aim: [222.5, 26.98, -552.5], route: [landing, [224, 26, -556]] },
  },
  {
    plant: 'aw:sun-grass',
    original: { cell: [230, 27, -550], aim: [230.5, 27.55, -549.5],
      route: [landing, [226, 25, -556], [227, 26, -555], [228, 26, -554]] },
    plot: { cell: [229, 26, -553], aim: [229.5, 25.98, -552.5], route: [landing, [226, 25, -556]] },
  },
];
function checkCourse({ route }) {
  const stations = route.map(([x, feet, z]) => ({ x, feet, z }));
  const outward = traverseRetainedDescent(terrain.world, stations);
  const inward = traverseRetainedDescent(terrain.world, stations.toReversed());
  assert.equal(outward.ok, true, JSON.stringify(outward));
  assert.equal(inward.ok, true, JSON.stringify(inward));
  return { outward, inward };
}

function observe(callback, route, aim) {
  const [x, feet, z] = route.at(-1);
  const pose = { x: x + .5, feet, z: z + .5, onGround: true };
  const eye = [pose.x, feet + 1.55, pose.z];
  const offset = aim.map((value, axis) => value - eye[axis]);
  return callback(terrain, pose, eye, offset.map(value => value / Math.hypot(...offset)), () => true);
}

assert.deepEqual([Math.floor(terrain.arrival.x), terrain.arrival.feet, Math.floor(terrain.arrival.z)], landing);
assert.equal(aetherwildsSeedPlot(seed, landing), undefined);
assert.equal(aetherwildsSeedPlot(seed, [226, 25, -557]), undefined);
const signed19 = createAetherwildsArrival(19);
for (const cell of [[-1979, 33, -2016], [-1979, 36, -2044]]) {
  assert.ok(signed19.hasOriginalSeedSoil(aetherwildsSeedPlot(19, cell)));
  assert.equal(aetherwildsSeedPlot(seed, cell), undefined);
}
const proved = sites.map(({ plant, original, plot }) => {
  const gather = observe(observeAetherwildsHarvest, original.route, original.aim);
  const placement = aetherwildsSeedPlot(seed, plot.cell);
  assert.equal(gather?.plant, plant);
  assert.deepEqual(gather.cell, original.cell);
  assert.equal(gather.item, placement?.item);
  assert.ok(terrain.hasOriginalSeedSoil(placement));
  assert.equal(aetherwildsSeedPlot(19, plot.cell), undefined);
  const action = aim => observe(observeAetherwildsSeedPlot, plot.route, aim);
  assert.equal(action(plot.aim)?.action, 'plant');
  const before = terrain.getVisual(...plot.cell);
  const soil = terrain.getVisual(plot.cell[0], plot.cell[1] - 1, plot.cell[2]);
  const start = 10000, readyAt = start + SKY_DAY_MS;
  const crop = { cell: plot.cell, plant, item: placement.item, cycles: 1, readyAt };
  terrain.applySeedPropagation([crop], start);
  assert.equal(action(plot.aim)?.action, 'growing');
  assert.deepEqual(terrain.refreshSeedPropagation(readyAt - 1), []);
  assert.deepEqual(terrain.refreshSeedPropagation(readyAt), [plot.cell]);
  const matureAim = original.aim.map((value, axis) => value + plot.cell[axis] - original.cell[axis]);
  assert.equal(action(matureAim)?.action, 'harvest');
  assert.equal(observe(observeAetherwildsHarvest, plot.route, matureAim), null);
  terrain.applySeedPropagation([{ ...crop, readyAt: null }], readyAt);
  assert.equal(terrain.getVisual(...plot.cell), before);
  assert.equal(terrain.getVisual(plot.cell[0], plot.cell[1] - 1, plot.cell[2]), soil);
  assert.equal(action(plot.aim)?.action, 'plant');
  return { plant, item: crop.item, original, plot, matureAim, route: { original: checkCourse(original), plot: checkCourse(plot) } };
});
console.log(JSON.stringify({ seed, arrival: terrain.arrival, durationMs: SKY_DAY_MS, sites: proved,
  earlierPlotsRetained: true, rodAndLandingExcluded: true, originalSoilPreserved: true }, null, 2));
