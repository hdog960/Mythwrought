import { saltwindDeliveryLots, saltwindGrainStockPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';
import { openStockSettlementCommerce } from './stock-settlement-commerce.mjs';

export function openBarnStockCommerce(ports, { scope, placement }, barn, {
  label, catalogRevision, valuationRevision, stockPolicyRevision = saltwindGrainStockPolicy,
}) {
  return openStockSettlementCommerce({ indexedDB: mountainV8DatabaseFactory(ports.indexedDB),
    scope: combinedVillagePlacementScope(scope), seed: scope.seed, isCurrent: ports.isCurrent,
    readCounter: () => ports.canTrade?.() === true ? barn.observe() : null,
    readSupplyCycle: () => Math.min(barn.citizen.readCompletedCycles() ?? 0, saltwindDeliveryLots),
  }, { label, placementReference: placement.request.evidence, terms: {
    ...redwashTerms, itemId: 'artifice:material:threshed-grain', catalogRevision, valuationRevision,
    stockPolicyRevision, stockCapacity: saltwindDeliveryLots, stock: 0,
    merchantId: barn.canonicalId, placementVersion: barn.sourceVersion,
  } });
}
