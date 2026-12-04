import { known, lootTables, mobIds, resolvePreview } from '../age-of-artifice/lr/loot.mjs';

export const privateCivilizationActor = 'civ-builder';

// Retain the original UNI starter fixture capacity in the private game.
const capacity = Object.freeze(Object.fromEntries(known.map(id => [id, 100])));
const empty = Object.freeze({ revision: 0, stock: Object.freeze({}), capacity });
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export function validPrivateInventory(value) {
  return value === undefined || Boolean(object(value) && Object.keys(value).length === 3 &&
    Number.isSafeInteger(value.revision) && value.revision > 0 && object(value.stock) && object(value.capacity) &&
    Object.keys(value.capacity).length === known.length && known.every(id => value.capacity[id] === capacity[id]) &&
    Object.entries(value.stock).every(([id, count]) => Object.hasOwn(capacity, id) &&
      Number.isSafeInteger(count) && count > 0 && count <= capacity[id]));
}

// A private save predating the first earned item has no inventory field. The
// original UNI reducer can reverse its proposed replacement to those same bytes.
export function readPrivateInventory(raw, actor) {
  if (actor !== privateCivilizationActor) return null;
  const { inventory } = JSON.parse(raw);
  return validPrivateInventory(inventory) ? inventory ?? empty : null;
}

export function replacePrivateInventory(raw, actor, inventory) {
  if (actor !== privateCivilizationActor || !inventory) return null;
  const state = JSON.parse(raw);
  if (inventory.revision === 0 && same(inventory, empty)) {
    const { inventory: previous, ...prior } = state;
    return JSON.stringify(prior);
  }
  return validPrivateInventory(inventory) ? JSON.stringify({ ...state, inventory }) : null;
}

// The first private inventory can only derive from the one admitted starter's
// original Artifice award. Verify the receipt with the same deterministic table.
export function matchesStarterInventory(inventory, outcome, claim, seed) {
  if (inventory?.revision !== 1 || outcome.inventoryRevision !== inventory.revision) return false;
  const table = lootTables.find(candidate => candidate.sourceRef === outcome.speciesId);
  const award = resolvePreview(table, { authority: 'isolated-preview', sourceRef: outcome.speciesId,
    claimId: claim, seed: 'seed-' + (seed >>> 0).toString(36) }, known, mobIds);
  return award.ok && outcome.tableId === award.tableId && same(award.awards, outcome.awards) &&
    same(inventory.stock, Object.fromEntries(award.awards.map(({ itemId, quantity }) => [itemId, quantity])));
}
