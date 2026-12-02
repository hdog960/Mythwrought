import { validateBlueprint } from '../roadmap-1b/legacy-stable-schema.mjs';
import { buildOchreshadeStableDoorOverlay, buildReedglassQuayOfficeDoorOverlay } from './regional-service-originals.mjs';

function fixFurnishings(overlay, substitutions) {
  const pending = new Map(substitutions.map(([purpose, before, after, variant]) => [purpose, { before, after, variant }]));
  const placements = overlay.original.placements.map(cell => {
    const change = pending.get(cell.purpose);
    if (!change) return cell;
    if (cell.role !== 'furnishing' || cell.asset !== change.before) {
      throw new Error(`Furnishing predecessor differs at ${cell.at.join(',')}`);
    }
    pending.delete(cell.purpose);
    const fields = change.variant ? { variant: change.variant } : {};
    return { ...cell, asset: change.after, ...fields };
  });
  if (pending.size) throw new Error(`Missing predecessor furnishings ${[...pending.keys()].join(', ')}`);
  const assets = new Set(placements.filter(cell => cell.occupancy.kind === 'unresolved').map(cell => cell.asset));
  const prior = new Map(overlay.original.dependencies.map(dependency => [dependency.asset, dependency]));
  const dependencies = [...assets].sort().map(asset => prior.get(asset) ?? {
    asset, status: 'unresolved', requires: ['Actual Pack shape and runtime qualification'],
  });
  const original = { ...overlay.original, placements, dependencies };
  validateBlueprint(original);
  return { ...overlay, original, staticPlacements: placements };
}

export function buildOchreshadeFurnishingRepairOverlay() {
  return fixFurnishings(buildOchreshadeStableDoorOverlay(), [
    ['tack bench', 'pack4:059', 'pack4:058'],
    ['grooming table', 'pack4:058', 'pack4:059'],
  ]);
}

export function buildOchreshadeFurnishingRepair() {
  return buildOchreshadeFurnishingRepairOverlay().original;
}

export function buildReedglassFurnishingRepairOverlay() {
  return fixFurnishings(buildReedglassQuayOfficeDoorOverlay(), [
    ['registry counter', 'pack4:058', 'pack5:086', 'ledger-service'],
    ['waiting bench', 'pack4:059', 'pack4:058'],
    ['chart table', 'pack4:058', 'pack4:059'],
    ['chart bench', 'pack4:059', 'pack4:058'],
    ['dispatch desk', 'pack4:058', 'pack4:059'],
  ]);
}

export function buildReedglassFurnishingRepair() {
  return buildReedglassFurnishingRepairOverlay().original;
}
