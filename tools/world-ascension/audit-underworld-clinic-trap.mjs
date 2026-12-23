import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { review } from '../../assets/civilization/seed27193-v55-temperate-town/review.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { compileKeyProgression } from '../../src/forgotten-depths/key-progression.mjs';
import { trapCatalog } from '../../src/forgotten-depths/traps.mjs';
import { physicalRoute } from '../../src/forgotten-depths/traversal.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { expandDungeonCourse, verifyDungeonCourse } from './dungeon-course.mjs';

const [output] = process.argv.slice(2);
assert.ok(output, 'Pass a fresh clinic trap report path');
const { seed, generator } = review.scope;
const base = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const original = JSON.stringify(base.save());
const world = mountClosedV41Entrance(base, { getItem: () => null });
const source = world.forgottenDepthsSource;
assert.deepEqual([source.id, source.graph], ['fd:v1:27193:0:0', 'fd1:f264a80017c0f541']);
const { graph, geometry, furnishing, binding, projectOpenDoors } = world.forgottenDepthsLayout;
const centers = new Map(geometry.rooms.map(({ id, x, y, z }) => [id, [x, y + 1, z]]));
const keys = compileKeyProgression(graph, geometry, furnishing, binding).rows;
const opened = [];

const audit = (start, points) => verifyDungeonCourse(world, expandDungeonCourse(world, start, points));

function passage(from, to) {
  return physicalRoute(graph, geometry, furnishing, from, to, opened);
}

function corridor(from, to) {
  return passage(from, to).legs.map(({ from, to, id, points }) => {
    const checked = audit(centers.get(from), points);
    assert.deepEqual(checked.route.at(-1), centers.get(to));
    return { from, to, edge: id, ...checked };
  });
}

const entrance = audit(source.socket, [['x', source.entrance[0] + .5]]);
assert.deepEqual(entrance.route.at(-1), source.entrance);
const hub = corridor('r0.0', 'r0.1');
const hatches = ['r1.0', 'r2.0'].map((lower, index) => {
  const key = keys[index];
  const from = index === 0 ? 'r0.1' : 'r1.0';
  assert.deepEqual(key.prior, opened);
  assert.equal(passage(key.upperRoom, lower), null);
  const toKey = corridor(from, key.roomId);
  const toUpper = corridor(key.roomId, key.upperRoom);
  opened.push(key.gateId);
  const [stair] = passage(key.upperRoom, lower).legs;
  const approach = audit(centers.get(key.upperRoom), stair.points.slice(0, 2));
  assert.deepEqual(approach.route.at(-1), key.hatchCell);
  projectOpenDoors(opened);
  const descent = audit(key.hatchCell, stair.points.slice(2));
  assert.deepEqual(descent.route.at(-1), centers.get(lower));
  return { key, toKey, toUpper, approach, descent, lower };
});
assert.deepEqual(opened, ['e47', 'e70']);
const spec = trapCatalog(geometry, furnishing).find(trap => trap.roomId === 'r2.11');
assert.equal(spec.family, 'cursed-tiles');
const toTrap = corridor('r2.0', spec.roomId);
const end = toTrap.at(-1), readyIndex = end.route.findLastIndex(cell => spec.trigger.every(point =>
  Math.max(Math.abs(cell[0] - point[0]), Math.abs(cell[2] - point[2])) >= 2));
assert.ok(readyIndex > 0 && readyIndex < end.route.length - 1);
const ready = end.route[readyIndex], strike = end.route.slice(readyIndex);
toTrap[toTrap.length - 1] = { ...end, ...verifyDungeonCourse(world, end.route.slice(0, readyIndex + 1)) };
assert.deepEqual(toTrap.at(-1).route.at(-1), ready);
projectOpenDoors([]);
assert.equal(JSON.stringify(base.save()), original);
await writeFile(output, JSON.stringify({ seed, generator, source, entrance, hub, hatches,
  trap: { spec, toTrap, ready, strike }, sourceSavePreserved: true }, null, 2) + '\n', { flag: 'wx' });
