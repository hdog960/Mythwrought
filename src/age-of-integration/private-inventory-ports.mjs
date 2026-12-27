import {livestockFeedItem} from '../civilization/rimecroft-feed-stock.mjs';
import { tradeActionReference } from '../age-of-discovery/pending-trade-plan.mjs';
import { allowsRegisteredMerchantWare } from '../age-of-discovery/commerce-settlement.mjs';
import { originalShopWares } from '../civilization/original-shop-wares.mjs';
import { craftPreview, known as craftItems, recipes } from '../age-of-artifice/cp/craft.mjs';
import { known, lootTables, mobIds, resolvePreview } from '../age-of-artifice/lr/loot.mjs';
import { forgottenDepthsRelics } from '../age-of-artifice/lr/forgotten-depths-relics.mjs';
import { catalog } from '../age-of-artifice/rm/catalog.mjs';
import { findHarvestItem } from '../age-of-harvest/item-catalog.mjs';
import { harvestRecipes } from '../age-of-harvest/starter-recipes.mjs';
import { archipelagoFlora } from '../veilreach-expansion/frontier-archipelago-flora-catalog.mjs';
import { frontierFlora } from '../veilreach-expansion/frontier-flora-catalog.mjs';
import { frontierMaterialBindings, frontierRecipes, frontierSleetLiningRecipe } from '../veilreach-expansion/frontier-recipes.mjs';
import { frontierAncientItems, frontierMineralItems } from '../veilreach-expansion/frontier-material-sources.mjs';
import { frontierAtmosphereBindings, frontierFieldVial, frontierFieldVialRecipe, lightDustMarker,
  lightDustMarkerRecipe } from '../veilreach-expansion/frontier-field-vial.mjs';
import { frontierFieldBindings, frontierFieldRecipes } from '../veilreach-expansion/frontier-field-recipes.mjs';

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
const botanicalMaterials = new Map([...frontierFlora,...archipelagoFlora].map(plant=>[plant.id,Object.freeze({
  id:'artifice:material:frontier-'+plant.harvest.resource.slice('veilreach:resource:'.length),
  name:plant.harvest.resource.endsWith(plant.id.slice('veilreach:flora:'.length))?plant.name:
    plant.harvest.resource.split(':').at(-1).split('-').map(word=>word[0].toUpperCase()+word.slice(1)).join(' '),
  stackMax:32,
})]));
export const privateBotanicalItem = id => botanicalMaterials.get(id);
const botanicalItems=Object.freeze([...botanicalMaterials.values()]);
export const privateWaxSeal = frontierRecipes.find(recipe=>recipe.id==='artifice:recipe:frontier-wax-seal');
export const privateSplitSlate = frontierRecipes.find(recipe=>recipe.id==='artifice:recipe:frontier-split-slate-marks');
export const privateWeatherSealant = Object.freeze({
  id:privateWaxSeal.outputs[0].itemId,name:'Weather Sealant',stackMax:32,
});
export const privateSurveyMarkerPlates = Object.freeze({
  id:privateSplitSlate.outputs[0].itemId,name:'Survey Marker Plates',stackMax:32,
});
export const frontierWindWindow=frontierRecipes.find(recipe=>recipe.id==='artifice:recipe:frontier-cut-wind-window');
export const frontierLichenDye=frontierRecipes.find(recipe=>recipe.id==='artifice:recipe:frontier-lichen-dye');
export const frontierKiteVane=frontierRecipes.find(recipe=>recipe.id==='artifice:recipe:frontier-kite-vane');
export const frontierWindReaderRecipe=frontierRecipes.find(recipe=>recipe.id==='artifice:recipe:frontier-wind-reader');
export const frontierSparBearingRecipe=frontierRecipes.find(recipe=>recipe.id==='artifice:recipe:frontier-lap-spar-bearing');
export const frontierSparBearing=Object.freeze({
  id:frontierSparBearingRecipe.outputs[0].itemId,name:'Spirit Level Bearing',stackMax:32,
});
export const frontierWindReader=Object.freeze({id:frontierWindReaderRecipe.outputs[0].itemId,name:'Wind Reader',stackMax:1});
export const frontierKiteQuill=Object.freeze({
  id:frontierMaterialBindings['veilreach:resource:molted-kite-quill'],name:'Molted Kite Quill',stackMax:32,
});
export const frontierNeedlebeakFeather=Object.freeze({
  id:'artifice:material:frontier-needlebeak-flight-feather',name:'Needlebeak Flight Feather',stackMax:32,
});
export const bellfloatThreadResource='veilreach:resource:bellfloat-thread';
export const frontierBellfloatThread=Object.freeze({
  id:frontierFieldBindings[bellfloatThreadResource],name:'Bellfloat Thread',stackMax:32,
});
export const springhareFleeceResource='veilreach:resource:springhare-fleece';
export const frontierSpringhareFleece=Object.freeze({
  id:frontierFieldBindings[springhareFleeceResource],name:'Springhare Fleece',stackMax:32,
});
export const frontierAshlarBrushRecipe=frontierFieldRecipes.find(recipe=>recipe.id==='artifice:recipe:frontier-ashlar-brush');
export const frontierAshlarBrush=Object.freeze({id:frontierAshlarBrushRecipe.outputs[0].itemId,name:'Ashlar Brush',stackMax:1});
export const wallrunnerPadScaleResource='veilreach:resource:wallrunner-pad-scale';
export const frontierWallrunnerPadScale=Object.freeze({
  id:frontierFieldBindings[wallrunnerPadScaleResource],name:'Wallrunner Pad Scale',stackMax:32,
});
export const frontierColdSamplerRecipe=frontierFieldRecipes.find(recipe=>recipe.id==='artifice:recipe:frontier-cold-sampler');
export const frontierColdSampler=Object.freeze({id:frontierColdSamplerRecipe.outputs[0].itemId,name:'Cold Sampler',stackMax:1});
export const frontierSleetLining=Object.freeze({id:frontierSleetLiningRecipe.outputs[0].itemId,name:'Sleet Lining',stackMax:32});
export const frontierWinterHandlingPouchRecipe=frontierFieldRecipes.find(recipe=>recipe.id==='artifice:recipe:frontier-winter-handling-pouch');
export const frontierWinterHandlingPouch=Object.freeze({
  id:frontierWinterHandlingPouchRecipe.outputs[0].itemId,name:'Winter Handling Pouch',stackMax:1,
});
export const frontierVaneFletching=Object.freeze({id:frontierKiteVane.outputs[0].itemId,name:'Vane Fletching',stackMax:32});
export const frontierRimeSightWindow=Object.freeze({
  id:frontierWindWindow.outputs[0].itemId,name:'Rime Sight Window',stackMax:32,
});
export const frontierLichenMordant=Object.freeze({
  id:frontierLichenDye.outputs[0].itemId,name:'Lichen Mordant',stackMax:32,
});
const instrumentParts=[frontierRimeSightWindow,frontierLichenMordant,frontierKiteQuill,frontierVaneFletching,frontierWindReader,
  frontierSparBearing,frontierFieldVial,frontierColdSampler,lightDustMarker,frontierAshlarBrush,frontierSleetLining,frontierWinterHandlingPouch];
