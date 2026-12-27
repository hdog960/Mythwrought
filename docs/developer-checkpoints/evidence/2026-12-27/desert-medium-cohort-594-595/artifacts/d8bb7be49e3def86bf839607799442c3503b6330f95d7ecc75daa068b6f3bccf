// The canonical RPG owner supplies accepted results. Historical projection
// never calls the live action handler, spends the current player's items or
// rolls a second result.
export function projectReceipts({voxel, owners = {}, columns, transition, death, dispose} = {}) {
  return {
    columns, transition, death, dispose,
    apply(envelope) {
      const {domain, operation} = envelope.receipt;
      if (operation === 'base-voxel' && ['gather', 'construct', 'destroy', 'farm'].includes(domain))
        return voxel?.(envelope) ?? false;
      return owners[domain]?.(envelope) ?? false;
    }
  };
}

export function projectBaseVoxel(terrain, {changed = () => {}} = {}) {
  return ({origin, dimension, receipt}) => {
    const row = receipt.outcome;
    if (!row || !Array.isArray(row.cell) || row.cell.length !== 3 ||
        ![...row.cell, row.before, row.after, row.rotation ?? 0].every(Number.isSafeInteger))
      throw new Error('Invalid accepted voxel outcome');
    const [x, y, z] = row.cell;
    if (!terrain.has(dimension, x, z)) throw new Error('Accepted voxel outcome is outside materialized terrain');
    const current = terrain.get(dimension, x, y, z);
    // Historical extraction removes the witnessed block if still present.
    // Resource attribution is independent of the physical comparison.
    if (origin === 'historical' && (receipt.domain === 'gather' || receipt.domain === 'farm') && current !== row.before)
      return true;
    if (origin !== 'historical' && current !== row.before)
      throw new Error('Live voxel receipt precondition differs from the canonical writer');
    if (!terrain.set(dimension, x, y, z, row.after, row.rotation ?? 0)) return false;
    changed(dimension, row.cell);
    return true;
  };
}
