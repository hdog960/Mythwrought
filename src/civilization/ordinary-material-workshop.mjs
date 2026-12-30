import { deliveryStockForPolicy, lastDeliveryCycle } from '../age-of-discovery/commerce-settlement.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { readCommittedVillagePlots, thresholdStreet } from './ordinary-reviewed-general-store.mjs';
import { materialWorkshopForPlot } from './original-material-workshops.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';
import { openStockSettlementCommerce } from './stock-settlement-commerce.mjs';

export { materialWorkshopForPlot };

const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value)))), byte => byte.toString(16).padStart(2, '0')).join('');

export function materialWorkshopStreet(world, scope, plot, roads) {
  const row = materialWorkshopForPlot(plot);
  return Boolean(row) && thresholdStreet(world, scope, plot, roads, row.gate, 'south');
}

// Attach each category independently so both can serve the same settlement.
export async function openMaterialWorkshop(ports, receipts, { roads, catalog }, occupation) {
  const { scope, placement } = receipts, world = ports.getWorld();
  const present = () => ports.isCurrent() && ports.getWorld() === world;
  const classification = settlementClassForSite(scope.site);
  const plots = readCommittedVillagePlots(world, receipts, present, classification);
  const matches = plots?.filter(plot => materialWorkshopForPlot(plot)?.occupation === occupation);
  if (matches?.length !== 1) return null;
  const [plot] = matches, row = materialWorkshopForPlot(plot), entry = catalog?.get(row.canonicalId);
  if (row.classification !== classification || entry?.canonicalId !== row.canonicalId || entry.sourceVersion !== row.sourceVersion ||
      entry.category !== occupation || entry.biome !== row.biome || entry.size !== row.size ||
      !entry.settlements?.includes(row.classification) || !entry.placement ||
      !plots.every(p => p.canonicalId.split(':')[2] === row.biome) ||
      await digest(entry.placement) !== row.placementContractSha256 || !present()) return null;

  const revision = createMobSourceRevision(world), readStreet = () => materialWorkshopStreet(world, scope, plot, roads);
  let checked = revision(), street = readStreet();
  const isCurrent = () => {
    if (!present()) return false;
    const before = revision();
    if (checked !== before) { street = readStreet(); checked = before; }
    return street && revision() === checked;
  };
  const production = deliveryStockForPolicy(row.stockPolicyRevision);
  if (!isCurrent() || production?.canonicalId !== row.canonicalId || !production.crafting) return null;
  const [worker] = await openVillageWorkplaces({ ...ports, isCurrent }, receipts, { biome: row.biome, contracts: [row] });
  if (!worker || !isCurrent()) return null;

  // Count finite recipe lots, not individual output items. Flakes come in pairs.
  const readSupplyCycle = () => Math.min(worker.citizen.readCompletedCycles() ?? 0, lastDeliveryCycle(production));
  const venue = await openStockSettlementCommerce({
    indexedDB: mountainV8DatabaseFactory(ports.indexedDB), scope: combinedVillagePlacementScope(scope), seed: scope.seed,
    isCurrent, readSupplyCycle,
    readCounter: () => ports.canTrade?.() === true && readSupplyCycle() > 0 ? worker.observe() : null,
  }, {
    label: row.building, placementReference: placement.request.evidence, atomicFirstDelivery: true,
    terms: {
      ...redwashTerms, itemId: production.itemId, merchantId: row.canonicalId, placementVersion: row.sourceVersion,
      catalogRevision: 'civ:' + row.key + ':wares-v1', valuationRevision: 'adventure:ad5:' + row.key + '-v1',
      stockPolicyRevision: row.stockPolicyRevision, stockCapacity: production.capacity, stock: 0,
    },
  });
  // A restored workshop worker can stand across the separate floor residency boundary.
  // Retain the stock route/grounding checks, waiting only for its own support section.
  const citizen = Object.freeze({ ...worker.citizen, waitForResidentFloor: true });
  return venue && isCurrent() ? { ...worker, citizen, venue } : null;
}