const extractedItems=[...frontierMineralItems,...frontierAncientItems];
const atmosphereItems=new Map(frontierAtmosphereBindings.map(({resourceId,item})=>[resourceId,item]));
const gatheredItems=[...extractedItems,frontierNeedlebeakFeather,frontierBellfloatThread,frontierSpringhareFleece,frontierWallrunnerPadScale,
  ...atmosphereItems.values()];
const threshedGrain=Object.freeze({id:'artifice:material:threshed-grain',name:'Threshed Grain',stackMax:32});
const shopItems=[...new Map(originalShopWares.filter(({ item })=>item.id!==privateOasisPerch.id&&item.id!==livestockFeedItem.id&&!gatheredItems.includes(item)).map(({ item })=>[item.id,item])).values()];
export const privateInventoryItems = Object.freeze([...catalog, ...fishingItems, privateOasisPerch,
  ...botanicalItems, privateWeatherSealant, privateSurveyMarkerPlates, ...gatheredItems,...instrumentParts,threshedGrain,livestockFeedItem,...shopItems]);
const materials = new Map(privateInventoryItems.map(item => [item.id, item.stackMax]));
const privateCraftItems = Object.freeze([...craftItems, ...fishingItems.map(item => item.id),
  ...[...botanicalItems,privateWeatherSealant,privateSurveyMarkerPlates,...gatheredItems,...instrumentParts].map(item=>item.id)]);
export const privateHandcraftRecipes = Object.freeze([...recipes, ...fishingRecipes].filter(recipe =>
  recipe.stationRef === 'artifice:candidate-station:handcraft' &&
  [...recipe.ingredients, ...recipe.outputs].every(({ itemId }) => materials.has(itemId))));
const boundWedgeRecipe=recipes.find(recipe=>recipe.id==='artifice:recipe:bound-wedge');
const recipesById = new Map([...privateHandcraftRecipes,privateWaxSeal,boundWedgeRecipe,privateSplitSlate,frontierWindWindow,frontierLichenDye,
  frontierKiteVane,frontierWindReaderRecipe,frontierSparBearingRecipe,frontierFieldVialRecipe,frontierColdSamplerRecipe,
  lightDustMarkerRecipe,frontierAshlarBrushRecipe,frontierSleetLiningRecipe,frontierWinterHandlingPouchRecipe]
  .map(recipe => [recipe.id, recipe]));
