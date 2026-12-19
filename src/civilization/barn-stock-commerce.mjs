import { barnProductionForStockPolicy, saltwindGrainStockPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { openWorkdaySettlementCommerce } from './stock-settlement-commerce.mjs';

export function openBarnStockCommerce(ports, receipts, barn, {
  label, catalogRevision, valuationRevision, stockPolicyRevision = saltwindGrainStockPolicy,
}) {
  const production = barnProductionForStockPolicy(stockPolicyRevision);
  if (production?.canonicalId !== barn.canonicalId) return null;
  return openWorkdaySettlementCommerce(ports, receipts, barn, { label, terms: {
    ...redwashTerms, itemId: production.itemId, catalogRevision, valuationRevision,
    stockPolicyRevision, stockCapacity: production.capacity, stock: 0,
    merchantId: barn.canonicalId, placementVersion: barn.sourceVersion,
  } });
}
