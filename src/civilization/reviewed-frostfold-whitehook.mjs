import { consecutiveVillageRoadStages, openVillagePlacementStage, readVillageCohortPlacements,
  villagePlacementReceiptReference } from './placement-stage.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';

const scope = Object.freeze({
  seed: 1518278573, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:1518278573:-1:3',
});
const name = 'Frostfold';
const canonicalId = 'r1:farm-barn:snow:small:003';
const sourceVersion = 'd29409524de27a9eeb3c54cf6b44a0e2f691657fc2677fb7c2cc6e50f918e39a';
const origin = Object.freeze([-530, 10, 2795]);
const placementSha256 = '1c880c894772b3191f6c6d5bd395bbfb7567c4969acf427e30f85374a7131914';
const pavedStageSha256 = '0c24586a9bbcfa2901e5e53ad5fe131f84d351cfc4e01dab738f9c57c582bee2';
const pavers = Object.freeze([
  [-506, 8, 2790], [-506, 8, 2789], [-506, 8, 2788], [-506, 8, 2787], [-506, 8, 2786],
].map(cell => Object.freeze(cell)));
const roads = Object.freeze(pavers.map(cell => cell.join(',')));
const pinnedLocation = Object.freeze({ scope, name, placementSha256, pavedStageSha256, roads });

function matchesScope(actual) {
  return actual?.seed === scope.seed && actual.generator === scope.generator && actual.site === scope.site &&
    (actual.isolated === undefined || actual.isolated === true);
}

export function includesWhitehookProvision(plots) {
  return plots?.some(plot => plot.canonicalId === canonicalId) === true;
}

function matchesPlotList(plots) {
  const plot = plots?.[0];
  return plots?.length === 1 && plot.canonicalId === canonicalId && plot.sourceVersion === sourceVersion &&
    plot.turns === 0 && plot.origin.length === origin.length && plot.origin.every((value, axis) => value === origin[axis]);
}

export function matchesFrostfoldWhitehookLocation(location) {
  return matchesScope(location?.scope) && location.name === name && location.placementSha256 === placementSha256 &&
    location.pavedStageSha256 === pavedStageSha256 && Array.isArray(location.roads) &&
    location.roads.length === roads.length && location.roads.every((road, index) => road === roads[index]);
}

/** A reviewed standalone offer for the signed lot. The ordinary catalog is never changed. */
export async function openFrostfoldWhitehookProvision(draft) {
  if (!matchesScope(draft?.scope) || typeof draft.record !== 'string' || typeof draft.roadRecord !== 'string') return null;
  const { matchesReviewedSettlementDraft } = await import('./combined-settlement-region.mjs');
  if (!await matchesReviewedSettlementDraft(pinnedLocation, draft) ||
      !consecutiveVillageRoadStages(draft.record, draft.roadRecord, scope)) return null;
  const { stage } = openVillagePlacementStage(draft.roadRecord, scope);
  if (!matchesPlotList(stage.plots) || stage.road.length !== roads.length ||
      !stage.road.every((row, index) => row.at.join(',') === roads[index] && row.state.id === VILLAGE_ROAD_PAVING_ID &&
        row.state.rotation === 0)) return null;
  return pinnedLocation;
}

export function matchesFrostfoldWhitehookReceipts({ scope: identity, placement, paving }) {
  if (!matchesScope(identity) || placement?.revision !== 1 || paving?.revision !== 2 ||
      placement.request?.evidence !== villagePlacementReceiptReference(scope, placementSha256) ||
      paving.request?.evidence !== villagePlacementReceiptReference(scope, pavedStageSha256, 'road') ||
      paving.outcome !== paving.request.evidence) return false;
  return matchesPlotList(readVillageCohortPlacements(placement.request.evidence, placement.outcome));
}

export const frostfoldWhitehookPaversIntact = world =>
  pavers.every(cell => world.get(...cell) === VILLAGE_ROAD_PAVING_ID &&
    world.getPack2State?.(...cell)?.rotation === 0);

const placementContractSha256 = 'b3242dcff9bcd89049534d3ff4bc696dfaa43a08c1c14b1c951f2c9811733b45';
const localDoor = Object.freeze([24,1,2]);
export async function approvesOrdinaryWhitehook(identity,plots,catalog) {
 if(!identity||identity.site===scope.site||identity.generator!==scope.generator||settlementClassForSite(identity.site)!=='village')return false;
 const copies=plots?.filter(plot=>plot.canonicalId===canonicalId)??[];
 if(copies.length!==1||copies[0].sourceVersion!==sourceVersion||copies[0].turns!==0||plots.some(plot=>plot.canonicalId.split(':')[2]!=='snow'))return false;
 const row=catalog?.get?.(canonicalId);
 if(row?.canonicalId!==canonicalId||row.sourceVersion!==sourceVersion||row.category!=='farm-barn'||row.biome!=='snow'||!row.settlements?.includes('village')||!row.placement)return false;
 const {settlementStageDigest}=await import('./combined-settlement-region.mjs');
 return await settlementStageDigest(JSON.stringify(row.placement))===placementContractSha256;
}
export async function authorizeOrdinaryWhitehook(world,{scope:identity,placement,paving,placementSha256:placed,pavedStageSha256:paved},plots,catalog,recordedRoads){
 if(!await approvesOrdinaryWhitehook(identity,plots,catalog))return false;
 const road=villagePlacementReceiptReference(identity,paved,'road');
 if(placed===paved||placement?.revision!==1||placement.claim!==identity.site||paving?.revision!==2||paving.claim!==identity.site+':road'||placement.request?.evidence!==villagePlacementReceiptReference(identity,placed)||paving.request?.evidence!==road||paving.outcome!==road)return false;
 const {origin:at}=plots.find(plot=>plot.canonicalId===canonicalId);
 const [x,y,z]=at.map((v,i)=>v+localDoor[i]);
 const street=(Array.isArray(recordedRoads)?recordedRoads:[]).map(cell=>cell.split(',').map(Number)).filter(([a,b,c])=>c<z&&Math.abs(a-x)+Math.abs(c-z)<=12&&Math.abs(b+1-y)<=3);
 return street.length>0&&street.every(cell=>world.get(...cell)===VILLAGE_ROAD_PAVING_ID&&world.getPack2State?.(...cell)?.rotation===0);
}
