import { deliveryStockForPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { pairedReviewedStoreStreet } from './paired-reviewed-store-street.mjs';
import { readCommittedVillagePlots } from './ordinary-reviewed-general-store.mjs';
import { villageBakeryForPlot } from './original-village-bakeries.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { openWorkdaySettlementCommerce } from './stock-settlement-commerce.mjs';

export { villageBakeryForPlot };

const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value)))), byte => byte.toString(16).padStart(2, '0')).join('');
/** Both recessed entrances must still reach the live paved street. */
export const villageBakeryStreet = (world, scope, plot, roads) => {
  const row = villageBakeryForPlot(plot);
  return Boolean(row) && pairedReviewedStoreStreet(world, scope, plot, roads, row);
};

/** Open the exact placed bakery's workday and its approved stock. Committed receipts and the live street stay required. */
export async function openVillageBakery(ports, receipts, { roads, catalog }) {
  const world = ports.getWorld(), present = () => ports.isCurrent() && ports.getWorld() === world;
  const plots = readCommittedVillagePlots(world, receipts, present), matches = plots?.filter(villageBakeryForPlot) ?? [];
  if (matches.length !== 1) return null;
  const [plot] = matches, row = villageBakeryForPlot(plot), entry = catalog?.get(row.canonicalId);
  if (!plots.every(({ canonicalId }) => canonicalId.split(':')[2] === row.biome) || entry?.category !== 'bakery' ||
      entry.canonicalId !== row.canonicalId || entry.size !== row.canonicalId.split(':')[3] ||
      entry.sourceVersion !== row.sourceVersion || entry.biome !== row.biome || !entry.settlements?.includes('village') ||
      await digest(entry.placement) !== row.placementContractSha256 || !present()) return null;
  const revision = createMobSourceRevision(world), readStreet = () => villageBakeryStreet(world, receipts.scope, plot, roads);
  let checked = revision(), street = readStreet();
  if (!street) return null;
  const isCurrent = () => {
    if (!present()) return false;
    const before = revision();
    if (before !== checked) { street = readStreet(); checked = before; }
    return street && revision() === checked;
  };
  const [worker] = await openVillageWorkplaces({ ...ports, isCurrent }, receipts, { biome: row.biome, contracts: [row] });
  const terms = villageBakeryTerms(row);
  if (!worker || !isCurrent() || !terms) return null;
  const venue = await openWorkdaySettlementCommerce({ ...ports, isCurrent }, receipts, worker, { label: row.building, terms });
  return venue ? { ...worker, venue } : null;
}

export function villageBakeryTerms(row) {
  const delivery = deliveryStockForPolicy(row.stockPolicyRevision);
  if (delivery?.canonicalId !== row.canonicalId || delivery.itemId !== 'artifice:material:bread' ||
      delivery.capacity !== 8 || !delivery.recurringLot) return null;
  return {
    ...redwashTerms, itemId: delivery.itemId, merchantId: row.canonicalId, placementVersion: row.sourceVersion,
    catalogRevision: 'civ:' + row.key + ':wares-v1', valuationRevision: 'adventure:ad5:' + row.key + '-v1',
    stockPolicyRevision: row.stockPolicyRevision, stockCapacity: delivery.capacity, stock: 0,
  };
}
