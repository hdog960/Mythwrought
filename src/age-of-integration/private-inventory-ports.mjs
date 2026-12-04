import { craftPreview, known as craftItems, recipes } from '../age-of-artifice/cp/craft.mjs';
import { known, lootTables, mobIds, resolvePreview } from '../age-of-artifice/lr/loot.mjs';
import { catalog } from '../age-of-artifice/rm/catalog.mjs';

export const privateCivilizationActor = 'civ-builder';

// Retain the original UNI starter fixture capacity in the private game.
const capacity = Object.freeze(Object.fromEntries(known.map(id => [id, 100])));
const empty = Object.freeze({ revision: 0, stock: Object.freeze({}), capacity });
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
export const privateHandcraftRecipe = recipes.find(recipe => recipe.id === 'artifice:recipe:splitwood-slat');
const [{ itemId: handcraftOutput }] = privateHandcraftRecipe.outputs;
const { stackMax: handcraftLimit } = catalog.find(item => item.id === handcraftOutput);

function validCapacity(value) {
  if (!object(value) || !known.every(id => value[id] === capacity[id])) return false;
  return Object.hasOwn(value, handcraftOutput) ? Object.keys(value).length === known.length + 1 && value[handcraftOutput] === handcraftLimit :
    Object.keys(value).length === known.length;
}

export function validPrivateInventory(value) {
  return value === undefined || Boolean(object(value) && Object.keys(value).length === 3 &&
    Number.isSafeInteger(value.revision) && value.revision > 0 && object(value.stock) && validCapacity(value.capacity) &&
    Object.entries(value.stock).every(([id, count]) => Object.hasOwn(value.capacity, id) &&
      Number.isSafeInteger(count) && count > 0 && count <= value.capacity[id]));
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

// Reopen from the original Artifice table and receipt, never from unverified quantities.
export function verifyStarterAward(outcome, claim, seed) {
  const table = lootTables.find(candidate => candidate.sourceRef === outcome.speciesId);
  const award = resolvePreview(table, { authority: 'isolated-preview', sourceRef: outcome.speciesId,
    claimId: claim, seed: 'seed-' + (seed >>> 0).toString(36) }, known, mobIds);
  return award.ok && outcome.tableId === award.tableId && same(award.awards, outcome.awards) ? award.awards : null;
}

export function craftPrivateHandcraft(inventory, attemptId, elapsedTicks) {
  if (!inventory) return null;
  const capacity = { ...inventory.capacity, [handcraftOutput]: handcraftLimit };
  const result = craftPreview({ ...inventory, capacity, applied: [] }, {
    authority: 'isolated-preview', expectedRevision: inventory.revision, transactionId: attemptId,
    recipeId: privateHandcraftRecipe.id, stationRef: privateHandcraftRecipe.stationRef, elapsedTicks,
  }, [privateHandcraftRecipe], craftItems);
  if (!result.ok) return null;
  const { revision, stock } = result.state;
  return { revision, stock: Object.fromEntries(Object.entries(stock).filter(([, count]) => count > 0)), capacity };
}

export function privateHandcraftOutcome(inventory) {
  const { id: recipeId, ingredients, outputs } = privateHandcraftRecipe;
  return JSON.stringify({ kind: 'private-handcraft', recipeId, ingredients, outputs, inventoryRevision: inventory.revision });
}
