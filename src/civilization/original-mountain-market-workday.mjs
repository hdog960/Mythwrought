import { deliveryStockForPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { originalStallMerchantId, switchbackCliffOreStall } from './market-stall-identity.mjs';
import { switchbackCliffOreWare } from './original-shop-wares.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { openWorkdaySettlementCommerce } from './stock-settlement-commerce.mjs';

const { canonicalId, sourceVersion, name: stall } = switchbackCliffOreStall;

// The receiving proof uses the original grounded vendor course between the
// supply crate and the middle service counter of this exact north-facing stall.
export const switchbackCliffOreWorkday = Object.freeze({
  canonicalId, sourceVersion, stall, turns: 0, extents: { x: 35, z: 35 },
  key: 'switchback-cliff-ore-counter', building: 'Switchback Five-Trade Terrace',
  displayName: 'Cliff Ore Vendor', occupation: 'market-vendor', floor: 59,
  publicCell: [4, 2, 7], publicShift: 0,
  route: [[6, 2, 8], [5, 2, 7], [4, 2, 8]],
  // The two original diagonal shortcuts graze physical fixture corners.
  routeOffset: [[6.5, 2, 8.5], [6.375, 2, 8.25], [6.625, 2, 8], [5.5, 2, 7.5],
    [5.25, 2, 7.25], [5, 2, 7], [4.5, 2, 8.5]],
  fixtures: [
    { at: [4, 2, 9], asset: 'pack5:086', variant: 'ledger-service', orientation: 2 },
    { at: [5, 2, 8], numericId: 170, orientation: 0 },
  ],
  intents: {
    travel: ['walk-to-cliff-ore-counter', 'return-to-cliff-ore-supply'],
    rest: ['staff-cliff-ore-counter', 'attend-cliff-ore-supply'],
  },
});

const merchantId = originalStallMerchantId(canonicalId, sourceVersion, stall);
const { policy } = switchbackCliffOreWare;
const delivery = deliveryStockForPolicy(policy);
export const switchbackCliffOreTerms = Object.freeze({
  ...redwashTerms, itemId: delivery.itemId, merchantId,
  placementVersion: sourceVersion, catalogRevision: 'civ:switchback-cliff-ore:wares-v1',
  valuationRevision: 'adventure:ad5:switchback-cliff-ore-v1', stockPolicyRevision: policy,
  stockCapacity: delivery.capacity, stock: 0, originalStall: Object.freeze({ buildingId: canonicalId, name: stall }),
});

export async function openOriginalMountainMarketStaff(ports, receipts) {
  const [workplace] = await openVillageWorkplaces(ports, receipts,
    { biome: 'mountain', contracts: [switchbackCliffOreWorkday] });
  if (!workplace || !ports.isCurrent()) return null;
  const commerce = await openWorkdaySettlementCommerce(ports, receipts, workplace,
    { label: 'Cliff Ore Counter', terms: switchbackCliffOreTerms });
  return Object.freeze({
    citizen: workplace.citizen, commerce,
    observe() {
      const counter = ports.canTrade?.() === true ? workplace.observe() : null;
      return counter && { ...counter, merchantId };
    },
  });
}
