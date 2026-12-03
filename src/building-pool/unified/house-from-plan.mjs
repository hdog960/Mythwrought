import { compileM2ArchitecturalSpec } from '../roadmap-1a/m2-originals.mjs';
import { validateBlueprint } from '../roadmap-1a/legacy-schema.mjs';

export const houseRoom = (id, x0, z0, x1, z1) => ({ id, min: [x0, 1, z0], max: [x1 + 1, 4, z1 + 1] });
export const houseDoor = (x, z, from, to) => ({ at: [x, 1, z], from, to });
export const houseFixture = (x, z, room, asset, variant) => ({ x, z, room, asset, variant });

export function buildStandaloneHouse(plan) {
  const blueprint = compileM2ArchitecturalSpec(structuredClone(plan));
  const key = at => at.join(',');
  const cells = new Map(blueprint.placements.map(cell => [key(cell.at), cell]));
  const reserved = new Set(blueprint.footprintReservations.flatMap(row => row.extraCells.map(key)));
  const supportColumns = new Set(plan.interiorPiers.map(key));
  for (const [x, z] of plan.interiorPiers) {
    if (cells.get(key([x, 0, z]))?.role !== 'foundation' || !cells.has(key([x, 4, z]))) {
      throw new Error(`${plan.title}: pier lacks foundation or deck at ${x},${z}`);
    }
    for (let y = 1; y <= 3; y++) {
      const at = [x, y, z];
      if (cells.has(key(at)) || reserved.has(key(at))) throw new Error(`${plan.title}: pier obstructed at ${at}`);
      cells.set(key(at), {
        at, role: 'support', asset: plan.skin, orientation: 'north', groundedPost: true,
        occupancy: { kind: 'full-cell', bounds: [0, 0, 0, 1, 1, 1] },
      });
    }
  }
  blueprint.placements = [...cells.values()];
  blueprint.walkable = blueprint.walkable.filter(([x, , z]) => !supportColumns.has(key([x, z])));
  validateBlueprint(blueprint);
  return blueprint;
}
