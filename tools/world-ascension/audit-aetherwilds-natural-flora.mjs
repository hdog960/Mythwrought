import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { createAetherwildsProvider, BIOMES } from '../../src/aetherwilds/provider.mjs';
import { createComposedWorld } from '../../src/aetherwilds/composed-world.mjs';
import { ACQUISITION16 } from '../../src/aetherwilds/harvest-sixteen.mjs';
import { treePlan } from '../../src/aetherwilds/verdant-trees.mjs';
import { WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { collides } from '../../src/voxel.mjs';
import { createAetherwildsArrival } from '../../src/world-ascension/aetherwilds-arrival.mjs';
import { SURVEYED_AETHERWILDS_GATEWAY_SEED as seed } from '../../src/world-ascension/aetherwilds-gateway.mjs';
import { observeAetherwildsHarvest } from '../../src/world-ascension/aetherwilds-local-harvest.mjs';

const output = process.argv[2];
assert.ok(output, 'Provide a path for the native flora report');
const terrain = createAetherwildsArrival(seed, { generator });
const provider = createAetherwildsProvider({ worldSeed: seed, isolatedCandidate: true });
const world = createComposedWorld(provider, { expandedMorphology: true });
const plants = new Map(ACQUISITION16.filter(row => /mature.*harvest/.test(row.method))
  .map(row => [row.source, row]));
const center = [Math.floor(terrain.arrival.x), Math.floor(terrain.arrival.z)];
const regions = new Map();
const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const position = ([x, feet, z]) => ({ x, feet, z });
const found = new Map();
const ranges = [];

function* perimeter(radius, stride = 1) {
  for (let dz = -radius; dz <= radius; dz += stride) for (let dx = -radius; dx <= radius; dx += stride) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) === radius) yield [dx, dz];
  }
}

for (let radius = 0; radius <= 4608 && regions.size < BIOMES.length; radius += 96) {
  for (const [dx, dz] of perimeter(radius, 96)) {
    const x = center[0] + dx, z = center[1] + dz;
    const { biome, biomeWeights } = provider.surface(x, z);
    if (!regions.has(biome) && biomeWeights.filter(weight => weight > 0).length === 1) regions.set(biome, [x, z]);
  }
}
assert.equal(regions.size, BIOMES.length);

function grounded(x, y, z) {
  const { height } = world.surface(x, z);
  for (const feet of [y, height + 1, y - 1, y + 1, height + 2, height + 3]) {
    if (!collides(terrain.world, x + .5, feet, z + .5) && collides(terrain.world, x + .5, feet - .03, z + .5)) {
      return [x, feet, z];
    }
  }
  return null;
}

function qualify(cell, plant) {
  if (!terrain.isNaturalHarvest(...cell, plant)) return null;
  const [x, y, z] = cell;
  const { boxes: [bounds] } = terrain.material(terrain.getVisual(...cell));
  const point = cell.map((value, axis) => value + (bounds[axis] + bounds[axis + 3]) / 2);
  for (const [dx, dz] of directions) {
    const stance = grounded(x + 2 * dx, y, z + 2 * dz);
    const approachStart = grounded(x + 3 * dx, y, z + 3 * dz);
    if (!stance || !approachStart) continue;
    const eye = [stance[0] + .5, stance[1] + 1.55, stance[2] + .5];
    const ray = point.map((value, axis) => value - eye[axis]);
    const distance = Math.hypot(...ray);
    const facing = ray.map(value => value / distance);
    const pose = { x: eye[0], feet: stance[1], z: eye[2], onGround: true };
    const read = (source = terrain, player = pose, resident = () => true) =>
      observeAetherwildsHarvest(source, player, eye, facing, resident);
    const observation = read();
    if (observation?.plant !== plant || observation.cell.some((value, axis) => value !== cell[axis])) continue;
    const route = [approachStart, stance].map(position);
    const forward = traverseRetainedDescent(terrain.world, route);
    const reverse = traverseRetainedDescent(terrain.world, route.toReversed());
    if (!forward.ok || !reverse.ok) continue;
    assert.equal(read(terrain, { ...pose, onGround: false }), null);
    assert.equal(read(terrain, pose, (...point) => point.join() !== cell.join()), null);
    assert.equal(read({ ...terrain, isNaturalHarvest: () => false, isNaturalRenewal: () => false }), null);
    return {
      biome: terrain.biomeAt(x, z), cell, point, stance, approach: [approachStart, stance],
      material: plant, item: plants.get(plant).item, observation, forward, reverse,
      unloadedAndAirborneRefused: true, foreignOwnershipRefused: true
    };
  }
  return null;
}

for (const [biome, [cx, cz]] of regions) {
  let tested = 0;
  for (let radius = 0; radius <= 42; radius++) for (const [dx, dz] of perimeter(radius)) {
    const x = cx + dx, z = cz + dz;
    const column = world.surface(x, z);
    if (column.biome !== biome) continue;
    const scanHeight = biome === BIOMES[0] ? 8 : 4;
    for (let y = column.height + 1; y <= column.height + scanHeight; y++) {
      const plant = world.cell(x, y, z);
      if (!plants.has(plant) || found.has(plant)) continue;
      const result = qualify([x, y, z], plant);
      if (result) found.set(plant, result);
    }
    tested++;
  }
  ranges.push({ biome, center: [cx, cz], tested });
}

const lily = 'aw:lantern-lily-bloom';
if (!found.has(lily)) {
  const [cx, cz] = regions.get(BIOMES[0]).map(value => Math.floor(value / 16));
  search: for (let radius = 0; radius <= 30; radius++) for (const [dx, dz] of perimeter(radius)) {
    const plan = treePlan(provider.metadata.seed, cx + dx, cz + dz, world.surface);
    if (plan?.species !== 'lantern-lily') continue;
    for (let y = plan.y + 3; y <= plan.y + 5; y++)
      for (let z = plan.z - 3; z <= plan.z + 3; z++) for (let x = plan.x - 3; x <= plan.x + 3; x++) {
        if (world.cell(x, y, z) !== lily) continue;
        const result = qualify([x, y, z], lily);
        if (result) {
          found.set(lily, result);
          break search;
        }
      }
  }
}

const qualifications = [...found.values()];
const missing = [...plants.keys()].filter(plant => !found.has(plant));
const report = { seed, generator, center, total: plants.size,
  ranges: ranges.map(row => ({ ...row, qualified: qualifications.filter(plant => plant.biome === row.biome).length })),
  qualifications, missing };
await writeFile(output, JSON.stringify(report, null, 2) + '\n');
assert.deepEqual(missing, []);
console.log(JSON.stringify({ total: plants.size, ranges: report.ranges }));
