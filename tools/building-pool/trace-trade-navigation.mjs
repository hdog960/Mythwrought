import assert from 'node:assert/strict';

const key = (...at) => at.join(',');
const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function traceTradeNavigation(blueprint, clear) {
  const occupied = new Set(blueprint.voxels.map(({ x, y, z }) => key(x, y, z)));
  const outerDoors = blueprint.openings.filter(opening => opening.type === 'entrance');
  const openDoors = new Set(outerDoors.map(({ x, y, z }) => key(x, y, z)));
  function canTraverse(from, to) {
    for (let sample = 0; sample <= 20; sample++) {
      const at = from.map((value, axis) => value + (to[axis] - value) * sample / 20);
      if (!clear(at)) return false;
    }
    return true;
  }

  function walkEdge(from, to, standing) {
    const start = standing.get(from);
    const end = standing.get(to);
    const fromDoor = openDoors.has(from);
    const toDoor = openDoors.has(to);
    if (fromDoor === toDoor) return canTraverse(start, end);
    const door = fromDoor ? start : end;
    const neighbor = fromDoor ? end : start;
    const aligned = [door[0], neighbor[1], neighbor[2]];
    return canTraverse(door, aligned) && canTraverse(aligned, neighbor);
  }

  const standing = new Map();
  for (const { x, y, z, kind } of blueprint.voxels) {
    if (kind !== 'floor') continue;
    const at = [x + (openDoors.has(key(x, y + 1, z)) ? 0.6 : 0.5), y + 1, z + 0.5];
    if (!occupied.has(key(x, y + 1, z)) && !occupied.has(key(x, y + 2, z)) && clear(at)) standing.set(key(x, y + 1, z), at);
  }
  const stairConnections = new Map();
  let verifiedStairs = 0;
  for (const { x, y, z, kind } of blueprint.voxels) {
    if (kind !== 'stair') continue;
    const path = [
      [x + 0.5, y, z - 0.5], [x + 0.5, y, z - 0.31], [x + 0.5, y + 0.5, z - 0.31],
      [x + 0.5, y + 0.5, z + 0.19], [x + 0.5, y + 1, z + 0.19],
      [x + 0.5, y + 1, z + 0.82], [x + 0.5, y + 1, z + 1.5],
    ];
    assert.ok(path.slice(1).every((at, index) => canTraverse(path[index], at)), 'Stage stair player clearance');
    const below = key(x, y, z - 1);
    const above = key(x, y + 1, z + 1);
    assert.ok(standing.has(below) && standing.has(above));
    stairConnections.set(below, above);
    stairConnections.set(above, below);
    verifiedStairs++;
  }
  const entry = outerDoors[0];
  const start = key(entry.x, entry.y, entry.z);
  assert.ok(standing.has(start));
  const reached = new Set([start]);
  const route = [start];
  const edges = new Set();
  let clearEdges = 0;
  for (const from of route) {
    const [x, y, z] = from.split(',').map(Number);
    const destinations = sides.map(([dx, dz]) => key(x + dx, y, z + dz));
    if (stairConnections.has(from)) destinations.push(stairConnections.get(from));
    for (const to of destinations) {
      if (!standing.has(to) || reached.has(to)) continue;
      const edge = [from, to].sort().join('|');
      if (edges.has(edge)) continue;
      edges.add(edge);
      if (stairConnections.get(from) !== to && !walkEdge(from, to, standing)) continue;
      clearEdges++;
      reached.add(to);
      route.push(to);
    }
  }
  for (const target of blueprint.routeTargets) {
    assert.ok(reached.has(key(target.x, target.y, target.z)), `${blueprint.id} cannot reach ${target.name}`);
  }
  for (const opening of blueprint.openings.filter(row => row.type !== 'window')) {
    assert.ok(reached.has(key(opening.x, opening.y, opening.z)), `Disconnected opening at ${key(opening.x, opening.y, opening.z)}`);
  }
  assert.equal(reached.size, standing.size, 'Disconnected authored standing position');
  return { verifiedStairs, reachedPositions: reached.size, routeEdgesTested: edges.size, clearRouteEdges: clearEdges };
}
