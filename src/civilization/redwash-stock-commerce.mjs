import { redwashStockPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { adoptSharedMerchantOffer, openSharedMerchantCommerce } from '../age-of-integration/private-roster-adoption.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { readRedwashWorkday } from './redwash-citizen.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';

// The original Dry Twig is the provision house's first stock item. The quote
// uses the established AD5 denomination and spread from the stocked city.
const redwashTerms = Object.freeze({
  itemId: 'artifice:material:dry-twig',
  currencyRef: 'adventure:coin',
  currencyLabel: 'coins',
  catalogRevision: 'civ:redwash:wares-v1',
  valuationRevision: 'adventure:ad5:redwash-v1',
  stockPolicyRevision: redwashStockPolicy,
  stockCapacity: 10,
  stock: 8,
  items: 0,
  playerFunds: 1000,
  merchantFunds: 1000,
  baseUnits: 100,
  regionBps: 10000,
  rarityBps: 10000,
  conditionBps: 10000,
});

export async function openRedwashStockCommerce({ indexedDB, readCounter, readSupplyCycle, isCurrent }, { scope, placement }) {
  const workday = readRedwashWorkday(placement, { worldId: 'world:' + scope.seed, profileId: scope.generator });
  if (!workday || !isCurrent()) return null;
  const host = { indexedDB: mountainV8DatabaseFactory(indexedDB), scope: combinedVillagePlacementScope(scope),
    seed: scope.seed, readCounter, readSupplyCycle, isCurrent };
  const { service: merchantId, sourceVersion: placementVersion } = workday.placement;
  const terms = { ...redwashTerms, merchantId, placementVersion };
  let commerce = await openSharedMerchantCommerce(host);
  if (!isCurrent()) return null;

  async function openCommerce() {
    if (commerce) return commerce;
    if (!isCurrent() || !readCounter()) return null;
    const admission = await adoptSharedMerchantOffer({ ...host, terms, placementReference: workday.reference });
    if (!admission.ok || !isCurrent()) return null;
    commerce = await openSharedMerchantCommerce(host);
    return commerce;
  }

  return Object.freeze({ label: 'Redwash', get commerce() { return commerce; }, openCommerce,
    isTradeAvailable: () => isCurrent() && (commerce?.isAvailable() ?? Boolean(readCounter())) });
}
