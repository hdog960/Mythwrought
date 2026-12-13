import { openBarnStockCommerce } from './barn-stock-commerce.mjs';
import { openOrdinaryDesertVillageResidents } from './desert-village-residents.mjs';
import { openDesertVillageWorkplaces } from './desert-village-workplaces.mjs';
import { openRedwashStockCommerce } from './redwash-stock-commerce.mjs';
import { inspectCombinedVillagePlacement } from './service-placement.mjs';
import { routeStockSettlementVenues } from './stock-settlement-commerce.mjs';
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
  const grain = barn ? await openBarnStockCommerce(activePorts, receipts, barn, {
    label: 'Saltwind Threshing Store', catalogRevision: 'civ:saltwind:wares-v1', valuationRevision: 'adventure:ad5:saltwind-v1',
  }) : null;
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
