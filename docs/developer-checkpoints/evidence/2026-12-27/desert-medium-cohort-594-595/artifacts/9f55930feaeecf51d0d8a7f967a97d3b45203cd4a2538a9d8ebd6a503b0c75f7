import {combinedVillagePlacementScope} from './service-placement.mjs';
import {mountainV8DatabaseFactory} from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import {openSiteLivestockFeed} from './rimecroft-feed-live.mjs';
import {redwashTerms} from './redwash-stock-commerce.mjs';
import {openWorkdaySettlementCommerce} from './stock-settlement-commerce.mjs';
import {openRimecroftFeedWorkday} from './rimecroft-feed-workday.mjs';
import {livestockFeedItem,rimecroftFeedPolicy,rimecroftFeedProduction,rimecroftFeedWorkplace} from './rimecroft-feed-stock.mjs';

// Exact approved 120 buy / 80 sell on the stock neutral 100-unit valuation.
// Start at zero; the stock finite barn journal credits one per verified cycle,
// never beyond the approved eight founding deliveries or capacity.
export const rimecroftFeedTerms=Object.freeze({...redwashTerms,
  itemId:livestockFeedItem.id,merchantId:rimecroftFeedWorkplace.canonicalId,
  placementVersion:rimecroftFeedWorkplace.sourceVersion,stockPolicyRevision:rimecroftFeedPolicy,
  catalogRevision:'civ:rimecroft:feed-wares-v1',valuationRevision:'adventure:ad5:rimecroft-feed-v1',
  stockCapacity:rimecroftFeedProduction.capacity,stock:0});

export async function openRimecroftFeedVenue(ports,receipts){
  const worker=await openRimecroftFeedWorkday(ports,receipts);
  if(!worker||!ports.isCurrent())return null;
  const commerce=await openWorkdaySettlementCommerce(ports,receipts,worker,{
    label:rimecroftFeedWorkplace.building,terms:rimecroftFeedTerms,
  });
  const {scope}=receipts;
  const feed=Object.freeze({
    site:scope.site,
    bind:args=>openSiteLivestockFeed({...args,indexedDB:mountainV8DatabaseFactory(ports.indexedDB),
      scope:combinedVillagePlacementScope(scope),seed:scope.seed,site:scope.site,siteCurrent:()=>ports.isCurrent()}),
  });
  return ports.isCurrent()?{citizen:worker.citizen,commerce,feed}:null;
}
