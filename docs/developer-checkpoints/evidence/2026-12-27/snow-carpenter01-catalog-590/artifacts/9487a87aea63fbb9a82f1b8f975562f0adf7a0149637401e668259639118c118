import { deliveryStockForPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { inspectVillageWorkplaces, openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { originalStallMerchantId } from './market-stall-identity.mjs';
import { fourWindsWares } from './original-shop-wares.mjs';
import { redwashTerms } from './redwash-stock-commerce.mjs';
import { openWorkdaySettlementCommerce } from './stock-settlement-commerce.mjs';

const { canonicalId, sourceVersion } = fourWindsWares[0].stall;
export const fourWindsLodgeSource = Object.freeze({ canonicalId, sourceVersion });
const building = 'Four-Winds Winter Trade Lodge';

// Each authored vendor pocket, from the Dec 14 v1046 native stall batch on the exact original (118 ticks each way):
// the attendant walks from its supply cell past the visitor aisle to the station before its middle counter.
// The pocket is the Switchback Cliff Ore counter layout one cell nearer the square: the same supply crate
// (pack4:057) beside the middle counter, so the course keeps Switchback's grounded offsets around the crate corner.
// Fixtures are the stall's middle counter, display tray and crate, as the game's own readers choose them.
const pockets = [['west', 0, 0], ['east', 28, 0], ['west', 0, 20], ['east', 28, 20]];
export const fourWindsStallWorkdays = Object.freeze(fourWindsWares.map(({ stall }, index) => {
  const [, dx, dz] = pockets[index];
  const at = ([x, y, z]) => [x + dx, y, z + dz];
  return Object.freeze({
    canonicalId, sourceVersion, turns: 0, extents: { x: 37, z: 35 }, building, stall: stall.name,
    key: 'four-winds-' + stall.name + '-counter', registryGeneration: 'civ-snow-four-winds-' + stall.name + '-vendor',
    displayName: 'Four-Winds ' + stall.name.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ') + ' Vendor',
    occupation: 'market-vendor', floor: 59, publicShift: 0, publicCell: at([4, 2, 6]),
    route: [at([6, 2, 7]), at([5, 2, 6]), at([4, 2, 7])],
    routeOffset: [[6.5, 2, 7.5], [6.375, 2, 7.25], [6.625, 2, 7], [5.5, 2, 6.5], [5.25, 2, 6.25], [5, 2, 6], [4.5, 2, 7.5]].map(at),
    fixtures: [
      { at: at([4, 2, 8]), asset: 'pack5:086', variant: 'ledger-service', orientation: 2 },
      { at: at([3, 2, 7]), asset: 'pack5:087', variant: 'stepped-market-tray', orientation: 2 },
      { at: at([5, 2, 7]), numericId: 170, orientation: 0 },
    ],
    intents: {
      travel: ['walk-to-' + stall.name + '-counter', 'return-to-' + stall.name + '-supply'],
      rest: ['staff-' + stall.name + '-counter', 'attend-' + stall.name + '-supply'],
    },
  });
}));

/** The coin terms for one stall: its own merchant id and daily policy, the shared 120/80 quote, capacity 8. */
export function fourWindsStallTerms(ware) {
  const delivery = deliveryStockForPolicy(ware.policy);
  const merchantId = originalStallMerchantId(canonicalId, sourceVersion, ware.stall.name);
  if (!delivery?.dailyTopUp || delivery.merchantId !== merchantId) throw Error('Four-Winds stall policy changed');
  return Object.freeze({
    ...redwashTerms, itemId: delivery.itemId, merchantId, placementVersion: sourceVersion,
    catalogRevision: 'civ:four-winds-' + ware.stall.name + ':wares-v1',
    valuationRevision: 'adventure:ad5:four-winds-' + ware.stall.name + '-v1', stockPolicyRevision: ware.policy,
    stockCapacity: delivery.capacity, stock: 0, originalStall: Object.freeze({ buildingId: canonicalId, name: ware.stall.name }),
  });
}

const isLodge = plot => plot?.canonicalId === canonicalId && plot.sourceVersion === sourceVersion && plot.turns === 0;

/** Exact trade blueprint dimensions only; stock hill receipt owns terrain authority. */
export function fourWindsExactCityHillDimensions(blueprint,plan,exactSource) {
  const dims=[37,14,35];
  return isLodge(plan)&&plan.origin?.length===3&&plan.origin.every(Number.isSafeInteger)&&exactSource===sourceVersion&&
    blueprint?.id===canonicalId&&blueprint.category==='market-square'&&blueprint.biome==='snow'&&blueprint.size==='medium'&&
    [blueprint.extents?.x,blueprint.extents?.y,blueprint.extents?.z].every((n,i)=>n===dims[i])?dims:null;
}

/** A placed Lodge is a working market only when all four authored stalls pass on the cold draft. */
export function inspectPlacedFourWindsMarket(world, blueprint, plot) {
  if (blueprint?.id !== canonicalId || !isLodge(plot)) return null;
  const stalls = inspectVillageWorkplaces(world, [plot], fourWindsStallWorkdays);
  return stalls.length === fourWindsStallWorkdays.length ? stalls : null;
}

/** Register the four stall attendants and bind each stall's own daily stock and coin counter. */
export async function openFourWindsMarketStaff(ports, receipts, plots) {
  if (!plots?.some(isLodge) || !ports.isCurrent()) return [];
  const workplaces = await openVillageWorkplaces(ports, receipts, { biome: 'snow', contracts: fourWindsStallWorkdays });
  if (!ports.isCurrent()) return [];
  const opened = await Promise.all(fourWindsStallWorkdays.map(async (contract, index) => {
    const id = receipts.scope.site + ':' + contract.key + ':' + contract.occupation;
    const workplace = workplaces.find(({ citizen }) => citizen.id === id);
    if (!workplace) return null;
    const ware = fourWindsWares[index], terms = fourWindsStallTerms(ware);
    const commerce = await openWorkdaySettlementCommerce(ports, receipts, workplace,
      { label: building + ' · ' + ware.item.name, terms, atomicFirstDelivery: true });
    return Object.freeze({ citizen: workplace.citizen, commerce, stall: contract.stall,
      observe: () => ports.canTrade?.() === true ? workplace.observe() : null });
  }));
  return opened.filter(Boolean);
}
