import { materialWorkshops } from '../civilization/original-material-workshops.mjs';
import {rimecroftFeedPolicy,rimecroftFeedProduction,regionalLivestockFeedProduction} from '../civilization/rimecroft-feed-stock.mjs';
// AD5/AD6 pure trade proposal. The host must authenticate the quote, access, actual item/denomination, balances and inventory and atomically commit all deltas with replay protection; no settlement authority here.
import {originalDesertHearthWorkplaces} from '../../assets/civilization/ordinary-desert-production/hearth-workplaces.mjs';
import {priceQuote} from './commerce-quote.mjs';
import { armorers } from '../civilization/original-armorers.mjs';
import { stonemasons } from '../civilization/original-stonemasons.mjs';
import {recipes as artificeRecipes} from '../age-of-artifice/cp/craft.mjs';
import {originalRegionalGrainBarns, originalTownGrainBarns} from '../civilization/original-grain-barns.mjs';
import {originalFiberBarns} from '../civilization/original-fiber-barns.mjs';
import {originalSnowHearthWorkplaces,originalSnowTownGrainBarns} from '../civilization/original-snow-hearth-workplaces.mjs';
import {originalShopWares} from '../civilization/original-shop-wares.mjs';
import {cinnabarProduceStall, originalStallMerchantId} from '../civilization/market-stall-identity.mjs';

export const saffroncupStockPolicy = 'adventure:ad6:saffroncup-v1';
export const redwashStockPolicy = 'adventure:ad6:redwash-v1';
export const saltwindGrainStockPolicy = 'adventure:ad6:saltwind-grain-v1';
export const snowrootGrainStockPolicy = 'adventure:ad6:snowroot-grain-v1';
export const cinnabarProduceStockPolicy = 'adventure:ad6:cinnabar-produce-workday-v1';
export const desertLumberyardStockPolicy = 'adventure:ad6:desert-lumberyard-workday-v1';
// The exact Forest yard keeps the Desert yard's ware, founding lots and capacity under its own merchant id.
export const forestLumberyardStockPolicy = 'adventure:ad6:forest-lumberyard-workday-v1';
// Five exact Village yards keep that same ware, founding lots and capacity, each under its own merchant id.
const villageLumberyardPolicies = new Map([['r3:lumberyard:snow:small:1', 'snow-lumberyard-1'], ['r3:lumberyard:mountain:small:1', 'mountain-lumberyard-1'],
  ['r3:lumberyard:mountain:small:2', 'mountain-lumberyard-2'], ['r3:lumberyard:temperate:small:2', 'temperate-lumberyard-2'],
  ['r3:lumberyard:snow:medium:1', 'snow-lumberyard-medium-1'], ['r3:lumberyard:temperate:small:1', 'temperate-lumberyard-1'], ["r3:lumberyard:enchanted-forest:medium:1","enchanted-forest-lumberyard-medium-1"], ["r3:lumberyard:enchanted-forest:medium:3","enchanted-forest-lumberyard-medium-3"],
  ['r3:lumberyard:temperate:medium:2', 'temperate-lumberyard-medium-2'],
  ['r3:lumberyard:temperate:large:1', 'temperate-lumberyard-large-1'],
  ['r3:lumberyard:temperate:large:2', 'temperate-lumberyard-large-2'],
  ['r3:lumberyard:temperate:medium:1', 'temperate-lumberyard-medium-1'],
  ['r3:lumberyard:desert:large:4', 'desert-lumberyard-large-4'],
  ['r3:lumberyard:desert:medium:3', 'desert-lumberyard-medium-3'],
  ['r3:lumberyard:enchanted-forest:small:4', 'enchanted-forest-lumberyard-small-4'],
  ['r3:lumberyard:mountain:large:4', 'mountain-lumberyard-large-4'],
  ['r3:lumberyard:snow:small:3', 'snow-lumberyard-small-3'],
  ['r3:lumberyard:mountain:large:1', 'mountain-lumberyard-large-1'],
  ['r3:lumberyard:snow:large:1', 'snow-lumberyard-large-1'],
  ['r3:lumberyard:enchanted-forest:large:1', 'enchanted-forest-lumberyard-large-1']]
  .map(([canonicalId, key]) => [canonicalId, 'adventure:ad6:' + key + '-workday-v1']));
