import { openOrdinaryDesertVillageResidents } from './desert-village-residents.mjs';
import { openRedwashStockCommerce } from './redwash-stock-commerce.mjs';
import { inspectCombinedVillagePlacement } from './service-placement.mjs';
import { openReviewedTownServices } from './town-citizens.mjs';

/** Attach one actual generated village to the existing actor and trade owners. */
export async function openOrdinaryDesertVillage(ports, scope) {
  const world = ports.getWorld();
  const isCurrent = () => ports.isCurrent() && ports.getWorld() === world;
  if (world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator || !isCurrent()) return null;
  const { receipt: placement, paving } = await inspectCombinedVillagePlacement({
    indexedDB: ports.indexedDB, identity: scope, isCurrent, includePaving: true,
  });
  if (!paving || !isCurrent()) return null;
  const receipts = { scope, placement, paving };
  const activePorts = { ...ports, isCurrent };
  const [residents, services] = await Promise.all([
    openOrdinaryDesertVillageResidents(activePorts, scope),
    openReviewedTownServices({ ...activePorts, scopeToSite: true }, receipts),
  ]);
  if (!isCurrent()) return null;
  const redwash = services?.readStaffedCounter ? await openRedwashStockCommerce({
    indexedDB: ports.indexedDB, isCurrent, readSupplyCycle: services.readSupplyCycle,
    readCounter: () => ports.canTrade?.() === true ? services.readStaffedCounter(ports.readCitizen) : null,
  }, receipts) : null;
  if (!isCurrent()) return null;
  return Object.freeze({ citizens: [...residents, ...(services?.citizens ?? [])], redwash,
    observe: () => services?.observe() ?? null, isCurrent });
}
