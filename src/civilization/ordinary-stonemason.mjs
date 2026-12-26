import { deliveryStockForPolicy, lastDeliveryCycle } from '../age-of-discovery/commerce-settlement.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { readCommittedVillagePlots, thresholdStreet } from './ordinary-reviewed-general-store.mjs';
import { stonemasonForPlot } from './original-stonemasons.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';
import { openStockSettlementCommerce } from './stock-settlement-commerce.mjs';

export { stonemasonForPlot };

const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value)))), byte => byte.toString(16).padStart(2, '0')).join('');

export function stonemasonStreet(world, scope, plot, roads) {
  const row = stonemasonForPlot(plot);
  return Boolean(row) && thresholdStreet(world, scope, plot, roads, row.gate, 'south');
}

export async function openStonemason(ports, receipts, { roads, catalog }) {
  const world = ports.getWorld(), present = () => ports.isCurrent() && ports.getWorld() === world;
  const plots = readCommittedVillagePlots(world, receipts, present, 'town');
  const matches = plots?.filter(stonemasonForPlot);
  if (matches?.length !== 1) return null;
  const [plot] = matches, row = stonemasonForPlot(plot), entry = catalog?.get(row.canonicalId);
  const supply = deliveryStockForPolicy(row.stockPolicyRevision);
  if (supply?.canonicalId !== row.canonicalId || entry?.canonicalId !== row.canonicalId ||
      entry.category !== row.occupation || entry.sourceVersion !== row.sourceVersion ||
      entry.biome !== row.biome || !entry.settlements?.includes('town') ||
      !plots.every(p => p.canonicalId.split(':')[2] === row.biome) ||
      !entry.placement || await digest(entry.placement) !== row.placementContractSha256 || !present()) return null;

  const { scope, placement } = receipts;
  const revision = createMobSourceRevision(world);
  let checked, connected;
  const isCurrent = () => {
    if (!present()) return false;
    const before = revision();
    if (before !== checked) {
      connected = stonemasonStreet(world, scope, plot, roads);
      checked = before;
    }
    return connected && checked === revision();
  };
  if (!isCurrent()) return null;
  const [worker] = await openVillageWorkplaces({ ...ports, isCurrent }, receipts, { biome: row.biome, contracts: [row] });
  if (!worker || !isCurrent()) return null;

  // Inventory capacity counts pieces. The finite supply is measured in recipe lots.
  const readSupplyCycle = () => Math.min(worker.citizen.readCompletedCycles() ?? 0, lastDeliveryCycle(supply));
  const venue = await openStockSettlementCommerce({
    indexedDB: mountainV8DatabaseFactory(ports.indexedDB), scope: combinedVillagePlacementScope(scope),
    seed: scope.seed, isCurrent, readSupplyCycle,
    readCounter: () => ports.canTrade?.() === true && readSupplyCycle() > 0 ? worker.observe() : null,
  }, {
    label: row.building, placementReference: placement.request.evidence,
    terms: {
      ...redwashTerms, itemId: supply.itemId, merchantId: row.canonicalId, placementVersion: row.sourceVersion,
      catalogRevision: 'civ:' + row.key + ':wares-v1', valuationRevision: 'adventure:ad5:' + row.key + '-v1',
      stockPolicyRevision: row.stockPolicyRevision, stockCapacity: supply.capacity, stock: 0,
    },
  });
  if (!venue || !isCurrent()) return null;
  // A workshop floor can stream in separately from the worker's body.
  const citizen = Object.freeze({ ...worker.citizen, waitForResidentFloor: true });
  return { ...worker, citizen, venue };
}
