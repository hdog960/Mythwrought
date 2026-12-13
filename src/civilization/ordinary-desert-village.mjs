import { saltwindDeliveryLots, saltwindGrainStockPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { openOrdinaryDesertVillageResidents } from './desert-village-residents.mjs';
import { openDesertVillageWorkplaces } from './desert-village-workplaces.mjs';
import { openRedwashStockCommerce, redwashTerms } from './redwash-stock-commerce.mjs';
import { combinedVillagePlacementScope, inspectCombinedVillagePlacement } from './service-placement.mjs';
import { openStockSettlementCommerce, routeStockSettlementVenues } from './stock-settlement-commerce.mjs';
import { openReviewedTownServices } from './town-citizens.mjs';

/** Attach one actual generated village to the existing actor and trade owners. */
export async function openOrdinaryDesertVillage(ports, scope) {
  const world = ports.getWorld();
  const isCurrent = () => ports.isCurrent() && ports.getWorld() === world;
  if (world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator || !isCurrent()) return null;
  const { receipt: placement, paving, placementSha256 } = await inspectCombinedVillagePlacement({
    indexedDB: ports.indexedDB, identity: scope, isCurrent, includePaving: true,
  });
  if (!paving || !isCurrent()) return null;
  const receipts = { scope, placement, paving, placementSha256 };
  const activePorts = { ...ports, isCurrent };
  const [residents, services, workplaces] = await Promise.all([
    openOrdinaryDesertVillageResidents(activePorts, scope),
    openReviewedTownServices({ ...activePorts, scopeToSite: true }, receipts),
    openDesertVillageWorkplaces(activePorts, receipts),
  ]);
  if (!isCurrent()) return null;
  const redwash = services?.readStaffedCounter ? await openRedwashStockCommerce({
    indexedDB: ports.indexedDB, isCurrent, readSupplyCycle: services.readSupplyCycle,
    readCounter: () => ports.canTrade?.() === true ? services.readStaffedCounter(ports.readCitizen) : null,
  }, receipts) : null;
  const barn = workplaces.find(workplace => workplace.occupation === 'barn-worker');
  const grain = barn ? await openStockSettlementCommerce({ indexedDB: mountainV8DatabaseFactory(ports.indexedDB),
    scope: combinedVillagePlacementScope(scope), seed: scope.seed, isCurrent,
    readCounter: () => ports.canTrade?.() === true ? barn.observe() : null,
    readSupplyCycle: () => Math.min(barn.citizen.readCompletedCycles() ?? 0, saltwindDeliveryLots),
  }, { label: 'Saltwind Threshing Store', placementReference: placement.request.evidence, terms: {
    ...redwashTerms, itemId: 'artifice:material:threshed-grain', catalogRevision: 'civ:saltwind:wares-v1',
    valuationRevision: 'adventure:ad5:saltwind-v1', stockPolicyRevision: saltwindGrainStockPolicy,
    stockCapacity: saltwindDeliveryLots, stock: 0, merchantId: barn.canonicalId, placementVersion: barn.sourceVersion,
  } }) : null;
  if (!isCurrent()) return null;
  const trade = routeStockSettlementVenues([redwash, grain].filter(Boolean));
  const bath = workplaces.find(workplace => workplace.occupation === 'bath-attendant');
  function observe() {
    return barn?.observe() ?? services?.observe() ?? null;
  }
  return Object.freeze({ citizens: [...residents, ...(services?.citizens ?? []), ...workplaces.map(site => site.citizen)],
    get commerce() { return trade.commerce; }, get commerceLabel() { return trade.commerceLabel; },
    openCommerce: trade.openCommerce, isTradeAvailable: trade.isTradeAvailable,
    readWarmRoom: () => ports.canTrade?.() === true ? bath?.observe() ?? null : null, observe, isCurrent });
}
