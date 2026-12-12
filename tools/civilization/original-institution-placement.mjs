import assert from 'node:assert/strict';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';

const directions = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };

export function prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract) {
  const { entries, materials, placement, overlay } = originalInstitutionPlacement(blueprint, sourceVersion);
  return { entries, materials, contract: createPlacementContract(placement), overlay };
}

export function prepareOriginalCivicHall(blueprint, sourceVersion, createPlacementContract) {
  assert.equal(blueprint.schema, 'mythwrought.building-pool.roadmap-4.v1');
  assert.ok(['desert', 'temperate'].includes(blueprint.biome));
  assert.equal(blueprint.type, 'civic-hall');
  const entries = blueprint.openings.filter(row => row.kind === 'entrance');
  const [width, height, depth] = blueprint.bounds;
  assert.equal(entries.length, 1);
  assert.equal(entries[0].facing, 'south');
  assert.ok(entries[0].at[2] < depth / 2);

  const foundation = blueprint.cells.filter(({ at, role }) => at[1] === 0 && role === 'floor');
  assert.ok(foundation.length > 0 && foundation.every(({ asset }) => asset === 'base:stone'));
  const loadBearing = new Set(foundation.map(({ at: [x, , z] }) => x + ',' + z));
  assert.ok(blueprint.cells.filter(({ at }) => at[1] === 0).every(({ at: [x, , z] }) => loadBearing.has(x + ',' + z)));

  const materials = blueprint.dependencies.map(({ ref }) => {
    const physical = resolveManualFivePackAsset(ref);
    assert.ok([1, 2, 3, 4].includes(physical.sourcePack) && physical.occupiedOffsets.length === 1);
    return { ref, sourcePack: physical.sourcePack, numericId: physical.numericId };
  });
  const baseAssets = { 'base:stone': 'live:stone', 'base:wood': 'live:wood' };
  const contract = createPlacementContract({ canonicalId: blueprint.id, sourceVersion, dimensions: blueprint.bounds,
    orientations: [0, 1, 2, 3], foundations: foundation.map(({ at: [x, , z] }) => [x, z]),
    // The northward approach lies on the low-Z side of the original entrance.
    entrances: [{ at: entries[0].at, facing: 'north', road: true }], surfaceKinds: [blueprint.biome], setbacks: 1,
    maxFoundationDepth: 0, maxFoundationCells: 0, maxSurfaceRise: 0 });
  const overlay = {
    original: { id: blueprint.id, footprint: { width, height, depth }, walkable: blueprint.navigation.map(({ at }) => at),
      portals: [{ at: entries[0].at, from: 'outside', passable: true }], placements: [] },
    staticPlacements: blueprint.cells.map(({ at, asset, facing }) => {
      if (asset.startsWith('base:')) assert.ok(Object.hasOwn(baseAssets, asset));
      return { at, asset: baseAssets[asset] ?? asset, orientation: facing };
    }),
    doors: [],
  };
  return { entries, materials: materials.filter(row => row.sourcePack === 4), contract, overlay };
}

export function verifyOriginalInstitution(world, blueprint, { entries, materials, overlay }, plan, doorCrossing,
  { includeWaypoints = false } = {}) {
  const { at, playerAt } = housePositions(overlay, plan);
  const materialIds = new Map(materials.map(({ ref, numericId }) => [ref, numericId]));
  const fixtures = overlay.staticPlacements.filter(({ asset }) => materialIds.has(asset))
    .map(({ at: position, asset }) => ({ at: at(position), id: materialIds.get(asset) }));
  for (const fixture of fixtures) assert.equal(world.manual14Layer.get(fixture.at)?.numericId, fixture.id);

  const originalRoutes = new Set(blueprint.navigation.map(({ at }) => at.join(',')));
  const queue = [entries[0].at];
  const pathByPosition = new Map([[queue[0].join(','), null]]);
  for (let index = 0; index < queue.length; index++) {
    const [x, y, z] = queue[index];
    for (const [dx, dz] of Object.values(directions)) {
      const next = [x + dx, y, z + dz], key = next.join(',');
      if (!originalRoutes.has(key) || pathByPosition.has(key)) continue;
      pathByPosition.set(key, queue[index]);
      queue.push(next);
    }
  }

  const doors = new Map(overlay.doors.map(door => [door.portalAt.join(','), door]));
  const rooms = blueprint.spaces.map(({ kind, access }) => {
    assert.ok(pathByPosition.has(access.join(',')), kind + ' lacks its original navigation route');
    const route = [];
    for (let current = access; current; current = pathByPosition.get(current.join(','))) {
      const door = doors.get(current.join(','));
      const box = door && doorCrossing(door);
      const point = box ? [(box[0] + box[3]) / 2, box[1], (box[2] + box[5]) / 2] :
        [current[0] + .5, current[1], current[2] + .5];
      const [x, feet, z] = playerAt(point);
      route.push({ x: x - .5, feet, z: z - .5 });
    }
    const forward = traverseRetainedDescent(world, route.toReversed());
    const reverse = traverseRetainedDescent(world, route);
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ kind, forward, reverse }));
    const waypoints = includeWaypoints ? route.toReversed().map(({ x, feet, z }) => [x + .5, feet, z + .5]) : null;
    return { kind, entranceToRoom: route.length, forward: forward.reached, reverse: reverse.reached,
      ...(waypoints ? { waypoints } : {}) };
  });
  return { rooms, fixtures };
}
