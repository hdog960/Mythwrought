import { createPlacementContract, planBuildingPlacement } from './placement.mjs';

function occupiedSpans(blueprint) {
  const columns = new Map();
  function add([x, y, z]) {
    const key = x + ',' + z;
    if (!columns.has(key)) columns.set(key, { x, z, heights: new Set() });
    columns.get(key).heights.add(y);
  }
  for (const { cells } of blueprint.modules) for (const cell of cells) add(cell);
  for (const { cells } of blueprint.gateAssemblies) for (const cell of cells) add(cell);

  const spans = [];
  for (const { x, z, heights } of columns.values()) {
    const sorted = [...heights].sort((a, b) => a - b);
    let lowest = sorted[0];
    let highest = lowest;
    for (const y of sorted.slice(1)) {
      if (y > highest + 1) {
        spans.push({ x, y: lowest, z, width: 1, depth: 1, height: highest - lowest + 1 });
        lowest = y;
      }
      highest = y;
    }
    spans.push({ x, y: lowest, z, width: 1, depth: 1, height: highest - lowest + 1 });
  }
  return spans;
}

/** Derive a wall's physical reservation from its authored placement and navigation cells. */
export function createWallPlacementContract(blueprint, criteria) {
  const { width, height, depth } = blueprint.envelope;
  const entranceGates = [];
  const entrances = blueprint.openings.flatMap(gate => {
    const acrossX = gate.facing === 'north' || gate.facing === 'south';
    return Array.from({ length: gate.width }, (_, lane) => {
      entranceGates.push(gate.id);
      return { at: [gate.x + (acrossX ? lane : 0), gate.y, gate.z + (acrossX ? 0 : lane)], facing: gate.facing, road: true };
    });
  });
  const foundation = blueprint.modules.filter(group => group.role === 'foundation').flatMap(group => group.cells);
  if (foundation.some(([, y]) => y !== 0)) throw new TypeError('Wall foundation contacts must be at the local base');
  const placement = createPlacementContract({
    ...criteria, canonicalId: blueprint.id, dimensions: [width, height, depth], setbacks: 0,
    foundations: foundation.map(([x, , z]) => [x, z]), entrances,
  });
  const occupied = occupiedSpans(blueprint);
  const clearance = [...occupied, ...blueprint.clearances];
  if (clearance.some(box =>
    ![box.x, box.y, box.z].every(value => Number.isSafeInteger(value) && value >= 0) ||
    ![box.width, box.height, box.depth].every(value => Number.isSafeInteger(value) && value > 0) ||
    box.x + box.width > width || box.y + box.height > height || box.z + box.depth > depth)) {
    throw new TypeError('Wall clearance exceeds its local envelope');
  }
  return Object.freeze({
    placement, entranceGates: Object.freeze(entranceGates),
    occupiedSpanCount: occupied.length,
    clearance: Object.freeze(clearance.map(box => Object.freeze({ ...box }))),
  });
}

/** Evaluate filled contacts, exact structure and route volumes without altering terrain. */
export function planWallPlacement(contract, { origin, turns }, world) {
  const [ox, oy, oz] = origin;
  const [width, , depth] = contract.placement.dimensions;
  const reservations = contract.clearance.map(({ x, y, z, width: spanX, height, depth: spanZ }) => {
    const extents = turns % 2 ? [spanZ, height, spanX] : [spanX, height, spanZ];
    let baseX = x;
    let baseZ = z;
    switch (turns) {
      case 1: baseX = depth - z - spanZ; baseZ = x; break;
      case 2: baseX = width - x - spanX; baseZ = depth - z - spanZ; break;
      case 3: baseX = z; baseZ = width - x - spanX; break;
    }
    const min = [ox + baseX, oy + y, oz + baseZ];
    return { min, max: min.map((value, axis) => value + extents[axis]) };
  });
  const plan = planBuildingPlacement(contract.placement, { origin, turns }, {
    surfaceAt: (x, z) => world.surfaceAt(x, z),
    canUseEntrance: anchor => world.canUseEntrance(anchor),
    canConnectRoad: anchor => world.canConnectRoad(anchor),
    // The dense planner's envelope starts at base height. Its separate fill
    // queries end there and still go to the original world adapter.
    isClear: bounds => bounds.min[1] === oy
      ? reservations.every(volume => world.isClear(volume) === true)
      : world.isClear(bounds),
  });
  if (!plan.ok) return plan;
  const { bounds: envelope, entrances, ...foundation } = plan;
  return {
    ...foundation, envelope, reservations,
    entrances: entrances.map((anchor, index) => ({ ...anchor, openingId: contract.entranceGates[index] })),
  };
}
