import { deliveryStockForPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK } from '../voxel.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { originalShopWares } from './original-shop-wares.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';
import { openStockSettlementCommerce } from './stock-settlement-commerce.mjs';

const wares = new Map(originalShopWares.map(ware => [ware.canonicalId, ware]));

// Original room routes and public counter stances verified at both native City placements.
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
];

export async function openOriginalDesertShops(ports, receipts) {
  const workplaces = await openVillageWorkplaces(ports, receipts, { biome: 'desert', contracts: originalDesertShopWorkplaces });
  const { scope, placement } = receipts;
  const shops = await Promise.all(workplaces.map(async workplace => {
    const ware = wares.get(workplace.canonicalId);
    const delivery = deliveryStockForPolicy(ware.policy);
    const readSupplyCycle = () => Math.min(workplace.citizen.readCompletedCycles() ?? 0, delivery.capacity);
    const contract = originalDesertShopWorkplaces.find(row => row.canonicalId === workplace.canonicalId);
    const commerce = await openStockSettlementCommerce({
      indexedDB: mountainV8DatabaseFactory(ports.indexedDB), scope: combinedVillagePlacementScope(scope), seed: scope.seed,
      isCurrent: ports.isCurrent, readSupplyCycle,
      readCounter: () => ports.canTrade?.() === true && readSupplyCycle() > 0 ? workplace.observe() : null,
    }, { label: contract.building, placementReference: placement.request.evidence, terms: {
      ...redwashTerms, itemId: delivery.itemId, merchantId: workplace.canonicalId, placementVersion: workplace.sourceVersion,
      catalogRevision: 'civ:' + contract.key + ':wares-v1', valuationRevision: 'adventure:ad5:' + contract.key + '-v1',
      stockPolicyRevision: ware.policy, stockCapacity: delivery.capacity, stock: 0,
    } });
    return commerce ? { ...workplace, commerce } : null;
  }));
  return shops.filter(Boolean);
}
