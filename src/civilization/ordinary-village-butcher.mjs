import { deliveryStockForPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { northThresholdStreet, readCommittedVillagePlots } from './ordinary-reviewed-general-store.mjs';
import { villageButcherForPlot } from './original-village-butchers.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { openWorkdaySettlementCommerce } from './stock-settlement-commerce.mjs';

export { villageButcherForPlot };

const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value)))), byte => byte.toString(16).padStart(2, '0')).join('');
/** The registered row's own north threshold, still joined to the live paved street. */
export const villageButcherStreet = (world, scope, plot, roads) => {
  const row = villageButcherForPlot(plot);
  return Boolean(row) && northThresholdStreet(world, scope, plot, roads, row.publicCourse[0]);
};

/** Open the exact placed butcher's workday and its approved stock. Committed receipts and the live street stay required. */
export async function openVillageButcher(ports, receipts, { roads, catalog }) {
  const world = ports.getWorld(), present = () => ports.isCurrent() && ports.getWorld() === world;
  const plots = readCommittedVillagePlots(world, receipts, present), matches = plots?.filter(villageButcherForPlot) ?? [];
  if (matches.length !== 1) return null;
  const [plot] = matches, row = villageButcherForPlot(plot), entry = catalog?.get(row.canonicalId);
  if (!plots.every(({ canonicalId }) => canonicalId.split(':')[2] === row.biome) || entry?.category !== 'butcher' ||
      entry.sourceVersion !== row.sourceVersion || entry.biome !== row.biome || !entry.settlements?.includes('village') ||
      await digest(entry.placement) !== row.placementContractSha256 || !present()) return null;
  const revision = createMobSourceRevision(world), readStreet = () => villageButcherStreet(world, receipts.scope, plot, roads);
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
