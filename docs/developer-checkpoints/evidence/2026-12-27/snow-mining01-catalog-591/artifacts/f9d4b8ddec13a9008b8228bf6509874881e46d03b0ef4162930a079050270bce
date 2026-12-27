import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { settlementStageDigest } from './combined-settlement-region.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { northThresholdStreet, readCommittedVillagePlots } from './ordinary-reviewed-general-store.mjs';
import { villagePublicanForPlot } from './original-village-publicans.mjs';
import { saffroncupStockTerms } from './saffroncup-stock-terms.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';
import { openStockSettlementCommerce } from './stock-settlement-commerce.mjs';

export { villagePublicanForPlot };

export function villagePublicanStreet(world, scope, plot, roads) {
  const row = villagePublicanForPlot(plot);
  return Boolean(row) && northThresholdStreet(world, scope, plot, roads, row.door);
}

// The publican's approved offer stays intact. Its merchant and placement belong to this exact original.
export function villagePublicanTerms(plot) {
  const row = villagePublicanForPlot(plot);
  if (!row || row.occupation !== 'publican' ||
      row.stockPolicyRevision !== undefined && row.stockPolicyRevision !== saffroncupStockTerms.stockPolicyRevision) return null;
  return { ...saffroncupStockTerms, merchantId: row.canonicalId, placementVersion: row.sourceVersion };
}

export async function openVillagePublican(ports, receipts, { roads, catalog }) {
  const world = ports.getWorld(), present = () => ports.isCurrent() && ports.getWorld() === world;
  const classification = settlementClassForSite(receipts?.scope?.site);
  const plots = readCommittedVillagePlots(world, receipts, present, classification);
  const matches = plots?.filter(villagePublicanForPlot) ?? [];
  if (matches.length !== 1) return null;
  const [plot] = matches, row = villagePublicanForPlot(plot), terms = villagePublicanTerms(plot);
  const entry = catalog?.get(row.canonicalId);
  if (!terms || row.settlement !== classification || !plots.every(({ canonicalId }) => canonicalId.split(':')[2] === row.biome) ||
      entry?.category !== 'tavern' || entry.canonicalId !== row.canonicalId || entry.sourceVersion !== row.sourceVersion ||
      entry.biome !== row.biome || entry.size !== row.canonicalId.split(':')[3] || !entry.settlements?.includes(row.settlement) ||
      !entry.placement || await settlementStageDigest(JSON.stringify(entry.placement)) !== row.placementSha256 || !present()) return null;

  const revision = createMobSourceRevision(world), readStreet = () => villagePublicanStreet(world, receipts.scope, plot, roads);
  let checked = revision(), street = readStreet();
  const isCurrent = () => {
    if (!present()) return false;
    const before = revision();
    if (before !== checked) { street = readStreet(); checked = before; }
    return street && checked === revision();
  };
  if (!isCurrent()) return null;
  const contract = { ...row, stockPolicyRevision: terms.stockPolicyRevision };
  const [worker] = await openVillageWorkplaces({ ...ports, isCurrent }, receipts, { biome: row.biome, contracts: [contract] });
  if (!worker?.observe || !isCurrent()) return null;

  // Saffroncup starts with stock and replenishes from persisted cycles, without a finite delivery limit.
  const { scope, placement } = receipts;
  const venue = await openStockSettlementCommerce({
    indexedDB: mountainV8DatabaseFactory(ports.indexedDB), scope: combinedVillagePlacementScope(scope), seed: scope.seed,
    isCurrent, readSupplyCycle: () => worker.citizen.readCompletedCycles(),
    readCounter: () => ports.canTrade?.() === true ? worker.observe() : null,
  }, { label: row.building, terms, placementReference: placement.request.evidence });
  return venue && isCurrent() ? { ...worker, venue } : null;
}
