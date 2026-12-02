import { getMasterBuilderSession3Houses } from '../master-builder/session3-regional-houses.mjs';
import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { validateBlueprint } from '../roadmap-1a/legacy-schema.mjs';

const id = 'r1:house:snow:small:018';
const position = cell => cell.join(',');
const previousMount = [23, 1, 11];
const repairedMount = [24, 1, 13];
const roofAsset = 'pack3:025';

export function buildFrostwillowNativeRepair() {
  const original = getMasterBuilderSession3Houses().find(blueprint => blueprint.id === id);
  const byCell = new Map(original.placements.map(cell => [position(cell.at), cell]));
  const mount = byCell.get(position(previousMount));
  const backing = byCell.get('24,1,14');
  if (mount?.asset !== 'pack4:064' || backing?.asset !== 'live:wood' ||
      backing.occupancy.kind !== 'full-cell' || !original.walkable.some(cell => position(cell) === position(repairedMount))) {
    throw new Error('Unexpected Frostwillow hearth source');
  }
  const blueprint = {
    ...original,
    placements: original.placements.map(cell => {
      if (cell.role === 'roof' && cell.asset === roofAsset) {
        return { ...cell, asset: 'live:wood', occupancy: { kind: 'full-cell', bounds: [0, 0, 0, 1, 1, 1] } };
      }
      if (cell === mount) return { ...cell, at: [...repairedMount] };
      if (cell.asset === 'pack5:084') return { ...cell, variant: 'scholar-oak-stack' };
      return cell;
    }),
    walkable: original.walkable.map(cell => position(cell) === position(repairedMount) ? [...previousMount] : cell),
    dependencies: original.dependencies.filter(dependency => dependency.asset !== roofAsset),
  };
  validateBlueprint(blueprint);
  return blueprint;
}

export function buildFrostwillowNativeDoorOverlay() {
  return buildHearthsDoorSuccessor(buildFrostwillowNativeRepair());
}
