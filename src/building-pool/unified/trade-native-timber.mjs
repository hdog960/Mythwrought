import { validateBlueprint } from '../roadmap-2b/schema.mjs';
import { buildCragwickNativeRepair, buildFenwillowNativeRepair, buildRedwashNativeRepair } from './trade-native-material-repairs.mjs';

function withNativeTimber(blueprint) {
  const overrides = [...blueprint.nativeMaterialOverrides];
  const occupied = new Set(overrides.map(({ at }) => at.join(',')));
  for (const { x, y, z, material } of blueprint.voxels) {
    const at = [x, y, z];
    if (material === 'pack2:013' && !occupied.has(at.join(','))) overrides.push({ at, asset: 'live:wood' });
  }
  const repaired = { ...blueprint, nativeMaterialOverrides: overrides };
  validateBlueprint(repaired);
  return repaired;
}

export function buildFenwillowNativeTimber() {
  return withNativeTimber(buildFenwillowNativeRepair());
}

export function buildRedwashNativeTimber() {
  return withNativeTimber(buildRedwashNativeRepair());
}

export function buildCragwickNativeTimber() {
  return withNativeTimber(buildCragwickNativeRepair());
}
