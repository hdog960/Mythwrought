import { deliveryStockForPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { readCommittedVillagePlots, thresholdStreet } from './ordinary-reviewed-general-store.mjs';
import { villageLumberyardForPlot } from './original-village-lumberyards.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { openWorkdaySettlementCommerce } from './stock-settlement-commerce.mjs';

export { villageLumberyardForPlot };

const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value)))), byte => byte.toString(16).padStart(2, '0')).join('');
/** The registered yard's own south gate, still joined to the live paved street. */
export const villageLumberyardStreet = (world, scope, plot, roads) => {
  const row = villageLumberyardForPlot(plot);
  return Boolean(row) && thresholdStreet(world, scope, plot, roads, row.gate, 'south');
};

/** Open the exact placed yard's workday and its approved slats. Committed receipts and the live street stay required. */
export async function openVillageLumberyard(ports, receipts, { roads, catalog }) {
  const world = ports.getWorld(), present = () => ports.isCurrent() && ports.getWorld() === world;
  // Each yard opens only in the settlement class its row names: small and medium in Villages, large in Towns.
  const classification = settlementClassForSite(receipts?.scope?.site), plots = readCommittedVillagePlots(world, receipts, present, classification),
    matches = plots?.filter(plot => villageLumberyardForPlot(plot)?.classification === classification) ?? [];
  if (matches.length !== 1) return null;
  const [plot] = matches, row = villageLumberyardForPlot(plot), entry = catalog?.get(row.canonicalId);
  if (!plots.every(({ canonicalId }) => canonicalId.split(':')[2] === row.biome) || entry?.category !== 'lumberyard' ||
      entry.sourceVersion !== row.sourceVersion || entry.biome !== row.biome || !entry.settlements?.includes(classification) ||
      await digest(entry.placement) !== row.placementContractSha256 || !present()) return null;
  const revision = createMobSourceRevision(world), readStreet = () => villageLumberyardStreet(world, receipts.scope, plot, roads);
  let checked = revision(), street = readStreet();
  if (!street) return null;
  const isCurrent = () => {
    if (!present()) return false;
    const before = revision();
    if (before !== checked) { street = readStreet(); checked = before; }
    return street && revision() === checked;
  };
  const [worker] = await openVillageWorkplaces({ ...ports, isCurrent }, receipts, { biome: row.biome, contracts: [row] });
  const delivery = deliveryStockForPolicy(row.stockPolicyRevision);
  if (!worker || !isCurrent() || delivery?.canonicalId !== row.canonicalId) return null;
  const venue = await openWorkdaySettlementCommerce({ ...ports, isCurrent }, receipts, worker, { label: row.building, terms: {
    ...redwashTerms, itemId: delivery.itemId, merchantId: row.canonicalId, placementVersion: row.sourceVersion,
    catalogRevision: 'civ:' + row.key + ':wares-v1', valuationRevision: 'adventure:ad5:' + row.key + '-v1',
    stockPolicyRevision: row.stockPolicyRevision, stockCapacity: delivery.capacity, stock: 0,
  } });
  return venue ? { ...worker, venue } : null;
}
