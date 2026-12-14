import { deliveryStockForPolicy, desertLumberyardStockPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK } from '../voxel.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';
import { openStockSettlementCommerce } from './stock-settlement-commerce.mjs';

const delivery = deliveryStockForPolicy(desertLumberyardStockPolicy);

// The Builder's originals have a shaded stock area on half-height stone slabs.
export const desertLumberyardWorkday = Object.freeze({
  canonicalId: delivery.canonicalId, sourceVersion: '51ea72d02a87ddbd20e283b8602f95780c22e606c22c2249f1e211e0c24877c6',
  turns: 0, extents: { x: 26, z: 22 }, key: 'desert-lumberyard', building: 'Desert Lumberyard',
  displayName: 'Lumberyard Worker', occupation: 'lumber-worker', stockPolicyRevision: desertLumberyardStockPolicy,
  floor: { asset: 'pack1:007', variant: 'lower' }, publicShift: 0, publicCell: [9, 1.5, 11],
  route: [[12, 1.5, 10], [11, 1.5, 10], [10, 1.5, 10], [9, 1.5, 10], [8, 1.5, 10], [8, 1.5, 11]],
  fixtures: [
    { at: [6, 2, 6], pack2: true, numericId: 59, orientation: 0 },
    { at: [19, 2, 6], block: BLOCK.WOOD },
    { at: [19, 2, 15], numericId: 15, orientation: 0, variant: 'lower' },
  ],
  intents: { travel: ['carry-wood-to-shade', 'return-to-yard-court'], rest: ['sort-sawn-stock', 'collect-yard-stock'] },
});

export async function openDesertLumberyard(ports, receipts) {
  const { scope, placement } = receipts;
  const [workplace] = await openVillageWorkplaces(ports, receipts, { biome: 'desert', contracts: [desertLumberyardWorkday] });
  if (!workplace || !ports.isCurrent()) return null;
  const readSupplyCycle = () => Math.min(workplace.citizen.readCompletedCycles() ?? 0, delivery.capacity);
  const commerce = await openStockSettlementCommerce({
    indexedDB: mountainV8DatabaseFactory(ports.indexedDB), scope: combinedVillagePlacementScope(scope), seed: scope.seed,
    isCurrent: ports.isCurrent, readSupplyCycle,
    readCounter: () => ports.canTrade?.() === true && readSupplyCycle() > 0 ? workplace.observe() : null,
  }, { label: desertLumberyardWorkday.building, placementReference: placement.request.evidence,
    terms: { ...redwashTerms, itemId: delivery.itemId, merchantId: delivery.canonicalId,
      placementVersion: workplace.sourceVersion, catalogRevision: 'civ:desert-lumberyard:wares-v1',
      valuationRevision: 'adventure:ad5:desert-lumberyard-v1', stockPolicyRevision: desertLumberyardStockPolicy,
      stockCapacity: delivery.capacity, stock: 0 } });
  return commerce ? { citizen: workplace.citizen, observe: workplace.observe, commerce } : null;
}
