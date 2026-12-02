import { validateBlueprint } from '../roadmap-2b/schema.mjs';
import { buildCragwickPlayhouse, buildFenwillowBookshop, buildRedwashProvisionHouse } from './trade-culture-originals.mjs';

const timber = 'pack2:013';

function repair(original) {
  const supportCells = original.voxels.filter(cell => cell.material.startsWith('pack5:'))
    .map(({ x, y, z }) => [x, y - 1, z]);
  const groundContacts = new Set(supportCells.map(at => at.join(',')));
  const nativeSupports = [];
  const voxels = original.voxels.map(cell => {
    const { x, y, z, material, kind } = cell;
    if (groundContacts.has([x, y, z].join(','))) {
      if (material !== timber || kind !== 'floor') throw new Error('Pack5 floor support has moved');
      nativeSupports.push({ at: [x, y, z], asset: 'live:wood' });
    }
    // In 2B, the legacy schema retains symbolic materials for every primary
    // voxel. Plank cells have a full-cube profile and a fixed native yaw.
    if (material === 'pack3:023' || (material === 'pack1:002' && kind === 'foundation')) {
      const { orientation, ...geometry } = cell;
      return { ...geometry, material: timber };
    }
    return cell;
  });
  if (nativeSupports.length !== groundContacts.size) throw new Error('Missing authored Pack5 floor cell');
  const used = new Set(voxels.map(cell => cell.material));
  for (const opening of original.openings) if (opening.doorSymbol) used.add(opening.doorSymbol);
  const repaired = {
    ...original,
    voxels,
    unresolvedDependencies: original.unresolvedDependencies.filter(row => used.has(row.ref)),
    // The native Pack5 floor-mount path accepts legacy world timber.
    // These cells retain the exact symbolic floor geometry and coordinates.
    nativeMaterialOverrides: nativeSupports,
    roof: { ...original.roof, form: 'Stepped full timber cover over continuous bearing deck' },
  };
  validateBlueprint(repaired);
  return repaired;
}

export function buildFenwillowNativeRepair() {
  return repair(buildFenwillowBookshop());
}

export function buildRedwashNativeRepair() {
  return repair(buildRedwashProvisionHouse());
}

export function buildCragwickNativeRepair() {
  return repair(buildCragwickPlayhouse());
}
