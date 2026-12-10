import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';

const directions = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const facings = Object.keys(directions);

export function originalInstitutionPlacement(blueprint, sourceVersion) {
  if (blueprint.schema !== 'mythwrought.building-pool.roadmap-4b.v1') throw Error('Invalid original institution schema');
  const entries = blueprint.openings.filter(row => row.kind === 'entrance');
  if (entries.length !== 1 || entries[0].facing !== 'north') throw Error('Invalid original institution entrance');
  const materials = blueprint.dependencies.map(({ ref }) => {
    const physical = resolveManualFivePackAsset(ref);
    if (physical.sourcePack !== 4) throw Error('Invalid original institution fixture source');
    return { ref, numericId: physical.numericId, support: physical.supportPolicy };
  });
  const { id, bounds, biome } = blueprint;
  const entrances = entries.map(({ at, facing }) => ({ at, facing, road: true }));
  const foundations = blueprint.cells.filter(cell => cell.role === 'foundation').map(({ at: [x, , z] }) => [x, z]);
  const placement = { canonicalId: id, sourceVersion, dimensions: bounds,
    orientations: [0, 1, 2, 3], foundations, entrances, surfaceKinds: [biome], setbacks: 1,
    maxFoundationDepth: 4, maxFoundationCells: foundations.length * 4, maxSurfaceRise: 4 };
  const [width, height, depth] = bounds;
  const overlay = {
    original: { id, footprint: { width, height, depth }, walkable: blueprint.navigation.map(({ at }) => at),
      portals: entries.map(({ at }) => ({ at, from: 'outside', passable: true })) },
    staticPlacements: blueprint.cells.map(cell => ({ ...cell, orientation: cell.facing })),
    doors: blueprint.openings.filter(row => row.plannedClosure).map(({ at, kind, facing, plannedClosure }) => {
      if (plannedClosure !== 'pack2:020' || !facings.includes(facing)) throw Error('Invalid original institution portal closure');
      const [x, y, z] = at, yaw = facings.indexOf(facing);
      return { portalAt: at, from: kind === 'entrance' ? 'outside' : 'inside',
        cells: [at, [x, y + 1, z]], axis: directions[facing], yaw, openOffset: yaw < 2 ? .1 : -.1, asset: plannedClosure };
    }),
  };
  return { entries, materials, placement, overlay };
}
