import { craftPreview, known as craftItems, recipes } from '../age-of-artifice/cp/craft.mjs';
import { known, lootTables, mobIds, resolvePreview } from '../age-of-artifice/lr/loot.mjs';
import { catalog } from '../age-of-artifice/rm/catalog.mjs';
import { findHarvestItem } from '../age-of-harvest/item-catalog.mjs';
import { harvestRecipes } from '../age-of-harvest/starter-recipes.mjs';

export const privateCivilizationActor = 'civ-builder';

// Retain the original UNI starter fixture capacity in the private game.
const capacity = Object.freeze(Object.fromEntries(known.map(id => [id, 100])));
export const emptyStarterInventory = Object.freeze({ revision: 0, stock: Object.freeze({}), capacity });
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const fishingRecipeIds = new Set(['artifice:recipe:fiber-lure', 'artifice:recipe:reed-fishing-rod']);
const fishingRecipes = harvestRecipes.filter(recipe => fishingRecipeIds.has(recipe.id));
const fishingItems = fishingRecipes.flatMap(recipe => recipe.outputs.map(({ itemId }) => findHarvestItem(itemId)));
export const privateOasisPerch = findHarvestItem('artifice:material:oasis-perch');
export const privateInventoryItems = Object.freeze([...catalog, ...fishingItems, privateOasisPerch]);
const materials = new Map(privateInventoryItems.map(item => [item.id, item.stackMax]));
const privateCraftItems = Object.freeze([...craftItems, ...fishingItems.map(item => item.id)]);
export const privateHandcraftRecipes = Object.freeze([...recipes, ...fishingRecipes].filter(recipe =>
  recipe.stationRef === 'artifice:candidate-station:handcraft' &&
  [...recipe.ingredients, ...recipe.outputs].every(({ itemId }) => materials.has(itemId))));
const recipesById = new Map(privateHandcraftRecipes.map(recipe => [recipe.id, recipe]));
const outputLimits = new Map(privateHandcraftRecipes.flatMap(recipe =>
  recipe.outputs.map(({ itemId }) => [itemId, materials.get(itemId)])));
outputLimits.set(privateOasisPerch.id, privateOasisPerch.stackMax);
export const privateHandcraftRecipe = id => recipesById.get(id);

function validCapacity(value) {
  if (!object(value) || !known.every(id => Object.hasOwn(value, id) && value[id] === capacity[id])) return false;
  return Object.entries(value).every(([id, limit]) =>
    Object.hasOwn(capacity, id) || (outputLimits.has(id) && outputLimits.get(id) === limit));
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
  return validPrivateInventory(inventory) ? inventory ?? emptyStarterInventory : null;
}

export function replacePrivateInventory(raw, actor, inventory) {
  if (actor !== privateCivilizationActor || !inventory) return null;
  const state = JSON.parse(raw);
  if (inventory.revision === 0 && same(inventory, emptyStarterInventory)) {
    const { inventory: previous, ...prior } = state;
    return JSON.stringify(prior);
  }
  return validPrivateInventory(inventory) ? JSON.stringify({ ...state, inventory }) : null;
}

export function applyPrivateCommerceInventory(inventory, { itemId, playerItemDelta }) {
  if (!inventory || (inventory !== emptyStarterInventory && !validPrivateInventory(inventory)) ||
      !Object.hasOwn(inventory.capacity, itemId) || !Number.isSafeInteger(playerItemDelta) || playerItemDelta === 0) return null;
  const quantity = (inventory.stock[itemId] ?? 0) + playerItemDelta;
  if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > inventory.capacity[itemId] ||
      inventory.revision >= Number.MAX_SAFE_INTEGER) return null;
  const stock = { ...inventory.stock };
  if (quantity === 0) delete stock[itemId];
  else stock[itemId] = quantity;
  return { ...inventory, stock, revision: inventory.revision + 1 };
}

// Reopen from the original Artifice table and receipt, never from unverified quantities.
export function verifyStarterAward(outcome, claim, seed) {
  const table = lootTables.find(candidate => candidate.sourceRef === outcome.speciesId);
  const award = resolvePreview(table, { authority: 'isolated-preview', sourceRef: outcome.speciesId,
    claimId: claim, seed: 'seed-' + (seed >>> 0).toString(36) }, known, mobIds);
  return award.ok && outcome.tableId === award.tableId && same(award.awards, outcome.awards) ? award.awards : null;
}

export function craftPrivateHandcraft(inventory, recipe, attemptId, elapsedTicks) {
  if (!inventory || !recipe || privateHandcraftRecipe(recipe.id) !== recipe) return null;
  const capacity = { ...inventory.capacity };
  for (const { itemId } of recipe.outputs) capacity[itemId] ??= outputLimits.get(itemId);
  const result = craftPreview({ ...inventory, capacity, applied: [] }, {
    authority: 'isolated-preview', expectedRevision: inventory.revision, transactionId: attemptId,
    recipeId: recipe.id, stationRef: recipe.stationRef, elapsedTicks,
  }, [recipe], privateCraftItems);
  if (!result.ok) return null;
  const { revision, stock } = result.state;
  return { revision, stock: Object.fromEntries(Object.entries(stock).filter(([, count]) => count > 0)), capacity };
}

export function privateHandcraftOutcome(recipe, inventory) {
  const { id: recipeId, ingredients, outputs } = recipe;
  return JSON.stringify({ kind: 'private-handcraft', recipeId, ingredients, outputs, inventoryRevision: inventory.revision });
}
