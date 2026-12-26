import { deliveryStockForPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { adoptAndOpenSharedMerchantCommerce, openSharedMerchantCommerce } from '../age-of-integration/private-roster-adoption.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';

/** A placed workplace offers its registered stock only after a real delivery. */
export function openWorkdaySettlementCommerce(ports, { scope, placement }, workplace, { label, terms, atomicFirstDelivery = false }) {
  const production = deliveryStockForPolicy(terms.stockPolicyRevision);
  const readSupplyCycle = () => production?.dailyTopUp || production?.recurringLot ? workplace.citizen.readCompletedCycles() ?? 0 :
    Math.min(workplace.citizen.readCompletedCycles() ?? 0, terms.stockCapacity);
  return openStockSettlementCommerce({
    indexedDB: mountainV8DatabaseFactory(ports.indexedDB), scope: combinedVillagePlacementScope(scope), seed: scope.seed,
    isCurrent: ports.isCurrent, readSupplyCycle,
    readCounter: () => ports.canTrade?.() === true && readSupplyCycle() > 0 ? workplace.observe() : null,
  }, { label, terms, placementReference: placement.request.evidence, atomicFirstDelivery });
}

export async function openStockSettlementCommerce(host, { label, terms, placementReference, atomicFirstDelivery = false }) {
  host = { ...host, merchantId: terms.merchantId };
  let commerce = await openSharedMerchantCommerce(host, { useCommittedSnapshot: atomicFirstDelivery });
  if (!host.isCurrent()) return null;
  let admission = null;

  async function adoptOffer() {
    commerce = await adoptAndOpenSharedMerchantCommerce(host, { terms, placementReference, atomicFirstDelivery });
    return commerce;
  }

  function openCommerce() {
    if (commerce) return Promise.resolve(commerce);
    if (!host.isCurrent() || !host.readCounter()) return Promise.resolve(null);
    return admission ??= adoptOffer().finally(() => { admission = null; });
  }

  return Object.freeze({ label, get commerce() { return commerce; }, openCommerce,
    isTradeAvailable: () => host.isCurrent() && (commerce?.isAvailable() ?? Boolean(host.readCounter())) });
}

/** Route the stock commerce panel to the physically available counter. */
export function routeStockSettlementVenues(venues) {
  const available = () => venues.find(venue => venue.isTradeAvailable());
  let lastVenue;
  return {
    get commerce() { return (available() ?? lastVenue ?? venues.find(venue => venue.commerce))?.commerce; },
    get commerceLabel() {
      const venue = lastVenue ?? available();
      return venue?.label ?? venue?.commerceLabel;
    },
    isTradeAvailable: () => Boolean(available()),
    openCommerce: venues.length ? () => {
      const venue = available();
      if (!venue) return null;
      lastVenue = venue;
      return venue.openCommerce();
    } : undefined,
  };
}
