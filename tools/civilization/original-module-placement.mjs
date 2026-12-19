import assert from 'node:assert/strict';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { collides } from '../../src/voxel.mjs';

/** Construct the original default-facing footprint from a Builder module plan. */
export function originalModulePlacement(blueprint, sourceVersion, surfaceKind) {
  const { width, height, depth } = blueprint.envelope;
  const foundations = blueprint.modules.find(module => module.role === 'foundation').cells.map(([x, , z]) => [x, z]);
  const entrances = blueprint.openings.map(({ x, y, z, facing }) => ({ at: [x, y, z], facing, road: true }));
  return { canonicalId: blueprint.id, sourceVersion, dimensions: [width, height, depth], foundations, entrances,
    orientations: [0], surfaceKinds: [surfaceKind], setbacks: 1, maxFoundationDepth: 4, maxSurfaceRise: 4,
    maxFoundationCells: foundations.length * 4 };
}

export function verifyOriginalModuleNavigation(world, blueprint, plan) {
  const { width, depth } = blueprint.envelope;
  const at = tradePlacementTransform({ extents: { x: width, z: depth } }, plan);
  const { nodes, edges, entry } = blueprint.navigation;
  const byId = new Map(nodes.map(node => [node.id, node]));
  assert.ok(byId.has(entry) && edges.length > 0);
  const linked = new Map(nodes.map(node => [node.id, []]));
  const courses = edges.map(({ from, to, kind }) => {
    assert.equal(kind, 'level', 'Original module link needs a separate stair contract');
    const a = byId.get(from), b = byId.get(to);
    assert.ok(a && b && a.y === b.y && (a.x === b.x || a.z === b.z), 'Original module link needs an authored turn or height transition');
    const length = Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
    assert.ok(length > 0);
    const route = Array.from({ length: length + 1 }, (_, index) => {
      const [x, y, z] = at([a.x + Math.sign(b.x - a.x) * index, a.y, a.z + Math.sign(b.z - a.z) * index]);
      const feet = [y, y - .5].find(height => !collides(world, x + .5, height, z + .5) &&
        collides(world, x + .5, height - .002, z + .5));
      assert.ok(feet !== undefined, `Original module circulation lacks grounding at ${x},${y},${z}`);
      return { x, feet, z };
    });
    const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ from, to, forward, reverse }));
    linked.get(from).push(to);
    linked.get(to).push(from);
    return { from, to, positions: route.length, movementTicks: [forward.frames, reverse.frames] };
  });
  const reachable = new Set([entry]);
  for (const node of reachable) for (const next of linked.get(node)) reachable.add(next);
  assert.ok(blueprint.spaces.every(({ accessNode }) => reachable.has(accessNode)), 'Original module room did not connect');
  return { rooms: blueprint.spaces.map(({ id, accessNode }) => ({ id, accessNode })), courses };
}