export const villageLumberyardStockPolicy = canonicalId => villageLumberyardPolicies.get(canonicalId);
const blacksmithPolicies = new Map(['small', 'medium', 'large'].map(size =>
  ['r3:blacksmith:desert:' + size + ':1', 'adventure:ad6:desert-blacksmith-' + size + '-workday-v1']));
export const desertBlacksmithStockPolicy = canonicalId => blacksmithPolicies.get(canonicalId);
// The exact Snow medium forge keeps the Desert smithy's recipe, founding lots and capacity under its own merchant id.
const snowBlacksmithPolicies = new Map([["r3:blacksmith:snow:small:1", "adventure:ad6:snow-blacksmith-small-workday-v1"], ['r3:blacksmith:snow:medium:1', 'adventure:ad6:snow-blacksmith-medium-workday-v1']]);
export const snowBlacksmithStockPolicy = canonicalId => snowBlacksmithPolicies.get(canonicalId);
// Exact original approved Temperate forge: same finite recipe delivery, own merchant identity.
const temperateBlacksmithPolicies = new Map([['r3:blacksmith:temperate:small:1', 'adventure:ad6:temperate-blacksmith-small-workday-v1']]);
export const temperateBlacksmithStockPolicy = canonicalId => temperateBlacksmithPolicies.get(canonicalId);
// The exact small and medium Mountain forges of the same authored family: same finite recipe delivery, own merchant identities.
const mountainBlacksmithPolicies = new Map(['small', 'medium'].map(size =>
  ['r3:blacksmith:mountain:' + size + ':1', 'adventure:ad6:mountain-blacksmith-' + size + '-workday-v1']));
export const mountainBlacksmithStockPolicy = canonicalId => mountainBlacksmithPolicies.get(canonicalId);
export const saltwindDeliveryLots = 8;
const grainBarns = new Map([
  [saltwindGrainStockPolicy, 'r1:farm-barn:desert:medium:001'],
  [snowrootGrainStockPolicy, 'r1:farm-barn:snow:small:001'],
  ...[...originalDesertHearthWorkplaces, ...originalSnowHearthWorkplaces,...originalSnowTownGrainBarns].filter(({ stockPolicyRevision }) => stockPolicyRevision)
    .map(({ stockPolicyRevision, canonicalId }) => [stockPolicyRevision, canonicalId]),
  ...[...originalRegionalGrainBarns, ...originalTownGrainBarns].map(({ stockPolicyRevision, canonicalId }) => [stockPolicyRevision, canonicalId]),
]);
export const grainBarnForStockPolicy = policy => grainBarns.get(policy);
const barnProduction = new Map([
  [rimecroftFeedPolicy,rimecroftFeedProduction],
  ...regionalLivestockFeedProduction,
  ...Array.from(grainBarns, ([policy, canonicalId]) => [policy, { canonicalId, itemId: 'artifice:material:threshed-grain', capacity: saltwindDeliveryLots }]),
  ...originalFiberBarns.map(({ stockPolicyRevision, canonicalId }) =>
    [stockPolicyRevision, { canonicalId, itemId: 'artifice:material:plant-fiber', capacity: 8 }]),
].map(([policy, production]) => [policy, Object.freeze(production)]));
export const barnProductionForStockPolicy = policy => barnProduction.get(policy);
const cinnabarDelivery = Object.freeze({
  merchantId: originalStallMerchantId(cinnabarProduceStall.canonicalId, cinnabarProduceStall.sourceVersion, cinnabarProduceStall.name),
  itemId: 'artifice:material:threshed-grain', capacity: saltwindDeliveryLots,
});
const flintRecipe = artificeRecipes.find(recipe => recipe.id === 'artifice:recipe:flint-flake');
const foundingForgeLots = 4;
const blacksmithDeliveries = [...blacksmithPolicies, ...snowBlacksmithPolicies, ...temperateBlacksmithPolicies, ...mountainBlacksmithPolicies, ...familyForgeCandidates.map(row=>[row.canonicalId,row.stockPolicyRevision])].map(([canonicalId, policy]) =>
  [policy, Object.freeze({ canonicalId, itemId: flintRecipe.outputs[0].itemId, crafting: flintRecipe,
    foundingLots: foundingForgeLots, capacity: foundingForgeLots * flintRecipe.outputs[0].quantity })]);
