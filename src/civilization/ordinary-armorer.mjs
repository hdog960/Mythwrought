import { PAIRED_STONE_SLAB } from '../block-packs/pack-1/stone-shapes.mjs';
import { deliveryStockForPolicy, lastDeliveryCycle } from '../age-of-discovery/commerce-settlement.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { readCommittedVillagePlots, thresholdStreet } from './ordinary-reviewed-general-store.mjs';
import { armorerForPlot } from './original-armorers.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';
import { openStockSettlementCommerce } from './stock-settlement-commerce.mjs';

export { armorerForPlot };

const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value)))), byte => byte.toString(16).padStart(2, '0')).join('');

export function armorerStreet(world, scope, plot, roads) {
  const row = armorerForPlot(plot);
  return Boolean(row) && thresholdStreet(world, scope, plot, roads, row.gate, 'south');
}

// A paired stone slab must still be anchored to the original brick. The
// workplace reader also checks the two fixtures, all four base cells and every
// lower-slab route point using the same source, placement and world revision.
function armorerSupports(world, plot, row) {
  const at = local => local.map((n, i) => n + plot.origin[i]);
  if (!row.stockAsset) return row.fixtures.every(fixture => {
    const [x, y, z] = at(fixture.at);
    return world.get(x, y - 1, z) === row.floor && world.getPack2State?.(x, y - 1, z)?.id === row.floor;
  });
  return [row.anvil, row.stock].every(local => {
    const [x, y, z] = at(local);
    const slab = world.manual14Layer?.get([x, y - 1, z]);
    const brick = world.manual14Layer?.get([x, y - 2, z]);
    return slab?.asset === 'pack1:007' && slab.variant === PAIRED_STONE_SLAB &&
      slab.supportAt?.join() === [x, y - 2, z].join() && brick?.asset === 'pack1:002';
  });
}

export async function openArmorer(ports, receipts, { roads, catalog }) {
  const world = ports.getWorld(), present = () => ports.isCurrent() && ports.getWorld() === world;
  const plots = readCommittedVillagePlots(world, receipts, present, 'town');
  const matches = plots?.filter(armorerForPlot);
  if (matches?.length !== 1) return null;
  const [plot] = matches, row = armorerForPlot(plot), entry = catalog?.get(row.canonicalId);
  const supply = deliveryStockForPolicy(row.stockPolicyRevision);
  if (supply?.canonicalId !== row.canonicalId || entry?.canonicalId !== row.canonicalId ||
      supply.crafting?.id !== row.recipeId || supply.itemId !== row.itemId || supply.foundingLots !== 4 ||
      entry.category !== row.occupation || entry.sourceVersion !== row.sourceVersion || entry.size !== row.size ||
      entry.biome !== row.biome || !entry.settlements?.includes('town') ||
      !plots.every(p => p.canonicalId.split(':')[2] === row.biome) ||
      !entry.placement || await digest(entry.placement) !== row.placementContractSha256 || !present()) return null;

  const source = await catalog.loadBlueprint(row.canonicalId, { settlement: 'town', version: row.sourceVersion });
  if (!source || source.id !== (row.producerId ?? row.canonicalId) || source.type !== row.occupation ||
      source.biome !== row.biome || source.size !== row.size || await digest(source) !== row.sourceVersion || !present()) return null;

  const { scope, placement } = receipts;
  const revision = createMobSourceRevision(world);
  let checked, connected;
  const isCurrent = () => {
    if (!present()) return false;
    const before = revision();
    if (before !== checked) {
      connected = armorerStreet(world, scope, plot, roads) && armorerSupports(world, plot, row);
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
