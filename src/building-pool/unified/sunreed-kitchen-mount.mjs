import { buildSunreedWindbreakHouse } from './sunreed-windbreak-house.mjs';
import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { validateBlueprint } from '../roadmap-1a/legacy-schema.mjs';

const key = point => point.join(',');
const OLD_MOUNT = [28, 1, 4];
const MOUNT = [25, 1, 8];

export function buildSunreedKitchenMount() {
  const original = buildSunreedWindbreakHouse();
  const oldKey = key(OLD_MOUNT);
  const newKey = key(MOUNT);
  const fixture = original.placements.find(cell => key(cell.at) === oldKey);
  if (fixture?.asset !== 'pack4:064' || fixture.room !== 'kitchen' ||
      original.placements.some(cell => key(cell.at) === newKey) ||
      !original.walkable.some(cell => key(cell) === newKey)) {
    throw new Error('Unexpected Sunreed kitchen mount geometry');
  }

  const blueprint = {
    ...original,
    placements: original.placements.map(cell => cell === fixture ? { ...cell, at: [...MOUNT] } : cell),
    walkable: original.walkable.map(cell => key(cell) === newKey ? [...OLD_MOUNT] : cell),
  };
  validateBlueprint(blueprint);
  return blueprint;
}

export function buildSunreedKitchenDoorOverlay() {
  return buildHearthsDoorSuccessor(buildSunreedKitchenMount());
}
