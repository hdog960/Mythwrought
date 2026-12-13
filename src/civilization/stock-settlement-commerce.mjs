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
