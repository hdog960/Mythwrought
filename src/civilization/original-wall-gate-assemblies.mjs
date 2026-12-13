import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';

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
