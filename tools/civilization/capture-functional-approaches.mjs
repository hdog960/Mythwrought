import {createHash} from 'node:crypto';
import {consecutiveVillageRoadStages,openVillagePlacementStage,openVillagePlacementStageForPlans} from '../../src/civilization/placement-stage.mjs';
import {draftVillagePlacementStorage,readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {inspectWalkableSettlementEntrance,verifyPavedVillageConnections} from '../../src/civilization/village-connection.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';

const json=JSON.stringify, same=(a,b)=>json(a)===json(b), sha=b=>createHash('sha256').update(b).digest('hex');
const fail=(state,detail={})=>({ok:false,state,...detail});
const pin=/^[0-9a-f]{64}$/;

/** Capture from the accepted in-memory stock survey, never reconstruct missing
 * lanes from a first-approach historical report. No lease, receipt or role. */
export function captureFunctionalApproaches({survey,draft,beforeStorage,scope,catalog,catalogSha256,
  allowCompactPack1=false,mode}={}) {
  try {
    if(survey?.ok!==true||!Array.isArray(survey.plots)||!survey.plots.length||
       !Array.isArray(survey.links)||!survey.links.length||typeof survey.isCurrent!=='function'||!survey.isCurrent())
      return fail('not-accepted-native-survey');
    if(!['fresh-stock','exact-approved-input-replay'].includes(mode)||!pin.test(catalogSha256??'')||
      scope?.site!==survey.site?.id||!consecutiveVillageRoadStages(draft?.placement,draft?.paving,scope))
      return fail('unmatched-native-pair');
    const plans=survey.plots.map(({candidate})=>candidate.plan);
    const placed=openVillagePlacementStageForPlans(draft.placement,scope,plans).stage;
    const paved=openVillagePlacementStage(draft.paving,scope).stage;
    if(!placed||!paved?.road?.length)return fail('unmatched-native-pair');
    if(Object.hasOwn(placed.before,'constructionFence'))return fail('unsupported-expanded-owner-readback');
    const options={includePack3:Object.hasOwn(placed.before,'pack3')};
    const readBefore=()=>readVillagePlacementSave(beforeStorage,scope.seed,options);
    if(!same(readBefore(),placed.before))return fail('wrong-current-before-image');
    const detached=draftVillagePlacementStorage(scope.seed,paved.staged);
    const reopened=openM2World(detached,planM2WorldChoice(String(scope.seed)));
    if(reopened.source!=='primary'||reopened.world.base.generationProfile?.generator!==scope.generator)
      return fail('cold-native-reopen-refused');
    const world=reopened.world;
    mountSettlementConstruction(world,detached,{...options,allowCompactPack1});
    if(!same(readVillagePlacementSave(detached,scope.seed,options),paved.staged)||
       paved.road.some(({at,state})=>!same(world.getPack2State(...at),state)))
      return fail('cold-native-owner-or-paver-mismatch');
    const street=verifyPavedVillageConnections(world,survey.links);
    if(!street.ok)return fail('cold-street-not-walkable',{routeIndex:street.routeIndex});
    const plots=[];
    for(const {candidate} of survey.plots) {
      const {plan,approaches}=candidate, {canonicalId,sourceVersion,origin,turns,bounds,entrances}=plan;
      const entry=catalog.get(canonicalId), contract=entry?.placement;
      if(entry?.sourceVersion!==sourceVersion||!entry.settlements.includes(survey.site.classification)||
         !contract||!bounds||!Array.isArray(entrances)||!entrances.length||
         !Array.isArray(approaches)||approaches.length!==entrances.length)
        return fail('incomplete-exact-plot-approaches',{canonicalId});
      const accepted=[];
      for(const [index,entrance] of entrances.entries()) {
        const plannedPositions=approaches[index];
        if(!Array.isArray(plannedPositions)||plannedPositions.length<2||
           !verifyPavedVillageConnections(world,[plannedPositions]).ok)
          return fail('cold-exterior-approach-not-walkable',{canonicalId,index});
        const winner=inspectWalkableSettlementEntrance(world,candidate,entrance);
        const interior=winner?.forward.ok&&winner.reverse.ok&&winner.entrance.index===index
          ? {state:'stock-two-way-proven',stockCourse:winner}:{state:'not-proven-by-stock-entrance-check'};
        accepted.push({entrance,plannedPositions,exterior:'stock-two-way-proven',interior});
      }
      plots.push({canonicalId,sourceVersion,origin,turns,bounds,footprintBounds:candidate.footprintBounds??null,
        contractSha256:sha(json(contract)),footprint:{dimensions:contract.dimensions,setbacks:contract.setbacks,
          foundations:contract.foundations,entrances:contract.entrances}, approaches:accepted});
    }
    if(!same(readBefore(),placed.before)||!survey.isCurrent())return fail('stale-before-capture');
    const evidence={kind:'dev-native-functional-approaches.v1',grantsAuthority:false,mode,scope,site:survey.site,
      catalogSha256,beforeSha256:sha(json(placed.before)),placementSha256:sha(draft.placement),pavingSha256:sha(draft.paving),
      coldOwnerSha256:sha(json(paved.staged)),nativePavers:paved.road.length,plots,streets:survey.links};
    return {ok:true,evidence};
  }catch(error){return fail('native-functional-capture-refused',{reason:error.message});}
}
