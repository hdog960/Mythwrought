import { buildSunreedKitchenMount } from './sunreed-kitchen-mount.mjs';
import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { validateBlueprint } from '../roadmap-1a/legacy-schema.mjs';

const fullCell = () => ({ kind: 'full-cell', bounds: [0, 0, 0, 1, 1, 1] });

export function buildSunreedNativeRoof() {
  const original = buildSunreedKitchenMount();
  const placements = original.placements.map(cell => {
    if (cell.role === 'roof' && cell.asset === 'pack3:024') {
      return { ...cell, asset: 'live:wood', occupancy: fullCell() };
    }
    if (cell.role === 'partition' && cell.at.join(',') === '25,1,9') {
      const { variant, ...partition } = cell;
      return { ...partition, asset: 'live:stone', occupancy: fullCell() };
    }
    return cell;
  });
  const blueprint = {
    ...original,
    placements,
    dependencies: original.dependencies.filter(dependency => dependency.asset !== 'pack3:024'),
  };
  validateBlueprint(blueprint);
  return blueprint;
}

export function buildSunreedNativeRoofDoorOverlay() {
  return buildHearthsDoorSuccessor(buildSunreedNativeRoof());
}
