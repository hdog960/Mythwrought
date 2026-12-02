import { validateBlueprint } from '../roadmap-2b/schema.mjs';
import { buildFrostbloomSanctuary, buildSunshaleFiveLamps } from './temple-sanctuary-originals.mjs';

function withNativeTimber(blueprint) {
  const timber = blueprint.voxels.filter(cell => cell.material === 'pack2:013')
    .map(({ x, y, z }) => ({ at: [x, y, z], asset: 'live:wood' }));
  const repaired = {
    ...blueprint,
    nativeMaterialOverrides: [...blueprint.nativeMaterialOverrides, ...timber],
  };
  validateBlueprint(repaired);
  return repaired;
}

export function buildSunshaleNativeTimber() {
  return withNativeTimber(buildSunshaleFiveLamps());
}

export function buildFrostbloomNativeTimber() {
  return withNativeTimber(buildFrostbloomSanctuary());
}
