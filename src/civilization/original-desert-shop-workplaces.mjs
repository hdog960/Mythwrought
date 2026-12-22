import { deliveryStockForPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { BLOCK } from '../voxel.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { originalShopWares } from './original-shop-wares.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { openWorkdaySettlementCommerce } from './stock-settlement-commerce.mjs';

const wares = new Map(originalShopWares.map(ware => [ware.canonicalId, ware]));

// Original room routes and public counter stances verified at both native City placements.
export const sandhemWorkplace = Object.freeze({
  key: 'sandhem', canonicalId: 'r2:tailor:desert:large:03',
  sourceVersion: '0ed399b39aeb380e5cd52e238b23cfc087fb28879d9dde78e1a0d1619f510639',
  turns: 1, extents: { x: 46, z: 38 }, building: 'Sandhem Cloth Court',
  displayName: 'Tailor', occupation: 'tailor', appearance: 'aw:seed-trader',
  floor: BLOCK.WOOD, publicCell: [17, 2, 8], publicShift: 0,
  stockPolicyRevision: wares.get('r2:tailor:desert:large:03').policy,
  fixtures: [
    { asset: 'pack5:086', at: [17, 2, 7], orientation: 0, variant: 'ledger-service' },
    { asset: 'pack5:087', at: [29, 2, 9], orientation: 0, variant: 'stepped-market-tray' },
    { asset: 'pack4:059', at: [37, 2, 21], orientation: 0, numericId: 172 },
  ],
  // Authored cutting hall to the staff side of the ledger counter; exact
  // source-local course observed on a pinned native City archive.
  route: [
    [38, 2, 24], [37, 2, 24], [36, 2, 24], [35, 2, 24], [34, 2, 24],
    [34, 2, 23], [34, 2, 22], [34, 2, 21], [33, 2, 21], [32, 2, 21],
    [31, 2, 21], [30, 2, 21], [29, 2, 21], [28, 2, 21], [27, 2, 21],
    [26, 2, 21], [25, 2, 21], [24, 2, 21], [23, 2, 21], [22, 2, 21],
    [22, 2, 20], [22, 2, 19], [21, 2, 19], [21, 2, 18], [21, 2, 17],
    [21, 2, 16], [21, 2, 15], [21, 2, 14], [21, 2, 13], [21, 2, 12],
    [20, 2, 12], [19, 2, 12], [18, 2, 12], [18, 2, 11], [18, 2, 10],
    [18, 2, 9], [18, 2, 8], [18, 2, 7], [18, 2, 6], [17, 2, 6],
  ],
  intents: { travel: ['walk-to-tailor-counter', 'return-to-cutting-hall'],
    rest: ['staff-tailor-counter', 'prepare-finished-robes'] },
});


export function canOpenSandhemFromCatalog(catalog) {
  const row = catalog?.get(sandhemWorkplace.canonicalId);
  return row?.canonicalId === sandhemWorkplace.canonicalId && row.sourceVersion === sandhemWorkplace.sourceVersion &&
    row.biome === 'desert' && row.settlements?.includes('city') && row.placement?.orientations?.includes(1);
}

export const originalDesertShopWorkplaces = [
  {
    key: "ochreprint",
    canonicalId: "r2:bookshop:desert:medium:04",
    sourceVersion: "dbe37159a5fe73dd0833c60b169f5e7d680533f0f1a63fb29b6f3ad411f7be27",
    turns: 0,
    extents: {"x": 34, "z": 39},
    building: "Ochreprint Dogleg Bookshop",
    displayName: "Bookseller",
    occupation: "bookseller",
    appearance: "aw:root-archivist",
    floor: BLOCK.WOOD,
    publicCell: [8, 2, 7],
    publicShift: 0,
    stockPolicyRevision: wares.get("r2:bookshop:desert:medium:04").policy,
    fixtures: [
      {"asset": "pack5:086", "at": [8, 2, 6], "orientation": 0, "variant": "ledger-service"},
      {"asset": "pack5:084", "at": [11, 2, 18], "orientation": 0, "variant": "scholar-oak-stack"},
    ],
    route: [
      [21, 2, 33], [20, 2, 33], [19, 2, 33], [18, 2, 33], [17, 2, 33], [16, 2, 33],
      [15, 2, 33], [14, 2, 33], [13, 2, 33], [12, 2, 33], [12, 2, 32], [12, 2, 31],
      [12, 2, 30], [12, 2, 29], [12, 2, 28], [12, 2, 27], [12, 2, 26], [12, 2, 25],
      [12, 2, 24], [12, 2, 23], [12, 2, 22], [12, 2, 21], [12, 2, 20], [12, 2, 19],
      [12, 2, 18], [12, 2, 17], [11, 2, 17], [11, 2, 16], [11, 2, 15], [11, 2, 14],
      [11, 2, 13], [11, 2, 12], [10, 2, 12], [9, 2, 12], [9, 2, 11], [9, 2, 10],
      [9, 2, 9], [9, 2, 8], [9, 2, 7], [9, 2, 6], [9, 2, 5], [8, 2, 5],
    ],
    intents: {"travel": ["walk-to-sales-counter", "return-to-stockroom"], "rest": ["staff-bookshop-counter", "sort-travel-volumes"]},
  },
  {
    key: "ochrefacet",
    canonicalId: "r2:jeweler:desert:medium:04",
    sourceVersion: "06f39e12bcbcbdfbc50613758d4cf6001bdbec6f12ec7354ae4d7cd1454d3463",
    turns: 0,
    extents: {"x": 35, "z": 34},
    building: "Ochrefacet Dogleg Jewel House",
    displayName: "Jeweler",
    occupation: "jeweler",
    appearance: "aw:seed-trader",
    floor: BLOCK.WOOD,
    publicCell: [20, 2, 6],
    publicShift: 0,
    stockPolicyRevision: wares.get("r2:jeweler:desert:medium:04").policy,
    fixtures: [
      {"asset": "pack5:086", "at": [20, 2, 5], "orientation": 0, "variant": "ledger-service"},
      {"asset": "pack5:087", "at": [31, 2, 8], "orientation": 0, "variant": "stepped-market-tray"},
    ],
    route: [
      [16, 2, 28], [16, 2, 27], [16, 2, 26], [16, 2, 25], [16, 2, 24], [17, 2, 24],
      [17, 2, 23], [18, 2, 23], [19, 2, 23], [20, 2, 23], [20, 2, 22], [20, 2, 21],
      [21, 2, 21], [22, 2, 21], [23, 2, 21], [24, 2, 21], [25, 2, 21], [25, 2, 20],
      [25, 2, 19], [25, 2, 18], [25, 2, 17], [25, 2, 16], [25, 2, 15], [25, 2, 14],
      [25, 2, 13], [25, 2, 12], [25, 2, 11], [24, 2, 11], [23, 2, 11], [22, 2, 11],
      [21, 2, 11], [21, 2, 10], [21, 2, 9], [21, 2, 8], [21, 2, 7], [21, 2, 6],
      [21, 2, 5], [21, 2, 4], [20, 2, 4],
    ],
    intents: {"travel": ["walk-to-sales-counter", "return-to-stockroom"], "rest": ["staff-jewelry-counter", "inspect-finished-jewelry"]},
  },
  {
    key: 'duneleaf', canonicalId: 'r2:bookshop:desert:large:03',
    sourceVersion: '40b64ff1de62f7367694ce1d67c8e882ae63141bdcbe6beae4ab7de9b799df2c',
    turns: 2, extents: { x: 45, z: 37 }, building: 'Duneleaf Open Folio Bookshop',
    displayName: 'Bookseller', occupation: 'bookseller', appearance: 'aw:root-archivist',
    floor: BLOCK.WOOD, publicCell: [17, 2, 7], publicShift: 0,
    stockPolicyRevision: wares.get('r2:bookshop:desert:large:03').policy,
    fixtures: [
      { asset: 'pack5:086', at: [17, 2, 6], orientation: 0, variant: 'ledger-service' },
      { asset: 'pack5:084', at: [4, 2, 18], orientation: 0, variant: 'scholar-oak-stack' },
      { asset: 'pack5:084', at: [24, 2, 33], orientation: 0, variant: 'scholar-oak-stack' },
    ],
    route: [
      [20, 2, 31], [19, 2, 31], [19, 2, 30], [19, 2, 29], [19, 2, 28], [19, 2, 27],
      [19, 2, 26], [19, 2, 25], [20, 2, 25], [20, 2, 24], [20, 2, 23], [20, 2, 22],
      [20, 2, 21], [20, 2, 20], [20, 2, 19], [20, 2, 18], [20, 2, 17], [20, 2, 16],
      [20, 2, 15], [20, 2, 14], [20, 2, 13], [20, 2, 12], [19, 2, 12], [18, 2, 12],
      [18, 2, 11], [18, 2, 10], [18, 2, 9], [18, 2, 8], [18, 2, 7], [18, 2, 6], [18, 2, 5], [17, 2, 5],
    ],
    intents: { travel: ['walk-to-sales-counter', 'return-to-stockroom'],
      rest: ['staff-bookshop-counter', 'bind-original-folios'] },
  },
  {
    key: 'brassscarab', canonicalId: 'r2:jeweler:desert:large:03',
    sourceVersion: '938d47d21100f8ba1a9ae14271ba0524a11e4680e241ec2cd29cb812cb64f8e4',
    turns: 1, extents: { x: 42, z: 37 }, building: 'Brassscarab Twin Court Jeweler',
    displayName: 'Jeweler', occupation: 'jeweler', appearance: 'aw:seed-trader',
    floor: BLOCK.WOOD, publicCell: [14, 2, 7], publicShift: 0,
    stockPolicyRevision: wares.get('r2:jeweler:desert:large:03').policy,
    fixtures: [
      { asset: 'pack5:086', at: [14, 2, 6], orientation: 0, variant: 'ledger-service' },
      { asset: 'pack5:087', at: [20, 2, 5], orientation: 0, variant: 'stepped-market-tray' },
      { asset: 'pack5:086', at: [32, 2, 27], orientation: 0, variant: 'ledger-service' },
    ],
    route: [
      [9, 2, 21], [10, 2, 21], [11, 2, 21], [12, 2, 21], [13, 2, 21], [14, 2, 21],
      [15, 2, 21], [16, 2, 21], [17, 2, 21], [17, 2, 20], [17, 2, 19], [17, 2, 18],
      [17, 2, 17], [18, 2, 17], [18, 2, 16], [18, 2, 15], [18, 2, 14], [18, 2, 13],
      [18, 2, 12], [17, 2, 12], [16, 2, 12], [15, 2, 12], [15, 2, 11], [15, 2, 10],
      [15, 2, 9], [15, 2, 8], [15, 2, 7], [15, 2, 6], [15, 2, 5], [14, 2, 5],
    ],
    intents: { travel: ['walk-to-sales-counter', 'return-to-stockroom'],
      rest: ['staff-jewelry-counter', 'polish-original-jewelry'] },
  },
  {
    key: 'carmineford', canonicalId: 'r2:butcher:desert:large:03',
    sourceVersion: '730ac0b052b4630f7c01a33c1f29d7a7fbaf5505c29399a89a89ce7e1dbad8aa',
    turns: 1, extents: { x: 45, z: 39 }, building: 'Carmineford Provision Courtyard',
    displayName: 'Butcher', occupation: 'butcher', appearance: 'aw:seed-trader',
    floor: BLOCK.WOOD, publicCell: [8, 2, 7], publicShift: 0,
    stockPolicyRevision: wares.get('r2:butcher:desert:large:03').policy,
    fixtures: [
      { asset: 'pack5:086', at: [8, 2, 6], orientation: 0, variant: 'ledger-service' },
      { asset: 'pack5:087', at: [15, 2, 6], orientation: 0, variant: 'stepped-market-tray' },
      { asset: 'pack5:086', at: [36, 2, 24], orientation: 0, variant: 'ledger-service' },
      { asset: 'pack5:087', at: [29, 2, 25], orientation: 0, variant: 'stepped-market-tray' },
    ],
    route: [
      [26, 2, 20], [25, 2, 20], [24, 2, 20], [23, 2, 20], [23, 2, 19], [22, 2, 19],
      [21, 2, 19], [20, 2, 19], [19, 2, 19], [18, 2, 19], [18, 2, 18], [17, 2, 18],
      [16, 2, 18], [15, 2, 18], [14, 2, 18], [13, 2, 18], [13, 2, 17], [13, 2, 16],
      [12, 2, 16], [11, 2, 16], [10, 2, 16], [10, 2, 15], [10, 2, 14], [10, 2, 13],
      [10, 2, 12], [10, 2, 11], [10, 2, 10], [10, 2, 9], [10, 2, 8], [9, 2, 8],
      [9, 2, 7], [9, 2, 6], [9, 2, 5], [8, 2, 5],
    ],
    intents: { travel: ['walk-to-provisioning-counter', 'return-to-preparation-hall'],
      rest: ['staff-provisioning-counter', 'prepare-provision-cuts'] },
  },
];

export async function openOriginalDesertShops(ports, receipts, { catalog } = {}) {
  const contracts = canOpenSandhemFromCatalog(catalog) ? [...originalDesertShopWorkplaces, sandhemWorkplace] : originalDesertShopWorkplaces;
  const workplaces = await openVillageWorkplaces(ports, receipts, { biome: 'desert', contracts });
  const shops = await Promise.all(workplaces.map(async workplace => {
    const ware = wares.get(workplace.canonicalId);
    const delivery = deliveryStockForPolicy(ware.policy);
    const contract = contracts.find(row => row.canonicalId === workplace.canonicalId);
    const commerce = await openWorkdaySettlementCommerce(ports, receipts, workplace, { label: contract.building, terms: {
      ...redwashTerms, itemId: delivery.itemId, merchantId: workplace.canonicalId, placementVersion: workplace.sourceVersion,
      catalogRevision: 'civ:' + contract.key + ':wares-v1', valuationRevision: 'adventure:ad5:' + contract.key + '-v1',
      stockPolicyRevision: ware.policy, stockCapacity: delivery.capacity, stock: 0,
    } });
    return commerce ? { ...workplace, commerce } : null;
  }));
  return shops.filter(Boolean);
}
