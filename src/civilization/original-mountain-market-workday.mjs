import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { originalStallMerchantId } from './market-stall-identity.mjs';

const canonicalId = 'r2:market-square:mountain:medium:01';
const sourceVersion = 'e0cab7bbb2e597132777d6a1ff1d398503c0331f5156247aeab0d6c8a996b8e5';
const stall = 'cliff-ore';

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

export async function openOriginalMountainMarketStaff(ports, receipts) {
  const [workplace] = await openVillageWorkplaces(ports, receipts,
    { biome: 'mountain', contracts: [switchbackCliffOreWorkday] });
  if (!workplace || !ports.isCurrent()) return null;
  const merchantId = originalStallMerchantId(canonicalId, sourceVersion, stall);
  return Object.freeze({
    citizen: workplace.citizen,
    observe() {
      const counter = ports.canTrade?.() === true ? workplace.observe() : null;
      return counter && { ...counter, merchantId };
    },
  });
}
