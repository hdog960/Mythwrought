import { openBarnStockCommerce } from './barn-stock-commerce.mjs';
import { openOrdinaryVillageResidents } from './desert-village-residents.mjs';
import { openDesertVillageWorkplaces } from './desert-village-workplaces.mjs';
import { openPlacedIcetrailShelter } from './icetrail-animal-shelter.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { openRedwashStockCommerce } from './redwash-stock-commerce.mjs';
import { inspectCombinedVillagePlacement } from './service-placement.mjs';
import { openSnowVillageWorkplaces } from './snow-village-workplaces.mjs';
import { routeStockSettlementVenues } from './stock-settlement-commerce.mjs';
import { openReviewedTownServices } from './town-citizens.mjs';
import { openVillageLodging } from './village-lodging.mjs';

/** Attach one actual generated village to the existing actor and trade owners. */
export async function openOrdinaryVillage(ports, scope) {
  const world = ports.getWorld();
  const isCurrent = () => ports.isCurrent() && ports.getWorld() === world;
  if (world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator || !isCurrent()) return null;
  const { receipt: placement, paving, placementSha256, pavedStageSha256 } = await inspectCombinedVillagePlacement({
    indexedDB: ports.indexedDB, identity: scope, isCurrent, includePaving: true,
  });
  if (!paving || !isCurrent()) return null;
  const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  if (!plots) return null;
  const biome = plots[0].canonicalId.split(':')[2];
  if (!['desert', 'snow'].includes(biome) || plots.some(plot => plot.canonicalId.split(':')[2] !== biome)) return null;
  const receipts = { scope, placement, paving, placementSha256, pavedStageSha256 };
  const activePorts = { ...ports, isCurrent };
  const housing = openOrdinaryVillageResidents(activePorts, receipts, biome);
  if (biome === 'snow') {
    const [residents, services] = await Promise.all([housing, openSnowVillageWorkplaces(activePorts, receipts)]);
    if (!services || !isCurrent()) return null;
    const trade = routeStockSettlementVenues(services.commerce ? [services.commerce] : []);
    return Object.freeze({ citizens: [...residents, ...services.citizens], isCurrent,
      get commerce() { return trade.commerce; }, get commerceLabel() { return trade.commerceLabel; },
      openCommerce: trade.openCommerce, isTradeAvailable: trade.isTradeAvailable,
      readWarmRoom: services.readWarmRoom, readAnimalShelter: openPlacedIcetrailShelter(world, plots, isCurrent) });
  }
  const [residents, services, workplaces] = await Promise.all([
    housing,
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
  const reception = workplaces.find(workplace => workplace.occupation === 'innkeeper');
  const lodging = reception ? await openVillageLodging(activePorts, receipts, plots, reception) : null;
  if (!isCurrent()) return null;
  const trade = routeStockSettlementVenues([redwash, grain].filter(Boolean));
  const bath = workplaces.find(workplace => workplace.occupation === 'bath-attendant');
  function observe() {
    return barn?.observe() ?? services?.observe() ?? null;
  }
  return Object.freeze({ citizens: [...residents, ...(services?.citizens ?? []), ...workplaces.map(site => site.citizen)],
    get commerce() { return trade.commerce; }, get commerceLabel() { return trade.commerceLabel; },
    openCommerce: trade.openCommerce, isTradeAvailable: trade.isTradeAvailable,
    readWarmRoom: () => ports.canTrade?.() === true ? bath?.observe() ?? null : null,
    readLodgingOffer: lodging?.readOffer, readGuestRest: lodging?.readRest, observe, isCurrent });
}
