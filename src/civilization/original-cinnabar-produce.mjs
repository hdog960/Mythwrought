import { cinnabarProduceStockPolicy, deliveryStockForPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { BLOCK } from '../voxel.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { cinnabarProduceStall } from './market-stall-identity.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { openWorkdaySettlementCommerce } from './stock-settlement-commerce.mjs';

// Both the reviewed town and an independent native placement verified these two original fixtures and the connecting course.
export const cinnabarProduceWorkday = Object.freeze({
  ...cinnabarProduceStall, stall: cinnabarProduceStall.name, turns: 2, extents: { x: 38, z: 34 },
  key: 'cinnabar-produce-counter', building: 'Cinnabar Split Yard Exchange', floor: BLOCK.WOOD,
  displayName: 'Cinnabar Produce Vendor', occupation: 'market-vendor', publicShift: 0, publicCell: [22, 2, 28],
  route: [[32, 2, 27], [32, 2, 28], [31, 2, 28], [30, 2, 28], [29, 2, 28], [28, 2, 28], [27, 2, 28],
    [26, 2, 28], [25, 2, 28], [25, 2, 27], [25, 2, 26], [24, 2, 26], [23, 2, 26], [22, 2, 26]],
  fixtures: [
    { at: [22, 2, 27], orientation: 0, asset: 'pack5:086', variant: 'ledger-service' },
    { at: [31, 2, 27], orientation: 0, asset: 'pack5:087', variant: 'stepped-market-tray' },
  ],
  intents: { travel: ['deliver-grain-to-counter', 'return-to-produce-display'],
    rest: ['staff-produce-counter', 'sort-produce-supply'] },
});

export async function openCinnabarProduceMarket(ports, receipts) {
  const [workplace] = await openVillageWorkplaces(ports, receipts, { biome: 'desert', contracts: [cinnabarProduceWorkday] });
  if (!workplace || !ports.isCurrent()) return null;
  const delivery = deliveryStockForPolicy(cinnabarProduceStockPolicy);
  const commerce = await openWorkdaySettlementCommerce(ports, receipts, workplace, { label: 'Cinnabar Produce Counter',
    terms: { ...redwashTerms, itemId: delivery.itemId, merchantId: delivery.merchantId,
      placementVersion: workplace.sourceVersion, catalogRevision: 'civ:cinnabar-produce:wares-v1',
      valuationRevision: 'adventure:ad5:cinnabar-produce-v1', stockPolicyRevision: cinnabarProduceStockPolicy,
      stockCapacity: delivery.capacity, stock: 0,
      originalStall: { buildingId: workplace.canonicalId, name: cinnabarProduceStall.name } },
  });
  return commerce ? { citizen: workplace.citizen, commerce } : null;
}