const outputLimits = new Map([...recipesById.values()].flatMap(recipe =>
  recipe.outputs.map(({ itemId }) => [itemId, materials.get(itemId)??capacity[itemId]])));
outputLimits.set(privateOasisPerch.id, privateOasisPerch.stackMax);
outputLimits.set(frontierKiteQuill.id,frontierKiteQuill.stackMax);
outputLimits.set(threshedGrain.id, threshedGrain.stackMax);
outputLimits.set(livestockFeedItem.id,livestockFeedItem.stackMax);
for (const { id, stackMax } of [...botanicalItems,...gatheredItems,...shopItems]) outputLimits.set(id, stackMax);
for (const { id, stackMax } of forgottenDepthsRelics) outputLimits.set(id, stackMax);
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

export function privateCommerceInventoryCapacity(inventory, itemId, allowRegisteredWare = false) {
  if (Object.hasOwn(inventory.capacity, itemId)) return inventory.capacity[itemId];
  if (itemId === threshedGrain.id) return threshedGrain.stackMax;
  if (allowRegisteredWare && materials.has(itemId)) return outputLimits.get(itemId);
}

export function applyPrivateInventoryDelta(inventory, { itemId, playerItemDelta }, allowRegisteredWare = false) {
  if (!inventory || (inventory !== emptyStarterInventory && !validPrivateInventory(inventory)) ||
      !Number.isSafeInteger(playerItemDelta) || playerItemDelta === 0) return null;
  const limit = privateCommerceInventoryCapacity(inventory, itemId, allowRegisteredWare);
  const quantity = (inventory.stock[itemId] ?? 0) + playerItemDelta;
  if (limit === undefined || !Number.isSafeInteger(quantity) || quantity < 0 || quantity > limit ||
      inventory.revision >= Number.MAX_SAFE_INTEGER) return null;
  const stock = { ...inventory.stock };
  if (quantity === 0) delete stock[itemId];
  else stock[itemId] = quantity;
  const capacity = Object.hasOwn(inventory.capacity, itemId) ? inventory.capacity : { ...inventory.capacity, [itemId]: limit };
  return { ...inventory, stock, capacity, revision: inventory.revision + 1 };
}
export { applyPrivateInventoryDelta as applyPrivateCommerceInventory };

export function grantPrivateWindcutQuill(inventory) {
  return grantPrivateSourceItem(inventory,frontierKiteQuill);
}

export function grantPrivateNeedlebeakFeather(inventory) {
  return grantPrivateSourceItem(inventory,frontierNeedlebeakFeather);
}

export function grantPrivateBellfloatThread(inventory) {
  return grantPrivateSourceItem(inventory,frontierBellfloatThread);
}

export function grantPrivateSpringhareFleece(inventory) {
  return grantPrivateSourceItem(inventory,frontierSpringhareFleece);
}

export function grantPrivateWallrunnerPadScale(inventory) {
  return grantPrivateSourceItem(inventory,frontierWallrunnerPadScale);
}

export function grantPrivateFrontierAtmosphere(inventory,resourceId) {
  return grantPrivateSourceItem(inventory,atmosphereItems.get(resourceId));
}

export function grantPrivateBotanicalHarvest(inventory, plantId) {
  return grantPrivateSourceItem(inventory,privateBotanicalItem(plantId));
}

export function grantPrivateMineralHarvest(inventory, itemId) {
  return grantPrivateSourceItem(inventory,extractedItems.find(item=>item.id===itemId));
}

function grantPrivateSourceItem(inventory,item) {
  if (!item || !inventory ||
      (inventory !== emptyStarterInventory && !validPrivateInventory(inventory))) return null;
  const { id, stackMax } = item;
  if (Object.hasOwn(inventory.capacity, id))
    return applyPrivateInventoryDelta(inventory, { itemId: id, playerItemDelta: 1 });
  if (inventory.revision >= Number.MAX_SAFE_INTEGER) return null;
  return { revision: inventory.revision + 1, stock: { ...inventory.stock, [id]: 1 },
    capacity: { ...inventory.capacity, [id]: stackMax } };
}

const commerceScopeFields = ['worldId', 'profileId', 'generation'];
const sameCommerceScope = (observed, scope) => commerceScopeFields.every(key =>
  typeof scope?.[key] === 'string' && observed?.[key] === scope[key]);

