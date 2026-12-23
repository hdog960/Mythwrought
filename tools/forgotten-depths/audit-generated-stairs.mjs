import assert from 'node:assert/strict';
import { WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';

const [input = '27051', ...extra] = process.argv.slice(2);
const seed = Number(input);
assert.ok(/^-?\d+$/.test(input) && seed === (seed | 0) && !extra.length, 'Pass one signed v47 seed');
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const storage = { getItem: () => null };
const world = mountClosedV41Entrance(new Pack2LiveWorld(base), storage);
const { geometry, furnishing, projectOpenDoors } = world.forgottenDepthsLayout;
const before = world.save();

function walkStations(waypoints) {
  const [x, feet, z] = waypoints[0];
  const route = [{ x, feet, z }];
  for (const [index, end] of waypoints.slice(1).entries()) {
    const start = waypoints[index];
    const difference = end.map((coordinate, axis) => coordinate - start[axis]);
    const steps = Math.max(...difference.map(Math.abs));
    for (let offset = 1; offset <= steps; offset++) {
      const [x, feet, z] = start.map((coordinate, axis) => Math.round(coordinate + difference[axis] * offset / steps));
      route.push({ x, feet, z });
    }
  }
  return route;
}

const stairs = geometry.stairs.map(({ x, y, z, id, keyId }) => {
  const waypoints = [[x, y + 1, z - 5], [x - 8, y + 1, z - 5], [x - 8, y + 1, z], [x - 7, y + 1, z],
    [x + 5, y + 13, z], [x + 6, y + 13, z], [x + 6, y + 13, z - 5], [x, y + 13, z - 5]];
  const route = walkStations(waypoints), reverse = route.toReversed();
  const gate = furnishing.gates.find(candidate => candidate.id === id);
  projectOpenDoors([]);
  assert.ok(gate.cells.every(cell => world.get(...cell) === BLOCK.STONE));
  const closed = traverseRetainedDescent(world, reverse);
  assert.equal(closed.ok, false, 'The closed hatch must refuse descent');
  const { x: blockedX, feet, z: blockedZ } = closed.blockedAt;
  assert.ok(gate.cells.some(([x, y, z]) => x === blockedX && y === feet && z === blockedZ));
  // This native test projects one authored hatch and exercises its original
  // body route. The browser verifies the separate key and hatch receipts.
  projectOpenDoors([id]);
  assert.ok(gate.cells.every(cell => world.get(...cell) === BLOCK.AIR));
  const up = traverseRetainedDescent(world, route), down = traverseRetainedDescent(world, reverse);
  assert.ok(up.ok && down.ok, JSON.stringify({ id, up, down }));
  return { id, key: keyId, bottom: waypoints[0], top: waypoints.at(-1), stations: route.length, closed, up, down };
});
projectOpenDoors([]);
assert.deepEqual(world.save(), before);
console.log(JSON.stringify({ seed, generator, graph: world.forgottenDepthsSource.graph, stairs, saveExact: true }, null, 2));