// Reuse the eight-unit lumber and forge shelves with the actual handcraft
// ingredients and yields. No deliveries after the founding inputs run out.
const slatRecipe = artificeRecipes.find(recipe => recipe.id === 'artifice:recipe:splitwood-slat');
const workshopDeliveries = materialWorkshops.map(({ canonicalId, occupation, stockPolicyRevision }) => {
  const crafting = occupation === 'carpenter' ? slatRecipe : flintRecipe;
  const [{ itemId, quantity }] = crafting.outputs;
  const capacity = 8;
  return [stockPolicyRevision, Object.freeze({ canonicalId, itemId, crafting, capacity, foundingLots: capacity / quantity })];
});
// The same finite handcraft supply as the forge, using the existing Stone Grit recipe.
const gritRecipe = artificeRecipes.find(recipe => recipe.id === 'artifice:recipe:stone-grit');
const staffedDeliveries = new Map([
  ...workshopDeliveries,
  ...armorers.map(({ canonicalId, stockPolicyRevision, recipeId, itemId }) => {
    const crafting = artificeRecipes.find(r => r.id === recipeId);
    if (crafting?.outputs.length !== 1 || crafting.outputs[0].itemId !== itemId)
      throw Error('Unbound armorer handcraft');
    const foundingLots = 4;
    return [stockPolicyRevision, Object.freeze({ canonicalId, itemId, crafting, foundingLots,
      capacity: foundingLots * crafting.outputs[0].quantity })];
  }),
  ...stonemasons.map(({ canonicalId, stockPolicyRevision }) => [stockPolicyRevision, Object.freeze({
    canonicalId, itemId: gritRecipe.outputs[0].itemId, crafting: gritRecipe,
    foundingLots: foundingForgeLots, capacity: foundingForgeLots * gritRecipe.outputs[0].quantity,
  })]),
  [cinnabarProduceStockPolicy, cinnabarDelivery],
  ...[[desertLumberyardStockPolicy, 'r3:lumberyard:desert:small:1'],
    [forestLumberyardStockPolicy, 'r3:lumberyard:enchanted-forest:small:1'],
    ...Array.from(villageLumberyardPolicies, ([canonicalId, policy]) => [policy, canonicalId])].map(([policy, canonicalId]) =>
    [policy, Object.freeze({ canonicalId, itemId: 'artifice:material:splitwood-slat', capacity: 8 })]),
  ...blacksmithDeliveries,
  ...originalShopWares.map(({ canonicalId, policy, item, capacity, stall, dailyTopUp, recurringLot }) => {
    const owner = stall ? { merchantId: originalStallMerchantId(canonicalId, stall.sourceVersion, stall.name) } : { canonicalId };
    return [policy, Object.freeze({ ...owner, itemId: item.id, capacity,
      ...(dailyTopUp && { dailyTopUp: true }), ...(recurringLot && { recurringLot: true }) })];
  }),
]);
export const deliveryStockForPolicy = policy => staffedDeliveries.get(policy) ?? barnProduction.get(policy);
/** Only finite founding deliveries expire after a fixed number of workdays. */
export const lastDeliveryCycle = production => production.dailyTopUp || production.recurringLot ?
  Infinity : production.foundingLots ?? production.capacity;
export const allowsRegisteredMerchantWare = terms => Boolean(terms.originalStall) ||
  deliveryStockForPolicy(terms.stockPolicyRevision)?.itemId === terms.itemId;
export const isWorkdayStockPolicy = policy => policy === saffroncupStockPolicy || policy === redwashStockPolicy ||
  Boolean(deliveryStockForPolicy(policy));

