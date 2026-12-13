import assert from 'node:assert/strict';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { collides } from '../../src/voxel.mjs';

export function expandDungeonCourse(world, from, points) {
  let [x, feet, z] = from;
  const route = [from];
  for (const [axis, coordinate] of points) {
    const end = Math.floor(coordinate);
    let along = axis === 'x' ? x : z;
    const step = Math.sign(end - along);
    while (along !== end) {
      along += step;
      if (axis === 'x') x = along;
      else z = along;
      const next = [feet, feet - 1, feet + 1].find(level =>
        !collides(world, x + .5, level, z + .5) && collides(world, x + .5, level - .002, z + .5));
      assert.ok(Number.isInteger(next), JSON.stringify({ x, feet, z, axis, end }));
      feet = next;
      route.push([x, feet, z]);
    }
  }
  return route;
}

export function verifyDungeonCourse(world, route) {
  const points = route.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = traverseRetainedDescent(world, points);
  const reverse = traverseRetainedDescent(world, points.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ route, forward, reverse }));
  return { route, forward, reverse };
}
