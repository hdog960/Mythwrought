import {settlementClassAtRegion} from './site-discovery.mjs';
import {tradePlacementTransform} from './trade-materializer.mjs';
import {openVillageWorkplaces} from './desert-village-workplaces.mjs';
import {readVillageCohortPlacements,villagePlacementReceiptReference} from './placement-stage.mjs';
import {rimecroftFeedWorkplace as authored} from './rimecroft-feed-stock.mjs';

const sha=/^[a-f0-9]{64}$/;
const route=p=>authored.routeOffset.map(point=>tradePlacementTransform(authored,p)(point,0));
export function forecastRimecroftWorkday(plot) {
  if(plot?.canonicalId!==authored.canonicalId||plot.sourceVersion!==authored.sourceVersion||plot.turns!==authored.turns||
     !Array.isArray(plot.origin)||plot.origin.length!==3||!plot.origin.every(Number.isSafeInteger))return null;
  const points=route(plot);
  return {points,home:points[0],station:points.at(-1),publicCell:tradePlacementTransform(authored,plot)(authored.publicCell),
    shifts:[points.slice(1),points.slice(0,-1).reverse()]};
}

// This split receiver is for a verified ordinary v120 Snow Village placement
// + paving from stock intake. Stock commerce is a separate role-specific owner;
// this function does not create an offer or any catalog authority.
export async function openRimecroftFeedWorkday(ports,{scope,placement,paving,placementSha256,pavedStageSha256}={}) {
  if(!ports?.isCurrent?.()||!Number.isSafeInteger(scope?.seed)||scope.generator!=='mythwrought-world-ascension-v120'||
     !new RegExp('^civ:surface-v1:'+scope.seed+':-?[0-9]+:-?[0-9]+$').test(scope.site)||
     !sha.test(placementSha256??'')||!sha.test(pavedStageSha256??'')||
     placement?.request?.evidence!==villagePlacementReceiptReference(scope,placementSha256,'placement')||
     paving?.request?.evidence!==villagePlacementReceiptReference(scope,pavedStageSha256,'road'))return null;
  const [,regionX,regionZ]=scope.site.split(':').map(Number).slice(2);
  if(settlementClassAtRegion(scope.seed,regionX,regionZ)!=='village')return null;
  const plots=readVillageCohortPlacements(placement.request.evidence,placement.outcome);
  if(plots?.filter(p=>forecastRimecroftWorkday(p)).length!==1)return null;
  const workers=await openVillageWorkplaces(ports,{scope,placement,placementSha256},
    {biome:'snow',contracts:[authored]});
  if(!ports.isCurrent()||workers.length!==1)return null;
  return {...workers[0],role:'barn-worker',catalogAuthority:false};
}
