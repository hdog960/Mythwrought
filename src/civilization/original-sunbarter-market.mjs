import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { BLOCK } from '../voxel.mjs';

const canonicalId = 'r2:market-square:desert:large:03';
const sourceVersion = '13aaea4fa2acf070720c84cdbad9f95ea3ecc95bbdf93cfc126329a8179875e2';
const source = Object.freeze({
  canonicalId, sourceVersion, turns: 1, extents: { x: 45, z: 39 }, floor: BLOCK.WOOD,
  building: 'Sunbarter Caravan Bazaar', occupation: 'market-vendor', publicShift: 0,
  intents: {
    travel: ['walk-to-market-counter', 'return-to-market-display'],
    rest: ['staff-market-counter', 'attend-market-display'],
  },
});

// The exact original City stage checked both fixture pairs and both complete
// public and resident routes against the stock workplace owner. Separate
// registry generations let both original vendors keep their own receipts.
export const sunbarterMarketWorkdays = Object.freeze([
  Object.freeze({
    ...source, key: 'sunbarter-western-stalls', registryGeneration: 'civ-desert-sunbarter-western-vendor',
    stall: 'Western shaded stalls', displayName: 'Sunbarter Western Vendor',
    publicCell: [12, 2, 19],
    route: [
      [6, 2, 23], [7, 2, 23], [8, 2, 23], [9, 2, 22], [9, 2, 21],
      [9, 2, 20], [10, 2, 19], [11, 2, 18], [11, 2, 17], [12, 2, 17],
    ],
    fixtures: [
      { at: [12, 2, 18], asset: 'pack5:086', orientation: 0, variant: 'ledger-service' },
      { at: [6, 2, 22], asset: 'pack5:087', orientation: 0, variant: 'stepped-market-tray' },
    ],
  }),
  Object.freeze({
    ...source, key: 'sunbarter-eastern-stalls', registryGeneration: 'civ-desert-sunbarter-eastern-vendor',
    stall: 'Eastern shaded stalls', displayName: 'Sunbarter Eastern Vendor',
    publicCell: [32, 2, 17],
    route: [
      [37, 2, 20], [36, 2, 20], [35, 2, 20], [34, 2, 20], [33, 2, 19],
      [32, 2, 18], [31, 2, 17], [31, 2, 16], [31, 2, 15], [32, 2, 15],
    ],
    fixtures: [
      { at: [32, 2, 16], asset: 'pack5:086', orientation: 0, variant: 'ledger-service' },
      { at: [37, 2, 19], asset: 'pack5:087', orientation: 0, variant: 'stepped-market-tray' },
    ],
  }),
]);

export function hasOriginalSunbarterMarket(plot) {
  return plot.canonicalId === canonicalId && plot.sourceVersion === sourceVersion && plot.turns === source.turns;
}

export function openOriginalSunbarterMarketStaff(ports, receipts) {
  return openVillageWorkplaces(ports, receipts, { biome: 'desert', contracts: sunbarterMarketWorkdays });
}
