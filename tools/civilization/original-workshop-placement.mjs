import assert from 'node:assert/strict';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { housePositions, isHearthLiveMaterial } from '../../src/civilization/hearth-materializer.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';

function routeThroughClearance(from, to, contains) {
  const target = to.join(',');
  const queue = [{ at: from, previous: null }];
  const visited = new Set([from.join(',')]);
  for (const node of queue) {
    if (node.at.join(',') === target) {
      const path = [];
      for (let step = node; step; step = step.previous) path.push(step.at);
      return path.reverse();
    }
    const [x, feet, z] = node.at;
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const at = [x + dx, feet, z + dz];
      const key = at.join(',');
      if (visited.has(key) || !contains(at)) continue;
      visited.add(key);
      queue.push({ at, previous: node });
    }
  }
  assert.fail('Original workshop clearance does not connect ' + from + ' to ' + to);
}

export function prepareOriginalDesertWorkshop(blueprint, sourceVersion, createPlacementContract) {
  const { envelope, openings, navigation, modules, id, biome } = blueprint;
  assert.deepEqual([envelope.x, envelope.y, envelope.z], [0, 0, 0]);
  const { width, height, depth } = envelope;
  const entries = id.startsWith('r3a:') ? openings.filter(({ kind }) => kind === 'entrance') : openings;
  assert.equal(entries.length, 1);
  const [entry] = entries;
  assert.equal(entry.facing, 'south');
  assert.equal(entry.z, depth - 1);

  const staticPlacements = modules.flatMap(({ role, cells }) => cells.map(([x, y, z, asset, authored = {}]) =>
    ({ at: [x, y, z], asset: asset.replace(/^builtin:/, 'live:'), role, orientation: authored.orientation ?? 'north',
      variant: authored.variant })));
  const shapeByAsset = new Map();
  for (const { asset, orientation, variant } of staticPlacements) {
    if (isHearthLiveMaterial(asset)) continue;
    const key = JSON.stringify([asset, orientation, variant]);
    if (!shapeByAsset.has(key)) shapeByAsset.set(key, resolveManualFivePackAsset(asset, { orientation, variant }));
  }
  assert.ok([...shapeByAsset.values()].every(shape => shape.occupiedOffsets.length === 1 && shape.supportPolicy !== 'vertical-face'));

  const foundations = staticPlacements.filter(({ role, at }) => role === 'foundation' && at[1] === 0)
    .map(({ at: [x, , z] }) => [x, z]);
  const contract = createPlacementContract({ canonicalId: id, sourceVersion, dimensions: [width, height, depth],
    // The original fixed Pack 2 cells and roof surfaces only permit their authored orientation.
    orientations: [0], foundations, entrances: [{ at: [entry.x, entry.y, entry.z], facing: entry.facing, road: true }],
    surfaceKinds: [biome], setbacks: 1, maxFoundationDepth: 4, maxFoundationCells: foundations.length * 4, maxSurfaceRise: 4 });

  const nodes = new Map(navigation.nodes.map(node => [node.id, node]));
  const contains = ([x, y, z]) => blueprint.clearances.some(c =>
    x >= c.x && x < c.x + c.width && y >= c.y && y + 2 <= c.y + c.height && z >= c.z && z < c.z + c.depth);
  const routes = navigation.edges.map(({ from, to, kind }) => {
    const a = nodes.get(from), b = nodes.get(to);
    assert.equal(kind, 'level');
    assert.equal(a.y, b.y);
    return { from, to, lanes: Array.from({ length: Math.min(a.width, b.width) }, (_, index) => {
      const start = [a.x + index, a.y, a.z], end = [b.x + index, b.y, b.z];
      assert.ok(contains(start) && contains(end));
      return routeThroughClearance(start, end, contains);
    }) };
  });
  const walkable = [...new Map(routes.flatMap(({ lanes }) => lanes).flat().map(at => [at.join(','), at])).values()];
  const overlay = { original: { id, footprint: { width, height, depth }, walkable,
    portals: [{ at: [entry.x, entry.y, entry.z], from: 'outside', passable: true }], placements: [] },
    entranceFacing: entry.facing, staticPlacements, doors: [] };
  return { overlay, contract, routes, materials: [...shapeByAsset].map(([key, shape]) =>
    ({ asset: JSON.parse(key)[0], numericId: shape.numericId, sourcePack: shape.sourcePack })) };
}

export function verifyOriginalDesertWorkshop(world, blueprint, { overlay, routes }, plan) {
  const { at } = housePositions(overlay, plan);
  const rooms = blueprint.spaces.map(({ id, kind, accessNode }) => {
    assert.ok(routes.some(({ from, to }) => from === accessNode || to === accessNode));
    return { id, kind, accessNode };
  });
  const walked = routes.map(({ from, to, lanes }) => ({ from, to, lanes: lanes.map(lane => {
    const positions = lane.map(position => {
      const [x, feet, z] = at(position);
      return { x, feet, z };
    });
    const forward = traverseRetainedDescent(world, positions);
    const reverse = traverseRetainedDescent(world, positions.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ from, to, forward, reverse }));
    return { forward: forward.reached, reverse: reverse.reached };
  }) }));
  const fixtures = overlay.staticPlacements.filter(({ asset, role }) => role === 'fixture' && asset.startsWith('pack4:'))
    .map(({ at: position, asset, orientation, variant }) => {
      const location = at(position);
      const physical = resolveManualFivePackAsset(asset, { orientation, variant });
      assert.equal(world.manual14Layer.get(location)?.numericId, physical.numericId);
      return { at: location, id: physical.numericId };
    });
  return { rooms, fixtures, walked };
}
