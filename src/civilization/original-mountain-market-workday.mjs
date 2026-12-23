import { deliveryStockForPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { originalStallMerchantId, switchbackCliffOreStall } from './market-stall-identity.mjs';
import { switchbackCliffOreWare, switchbackCliffWoolWare, switchbackMountainProvisionsWare } from './original-shop-wares.mjs';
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

// Each eligible stall has its own original fixtures and its own grounded frontage.
function neighboringStall(ware, x, z) {
  const original = switchbackCliffOreWorkday;
  const stall = ware.stall.name;
  const translate = ([u, y, v]) => [u + x, y, v + z];
  return Object.freeze({
    ...original,
    stall,
    key: 'switchback-' + stall + '-counter',
    displayName: ware.item.name + ' Vendor',
    registryGeneration: 'civ-mountain-switchback-' + stall + '-vendor',
    publicCell: translate(original.publicCell),
    route: original.route.map(translate),
    routeOffset: original.routeOffset.map(translate),
    fixtures: [
      ...original.fixtures.map(fixture => ({ ...fixture, at: translate(fixture.at) })),
      { at: translate([3, 2, 8]), asset: 'pack5:087', variant: 'stepped-market-tray', orientation: 2 },
    ],
    intents: {
      travel: ['walk-to-' + stall + '-counter', 'return-to-' + stall + '-supply'],
      rest: ['staff-' + stall + '-counter', 'attend-' + stall + '-supply'],
    },
  });
}

export const switchbackCliffWoolWorkday = neighboringStall(switchbackCliffWoolWare, 26, 0);
export const switchbackMountainProvisionsWorkday = neighboringStall(switchbackMountainProvisionsWare, 0, 18);
function siblingTerms(ware) {
  const delivery = deliveryStockForPolicy(ware.policy);
  return Object.freeze({
    ...redwashTerms, itemId: delivery.itemId, merchantId: delivery.merchantId,
    placementVersion: sourceVersion, catalogRevision: 'civ:switchback-' + ware.stall.name + ':wares-v1',
    valuationRevision: 'adventure:ad5:switchback-' + ware.stall.name + '-v1', stockPolicyRevision: ware.policy,
    stockCapacity: delivery.capacity, stock: 0,
    originalStall: Object.freeze({ buildingId: canonicalId, name: ware.stall.name }),
  });
}
export const switchbackCliffWoolTerms = siblingTerms(switchbackCliffWoolWare);
const switchbackMountainProvisionsTerms = siblingTerms(switchbackMountainProvisionsWare);

const marketOffers = new Map([
  [switchbackCliffOreWorkday, { label: 'Cliff Ore Counter', terms: switchbackCliffOreTerms }],
  [switchbackCliffWoolWorkday, { label: 'Cliff Wool Counter', terms: switchbackCliffWoolTerms, atomicFirstDelivery: true }],
  [switchbackMountainProvisionsWorkday, { label: 'Mountain Provisions Counter',
    terms: switchbackMountainProvisionsTerms, atomicFirstDelivery: true }],
]);

export async function openOriginalMountainMarketStaff(ports, receipts) {
  const contracts = [...marketOffers.keys()];
  const workplaces = await openVillageWorkplaces(ports, receipts, { biome: 'mountain', contracts });
  if (!ports.isCurrent()) return [];
  const offers = new Map(contracts.map(contract =>
    [receipts.scope.site + ':' + contract.key + ':' + contract.occupation, marketOffers.get(contract)]));
  return Promise.all(workplaces.map(async workplace => {
    const { citizen } = workplace;
    const offer = offers.get(citizen.id);
    const commerce = await openWorkdaySettlementCommerce(ports, receipts, workplace, offer);
    return Object.freeze({
      citizen, commerce,
      observe() {
        const counter = ports.canTrade?.() === true ? workplace.observe() : null;
        return counter && { ...counter, merchantId: offer.terms.merchantId };
      },
    });
  }));
}
