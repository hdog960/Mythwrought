import { physicalCellY } from '../../world-height.mjs';

const QUARTER_TURNS = [0, 1, 2, 3];
const FACINGS = ['north', 'east', 'south', 'west'];
const integer = Number.isSafeInteger;
const nonnegative = value => integer(value) && value >= 0;

function oriented(x, z, width, depth, turns) {
  switch (turns) {
    case 1: return [depth - 1 - z, x];
    case 2: return [width - 1 - x, depth - 1 - z];
    case 3: return [z, width - 1 - x];
    default: return [x, z];
  }
}

/** Verify once when the catalog admits a version. Coordinates use voxel cells. */
export function createPlacementContract(source) {
  const {
    canonicalId, sourceVersion, dimensions, foundations, entrances, orientations,
    setbacks, maxFoundationDepth, maxFoundationCells, maxSurfaceRise, surfaceKinds,
  } = source;
  const [width, height, depth] = dimensions ?? [];
  const validLocalXZ = (x, z) => nonnegative(x) && x < width && nonnegative(z) && z < depth;
  if (!canonicalId || !sourceVersion || dimensions?.length !== 3 ||
      ![width, height, depth].every(value => integer(value) && value > 0) ||
      !Array.isArray(foundations) || !foundations.length ||
      !Array.isArray(entrances) || !entrances.length ||
      !Array.isArray(orientations) || !orientations.length ||
      orientations.some(value => !QUARTER_TURNS.includes(value)) ||
      !Array.isArray(surfaceKinds) || !surfaceKinds.length ||
      surfaceKinds.some(value => typeof value !== 'string' || !value) ||
      ![setbacks, maxFoundationDepth, maxFoundationCells, maxSurfaceRise].every(nonnegative)) {
    throw new TypeError('Invalid building placement contract');
  }

  const columns = new Set();
  const supports = foundations.map(([x, z]) => {
    const key = `${x},${z}`;
    if (!validLocalXZ(x, z) || columns.has(key)) throw new TypeError('Invalid foundation contact');
    columns.add(key);
    return Object.freeze([x, z]);
  });
  const portals = entrances.map(({ at, facing, road }) => {
    const [x, y, z] = at ?? [];
    if (!validLocalXZ(x, z) || !nonnegative(y) || y >= height || !FACINGS.includes(facing) ||
        typeof road !== 'boolean') {
      throw new TypeError('Invalid entrance or road anchor');
    }
    return Object.freeze({ at: Object.freeze([x, y, z]), facing, road });
  });

  return Object.freeze({
    canonicalId, sourceVersion,
    dimensions: Object.freeze([width, height, depth]),
    foundations: Object.freeze(supports),
    entrances: Object.freeze(portals),
    orientations: Object.freeze([...new Set(orientations)].sort()),
    surfaceKinds: Object.freeze([...new Set(surfaceKinds)]),
    setbacks, maxFoundationDepth, maxFoundationCells, maxSurfaceRise,
  });
}

/**
 * Read-only surface placement. The world owner supplies authoritative natural
 * surface, clearance, entrance and road queries. The caller commits the returned
 * plan against the same world revision using its own transactional write path.
 */
export function planBuildingPlacement(contract, { origin, turns }, world) {
  const [x, baseY, z] = origin ?? [];
  if (![x, baseY, z].every(integer) || !contract.orientations.includes(turns)) {
    throw new TypeError('Invalid placement origin or orientation');
  }
  const [width, height, depth] = contract.dimensions;
  const sideways = turns % 2 === 1;
  const [orientedWidth, orientedDepth] = sideways ? [depth, width] : [width, depth];
  const margin = contract.setbacks;
  const bounds = {
    min: [x - margin, baseY, z - margin],
    max: [x + orientedWidth + margin, baseY + height, z + orientedDepth + margin],
  };
  const reject = reason => ({ ok: false, reason });
  if (![...bounds.min, ...bounds.max].every(integer) ||
      !physicalCellY(baseY) || !physicalCellY(bounds.max[1] - 1)) return reject('physical-bounds');
  if (world.isClear(bounds) !== true) return reject('clearance');

  let minHeight = Infinity;
  let maxHeight = -Infinity;
  let foundationCells = 0;
  const foundation = [];
  for (const [localX, localZ] of contract.foundations) {
    const [dx, dz] = oriented(localX, localZ, width, depth, turns);
    const cx = x + dx;
    const cz = z + dz;
    const surface = world.surfaceAt(cx, cz);
    if (!surface || !contract.surfaceKinds.includes(surface.kind) ||
        !physicalCellY(surface.topY) || surface.bearing !== true) return reject('surface');

    const gap = baseY - surface.topY - 1;
    if (gap < 0 || gap > contract.maxFoundationDepth) return reject('foundation-depth');
    minHeight = Math.min(minHeight, surface.topY);
    maxHeight = Math.max(maxHeight, surface.topY);
    if (maxHeight - minHeight > contract.maxSurfaceRise) return reject('surface-rise');
    foundationCells += gap;
    if (foundationCells > contract.maxFoundationCells) return reject('foundation-budget');
    if (gap > 0) {
      const bottom = surface.topY + 1;
      if (world.isClear({ min: [cx, bottom, cz], max: [cx + 1, baseY, cz + 1] }) !== true) {
        return reject('foundation-clearance');
      }
      foundation.push({ x: cx, z: cz, fromY: bottom, toYExclusive: baseY });
    }
  }

  const entrances = [];
  for (const entrance of contract.entrances) {
    const [localX, localY, localZ] = entrance.at;
    const [dx, dz] = oriented(localX, localZ, width, depth, turns);
    const facing = FACINGS[(FACINGS.indexOf(entrance.facing) + turns) % 4];
    const anchor = { at: [x + dx, baseY + localY, z + dz], facing, road: entrance.road };
    if (world.canUseEntrance(anchor) !== true) return reject('entrance');
    if (anchor.road && world.canConnectRoad(anchor) !== true) return reject('road');
    entrances.push(anchor);
  }

  return {
    ok: true, canonicalId: contract.canonicalId, sourceVersion: contract.sourceVersion,
    origin: [x, baseY, z], turns, bounds, foundation, foundationCells, entrances,
  };
}