export function merchantRestockQuantity(offer, stock, priorCycle = 0, completedCycle = 0) {
  const production = deliveryStockForPolicy(offer.stockPolicyRevision);
  // Bread production continues after the eighth day. Only unsupplied completed
  // workdays count, and a full shelf cannot bank surplus lots for later.
  if (production?.recurringLot) return Math.max(0, Math.min(completedCycle - priorCycle, offer.stockCapacity - stock));
  // A daily stall is topped back up to its capacity once for each later completed workday, without a lifetime limit.
  if (production?.dailyTopUp) return completedCycle > priorCycle ? offer.stockCapacity - stock : 0;
  if (production) {
    // Each completed workday delivers one lot from a finite founding delivery.
    const lots = Math.min(completedCycle, production.foundingLots ?? production.capacity) - priorCycle;
    const quantity = lots * (production.crafting?.outputs[0].quantity ?? 1);
    return quantity <= offer.stockCapacity - stock ? quantity : 0;
  }
  return Math.min(2, offer.stock - stock);
}
export function planCommerceSettlement(request,frame,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const id=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const same=(a,b)=>a&&b&&["worldId","profileId","generation","actorId"].every(k=>id(a[k])&&a[k]===b[k]);
 if(!request||!frame||typeof verify!=="function"||verify(request,frame)!==true||!same(request.scope,frame.scope)||!id(request.attemptId)||!id(frame.accessId)||!id(frame.currencyRef)||!id(frame.catalogRevision)||!id(frame.valuationRevision)||!id(frame.stockPolicyRevision)||frame.mode!=="survival"||frame.active!==true||frame.inReach!==true||frame.authorized!==true||!int(frame.aggregateRevision,0,Number.MAX_SAFE_INTEGER-1)||request.expectedAggregateRevision!==frame.aggregateRevision||!int(frame.stockCapacity,1,999)||!int(frame.balance,0,Number.MAX_SAFE_INTEGER)||!int(frame.inventoryQuantity,0,Number.MAX_SAFE_INTEGER)||!int(frame.inventoryCapacity,0,Number.MAX_SAFE_INTEGER)||frame.inventoryQuantity>frame.inventoryCapacity)return fail("unverified-access-or-state");
 const q=frame.quoteInput;
 if(!q||request.itemId!==q.itemId||request.merchantId!==q.merchantId||request.side!==q.side||request.quantity!==q.quantity||request.expectedStockRevision!==q.revision||request.expectedCatalogRevision!==frame.catalogRevision||request.expectedValuationRevision!==frame.valuationRevision||request.expectedStockPolicyRevision!==frame.stockPolicyRevision||request.expectedCurrencyRef!==frame.currencyRef||!int(q.stock,0,frame.stockCapacity)||!int(q.revision,0,Number.MAX_SAFE_INTEGER-1))return fail("stale-quote");
 const quote=priceQuote(q,value=>value===q);
 if(!quote.ok)return fail(quote.reason);
 if(request.expectedTotalUnits!==quote.totalUnits)return fail("price-changed");
 const buy=q.side==="buy",units=quote.totalUnits,quantity=q.quantity;
 if(buy&&(frame.balance<units||quantity>frame.inventoryCapacity-frame.inventoryQuantity))return fail("insufficient-funds-or-capacity");
 if(!buy&&(frame.inventoryQuantity<quantity||quantity>frame.stockCapacity-q.stock||units>Number.MAX_SAFE_INTEGER-frame.balance||!int(frame.merchantFunds,units,Number.MAX_SAFE_INTEGER)))return fail("insufficient-items-funds-or-capacity");
 if(buy&&(!int(frame.merchantFunds,0,Number.MAX_SAFE_INTEGER)||units>Number.MAX_SAFE_INTEGER-frame.merchantFunds))return fail("merchant-funds-overflow");
 const sign=buy?1:-1;
 return {ok:true,plan:{scope:{...frame.scope},attemptId:request.attemptId,accessId:frame.accessId,expectedAggregateRevision:frame.aggregateRevision,expectedStockRevision:q.revision,catalogRevision:frame.catalogRevision,valuationRevision:frame.valuationRevision,stockPolicyRevision:frame.stockPolicyRevision,currencyRef:frame.currencyRef,merchantId:q.merchantId,itemId:q.itemId,side:q.side,quantity,totalUnits:units,playerCurrencyDelta:-sign*units,merchantCurrencyDelta:sign*units,playerItemDelta:sign*quantity,merchantStockDelta:-sign*quantity}};
 }catch{return fail("unavailable");}
}

import {familyForgeCandidates} from '../civilization/original-blacksmith-family-candidates.mjs';
