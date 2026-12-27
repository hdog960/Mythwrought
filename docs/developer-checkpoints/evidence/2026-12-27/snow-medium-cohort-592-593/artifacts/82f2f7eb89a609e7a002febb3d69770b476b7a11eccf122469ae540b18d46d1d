import { deliveryStockForPolicy, forestLumberyardStockPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { BLOCK } from '../voxel.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { openWorkdaySettlementCommerce } from './stock-settlement-commerce.mjs';

// Exact west-to-east lane through the Builder's woodland rack grove,
// open cart ring, and sapling depot. The shared owner transforms the local
// route and checks the original mounted floor and fixtures at each placement.
export const forestLumberyardWorkday = Object.freeze({
  canonicalId: 'r3:lumberyard:enchanted-forest:small:1',
  sourceVersion: '0a329532fb4cb5a6b20934e7b9d390074a5a8cfbd2aa1a0374a7dda6bed95633',
  turns: 0, extents: { x: 26, z: 25 }, key: 'forest-lumberyard', building: 'Forest Lumberyard',
  displayName: 'Lumberyard Worker', occupation: 'lumber-worker', floor: 59,
  route: [[8, 2, 15], [9, 2, 15], [10, 2, 15], [11, 2, 15], [12, 2, 15],
    [12, 2, 14], [12, 2, 13], [12, 2, 12], [12, 2, 11], [12, 2, 10],
    [13, 2, 10], [13, 2, 11], [13, 2, 12], [13, 2, 13], [13, 2, 14],
    [13, 2, 15], [13, 2, 16], [13, 2, 17], [13, 2, 18], [14, 2, 18],
    [15, 2, 18], [16, 2, 18], [17, 2, 18], [18, 2, 18], [19, 2, 18]],
  fixtures: [
    { at: [19, 2, 5], block: BLOCK.WOOD },
    { at: [20, 2, 20], pack2: true, numericId: 59, orientation: 0 },
  ],
  intents: {
    travel: ['walk-to-sapling-depot', 'return-to-livingwood-rack-grove'],
    rest: ['attend-sapling-depot', 'attend-livingwood-rack-grove'],
  },
});

// The same worker and route, with a customer beside the worker in the Builder's freight lane. Each completed day delivers
// one lot of the approved lumber ware. The original's livingwood and saplings are symbolic, so neither is sold.
export const forestLumberyardTrade = Object.freeze({
  ...forestLumberyardWorkday, stockPolicyRevision: forestLumberyardStockPolicy, publicShift: 0, publicCell: [19, 2, 19],
});

export const isExactForestLumberyardPlot = plot => plot?.canonicalId === forestLumberyardWorkday.canonicalId &&
  plot.sourceVersion === forestLumberyardWorkday.sourceVersion && plot.turns === forestLumberyardWorkday.turns;

/** Trade opens only where the catalog admits this exact yard for Towns. Any other placed yard keeps its staffed workday. */
export function admittedForestLumberyardPlot(plots, catalog) {
  const plot = plots?.find(isExactForestLumberyardPlot);
  const entry = plot && catalog?.get?.(plot.canonicalId);
  return entry?.sourceVersion === plot?.sourceVersion && entry?.biome === 'enchanted-forest' && entry.category === 'lumberyard' &&
    entry.settlements?.includes('town') && entry.placement?.orientations?.includes(plot.turns) === true ? plot : null;
}

export function openForestLumberyardCommerce(ports, receipts, yard) {
  const delivery = deliveryStockForPolicy(forestLumberyardStockPolicy);
  if (yard.canonicalId !== delivery.canonicalId || yard.sourceVersion !== forestLumberyardTrade.sourceVersion) return null;
  return openWorkdaySettlementCommerce(ports, receipts, yard, { label: forestLumberyardTrade.building,
    terms: { ...redwashTerms, itemId: delivery.itemId, merchantId: delivery.canonicalId, placementVersion: yard.sourceVersion,
      catalogRevision: 'civ:forest-lumberyard:wares-v1', valuationRevision: 'adventure:ad5:forest-lumberyard-v1',
      stockPolicyRevision: forestLumberyardStockPolicy, stockCapacity: delivery.capacity, stock: 0 } });
}