export function readPrivateCommerceReservation(receipt, scope) {
  try {
    const { request } = receipt;
    const { kind, version, pendingRevision, attemptId, pending } = JSON.parse(receipt.outcome);
    if (kind !== 'trade-pending' || version !== 1 || pending.actionKind !== 'trade' || !sameCommerceScope(pending.scope, scope) ||
        pendingRevision !== pending.pendingRevision || pending.pendingRevision !== pending.quoteId || attemptId !== pending.request.attemptId ||
        request.source !== 'civ:commerce:reserve' || request.actorId !== privateCivilizationActor ||
        request.attemptId !== pending.quoteId + ':reserve' || request.evidence !== pending.quoteId || receipt.claim !== request.attemptId ||
        request.expectedRevision + 1 !== receipt.revision || pending.request.expectedRevision !== receipt.revision ||
        pending.request.actorId !== request.actorId || pending.request.source !== 'civ:commerce:action' ||
        pending.request.sourceRevision !== request.sourceRevision || pending.request.attemptId !== pending.quoteId + ':action') return null;
    return pending;
  } catch {
    return null;
  }
}

export function replayPrivateCommercePending(pending, receipt, prior, scope) {
  try {
    const { request } = receipt;
    const action = request.source.split(':').at(-1);
    if (request.actorId !== privateCivilizationActor || request.source !== 'civ:commerce:' + action) return null;
    if (action === 'reserve') {
      const reserved = readPrivateCommerceReservation(receipt, scope);
      return pending === null && reserved ? { pending: reserved } : null;
    }
    if (action === 'action') return pending && same(pending.request, request) ? { pending } : null;
    const cleared = action === 'clear';
    if (!cleared && action !== 'cancel') return null;
    const outcome = JSON.parse(receipt.outcome);
    const exactEvidence = pending && (request.evidence === JSON.stringify(pending.request) ||
      cleared && prior && request.evidence === tradeActionReference(prior.revision));
    if (!pending || request.attemptId !== pending.quoteId + ':' + action || request.attemptId !== receipt.claim ||
        request.sourceRevision !== pending.request.sourceRevision || !exactEvidence ||
        (cleared ? !prior || prior.revision !== request.expectedRevision || !same(prior.request, pending.request) :
          prior?.request.source !== 'civ:commerce:reserve') ||
        outcome.kind !== 'trade-pending-cleared' || outcome.version !== 1 || outcome.pendingRevision !== pending.pendingRevision ||
        outcome.attemptId !== pending.request.attemptId || outcome.reservationRevision !== pending.request.expectedRevision ||
        outcome.status !== (cleared ? 'committed' : 'denied') || outcome.actionRevision !== (cleared ? prior.revision : null) ||
        (!cleared && outcome.atomicCancellation !== true)) return null;
    return { pending: null };
  } catch {
    return null;
  }
}

export function replayPrivateCommerceInventory(inventory, receipt, offer, scope, reservation) {
  try {
    const { request } = receipt;
    if (request.actorId !== privateCivilizationActor || request.source !== 'civ:commerce:action' ||
        request.attemptId !== receipt.claim || request.expectedRevision + 1 !== receipt.revision) return null;
    const pending = readPrivateCommerceReservation(reservation, scope);
    if (!pending || !same(pending.request, request)) return null;
    const quote = JSON.parse(request.evidence);
    const outcome = JSON.parse(receipt.outcome);
    if (outcome.kind !== 'adventure-trade' || quote.attemptId !== request.attemptId ||
        typeof outcome.quoteId !== 'string' || outcome.pendingRevision !== outcome.quoteId ||
        request.attemptId !== outcome.quoteId + ':action' || quote.scope?.actorId !== privateCivilizationActor || !sameCommerceScope(quote.scope, scope) ||
        quote.expectedAggregateRevision !== request.expectedRevision || outcome.merchantId !== offer.merchantId ||
        outcome.itemId !== offer.itemId || outcome.currencyRef !== offer.currencyRef ||
        quote.expectedCurrencyRef !== outcome.currencyRef || quote.expectedTotalUnits !== outcome.totalUnits ||
        quote.expectedCatalogRevision !== offer.catalogRevision || quote.expectedValuationRevision !== offer.valuationRevision ||
        quote.expectedStockPolicyRevision !== offer.stockPolicyRevision ||
        !Number.isSafeInteger(outcome.totalUnits) || outcome.totalUnits < 1 ||
        !Number.isSafeInteger(outcome.quantity) || outcome.quantity < 1 || !['buy', 'sell'].includes(outcome.side) ||
        !['itemId', 'merchantId', 'quantity', 'side'].every(field => quote[field] === outcome[field])) return null;
    const { itemId, quantity, side } = outcome;
    return applyPrivateInventoryDelta(inventory, { itemId, playerItemDelta: side === 'buy' ? quantity : -quantity },
      allowsRegisteredMerchantWare(offer));
  } catch {
    return null;
  }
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
