import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';
import { SettlementLayoutRefusal } from './settlement-fit.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';

function contains({ x, y, z, width, height, depth }, [cx, cy, cz]) {
  return cx >= x && cx < x + width && cy >= y && cy < y + height && cz >= z && cz < z + depth;
}

function backingSurface(asset) {
  if (asset === 'builtin:stone' || asset === 'builtin:wood') return 1;
  try {
    const boxes = resolveManualFivePackAsset(asset).collisionBoxes;
    if (boxes.length !== 1) return null;
    const [[x, y, z, maxX, maxY, maxZ]] = boxes;
    return x === 0 && y === 0 && z === 0 && maxX === 1 && maxZ === 1 && [0.5, 1].includes(maxY) ? maxY : null;
  } catch { return null; }
}

/** Bind the original reserved outer and inner openings to the existing native gate panels. */
export function deriveOriginalWallGateContract(blueprint) {
  const { envelope, openings, modules, clearances, navigation, fortification, features, spaces } = blueprint ?? {};
  if (blueprint?.type !== 'city-wall' || blueprint.gateAssemblies !== undefined || !Array.isArray(openings) ||
      !envelope || openings.length !== 2 || !Array.isArray(modules) || !Array.isArray(clearances) ||
      !Array.isArray(navigation?.nodes) || fortification?.gateActuatorResolved !== false) return null;
  const outer = openings.find(opening => opening.id === 'outer-gate');
  const inner = openings.find(opening => opening.id === 'inner-gate');
  if (outer?.facing !== 'north' || inner?.facing !== 'south' || outer.z !== 0 || inner.z !== 5 ||
      outer.x !== inner.x || !Number.isSafeInteger(outer.x) || outer.x < 0 || outer.x + 3 > envelope.width ||
      envelope.depth < 6 || envelope.height < 5 || openings.some(gate => gate.y !== 2 || gate.width !== 3 || gate.height !== 3)) return null;
  const actuator = features?.find(feature => feature.name === 'future gate actuator' && feature.assetRef === null);
  const passage = spaces?.find(space => space.kind === 'gateway' && space.accessNode === outer.id);
  if (actuator?.position?.join(',') !== [outer.x, outer.y, outer.z].join(',') || !passage?.bounds) return null;
  if (!openings.every(gate => navigation.nodes.some(node => node.id === gate.id && node.x === gate.x &&
      node.y === gate.y && node.z === gate.z))) return null;

  const passageCells = new Map();
  for (const { cells } of modules) {
    for (const [x, y, z, asset] of cells) {
      if (x >= outer.x && x < outer.x + 3 && y >= 1 && y < 5 && z >= 0 && z <= 5)
        passageCells.set([x, y, z].join(','), asset);
    }
  }
  const supports = [];
  let surface;
  for (let x = outer.x; x < outer.x + 3; x++) {
    for (let z = 0; z <= 5; z++) {
      const floor = [x, 1, z], asset = passageCells.get(floor.join(',')), actual = backingSurface(asset);
      if (actual === null || surface !== undefined && actual !== surface) return null;
      surface = actual;
      supports.push({ at: floor, asset });
      for (let y = 2; y < 5; y++) {
        const at = [x, y, z];
        if (passageCells.has(at.join(',')) || !contains(passage.bounds, at) ||
            !clearances.some(volume => contains(volume, at))) return null;
      }
    }
  }

  const assemblies = [outer, inner].map((opening, index) => ({ openingId: opening.id, facing: opening.facing,
    asset: 'pack2:020', orientation: index * 2, defaultState: { open: true },
    cells: Array.from({ length: opening.width }, (_, lane) => Array.from({ length: opening.height },
      (_, layer) => [opening.x + lane, opening.y + layer, opening.z])).flat(),
  }));
  return { assemblies, supports, surfaceFeet: 1 + surface };
}

export function readOriginalWallDoors(blueprint) {
  const { openings, envelope } = blueprint;
  const assemblies = blueprint.gateAssemblies ?? deriveOriginalWallGateContract(blueprint)?.assemblies;
  if (!Array.isArray(assemblies) || assemblies.length !== openings.length)
    throw new SettlementLayoutRefusal('Original wall requires a complete gate assembly for each opening');
  const usedPanels = new Set();
  return openings.map(opening => {
    const gate = assemblies.find(({ openingId }) => openingId === opening.id);
    if (!gate || gate.facing !== opening.facing || gate.asset !== 'pack2:020' ||
        ![0, 1, 2, 3].includes(gate.orientation) || gate.defaultState?.open !== true ||
        Object.keys(gate.defaultState).length !== 1 || !Array.isArray(gate.cells) ||
        gate.cells.length === 0 || gate.cells.length !== opening.width * opening.height)
      throw Error('Original wall gate assembly differs from its opening');
    for (const cell of gate.cells) {
      if (!Array.isArray(cell) || cell.length !== 3 || !cell.every(Number.isSafeInteger) ||
          !contains(envelope, cell) || usedPanels.has(cell.join(',')))
        throw Error('Original wall gate has a missing or duplicate panel');
      usedPanels.add(cell.join(','));
    }
    return { asset: gate.asset, yaw: gate.orientation, cells: gate.cells };
  });
}

/** Resolve the same original gate groups from a verified, already placed wall. */
export function originalPlacedWallGateGroups(blueprint, plot) {
  const { canonicalId, origin, turns } = plot;
  const { x, y, z, width, depth } = blueprint?.envelope ?? {};
  if (blueprint?.type !== 'city-wall' || blueprint.id !== canonicalId || x !== 0 || y !== 0 || z !== 0 ||
      ![width, depth].every(value => Number.isSafeInteger(value) && value > 0) ||
      ![0, 1, 2, 3].includes(turns) || !Array.isArray(origin) || origin.length !== 3 || !origin.every(Number.isSafeInteger))
    return null;
  const at = tradePlacementTransform({ extents: { x: width, z: depth } }, plot);
  return readOriginalWallDoors(blueprint).map(({ yaw, cells }) => ({
    rotation: (yaw + turns) % 4, cells: cells.map(cell => at(cell)),
  }));
}
