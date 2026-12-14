import { adoptSharedMerchantOffer, openSharedMerchantCommerce } from '../age-of-integration/private-roster-adoption.mjs';

export async function openStockSettlementCommerce(host, { label, terms, placementReference }) {
  host = { ...host, merchantId: terms.merchantId };
  let commerce = await openSharedMerchantCommerce(host);
  if (!host.isCurrent()) return null;
  let admission = null;

  async function adoptOffer() {
    const admitted = await adoptSharedMerchantOffer({ ...host, terms, placementReference });
    if (!admitted.ok || !host.isCurrent()) return null;
    commerce = await openSharedMerchantCommerce(host);
    if (commerce) await commerce.refresh();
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
