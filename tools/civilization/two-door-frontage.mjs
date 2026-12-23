// One ordinary Village lot for an original with two authored outside doors. The stock plot owner already plans, grades and
// supports a lane at every entrance of a contract. This adds what such a lot still needs: a street at the first door, a road
// on to the second, and the walk through both on the reopened village. No Hill work, worker, install or catalog authority.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {draftVillagePlacementStorage,readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {endpointConflict,pavingProtection} from '../../src/civilization/prestige-road-detour.mjs';
import {prepareVillageRoadPlacement} from '../../src/civilization/road-placement.mjs';
import {mountSettlementConstruction,prepareSettlementMaterializer} from '../../src/civilization/settlement-materializer.mjs';
import {readSettlementPlotBearing} from '../../src/civilization/site-discovery.mjs';
import {findVillageConnection,verifyPavedVillageConnections} from '../../src/civilization/village-connection.mjs';
import {hearthPlotReservation,prepareHearthVillagePlacement,surveyHearthVillagePlot} from '../../src/civilization/village-plot.mjs';
import {prepareVillageRoad} from '../../src/civilization/village-road.mjs';
import {theaterFootprintMask} from './paired-theater-frontage.mjs';
import {clearOf} from './prestige-frontage-detour.mjs';
import {checkTwoDoorGround,readTwoDoorPlan,twoDoorPlanKind,walkTwoDoors} from './two-door-plan.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'), hash=value=>sha(JSON.stringify(value)), key=(x,z)=>x+','+z;
const outward={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
const laneCells=5, streetCells=3, roadMargin=8; // the static owner index reaches eight cells past every footprint it allows

/** `ground` is the exact authenticated world, or the same world with whole proven trees read as air. Everything is detached. */
export async function planTwoDoorFrontage({ground,world,storage,site,source,contract,blueprint,catalog,before,beforeSha256,grove,contacts,
  buildHearthsDoorSuccessor,current,reservedAt,blockedXZ,bounds,metrics,lotBudget}) {
  const {radius,maxColumns,maxChecks,targetScores,exactOrigin}=bounds, refuse=(state,more)=>({ok:false,state,metrics,...more});
  if(exactOrigin!==undefined&&!(Array.isArray(exactOrigin)&&exactOrigin.length===3&&exactOrigin.every(Number.isSafeInteger)))
    return refuse('invalid-exact-origin');
  const {canonicalId,sourceVersion}=source, {setbacks:s,entrances}=contract, columns=new Map(), closedColumns=new Map();
  function bearing(x,z) {
    const k=key(x,z);
    metrics.bearingRequests++;
    if(!columns.has(k)){
      if(columns.size>=maxColumns)return null;
      columns.set(k,readSettlementPlotBearing(ground,x,z,site.biome));metrics.columns++;
    }
    return columns.get(k);
  }
  function closed(x,z) {
    const k=key(x,z);
    if(closedColumns.has(k))return closedColumns.get(k);
    const at=bearing(x,z), refused=!at||at.water||reservedAt(x,at.topY,z)!==false;
    if(columns.has(k))closedColumns.set(k,refused);
    return refused;
  }
  const stock={tradeApproach:false,supportApproach:true,detourApproach:true,adaptFootingTerrain:true,adaptFootprintTerrain:true,isReserved:closed};
  const place=(_,pose,terrain)=>catalog.planPlacement(canonicalId,{...pose,version:sourceVersion,settlement:site.classification},terrain);
  const blocked=new Map(), taken=(x,z)=>{const k=key(x,z);if(!blocked.has(k))blocked.set(k,blockedXZ(x,z)===true);return blocked.get(k);};
  const mask=theaterFootprintMask(contract,site.center,radius,taken);
  // The first lane cell of each door and the street ahead of the first one, before any ground is read.
  const outlets=entrances.flatMap(({at:[x,,z],facing},i)=>{
    const [dx,dz]=outward[facing], inset={north:z,south:contract.dimensions[2]-1-z,west:x,east:contract.dimensions[0]-1-x}[facing];
    return [inset+s+1,...(i===0?[laneCells+streetCells+1]:[])].map(n=>[x+n*dx,z+n*dz]);
  });

  /** The real street at the first door and one real road from there to the second. Stock finds, walks and paves both. */
  function roads({plan,approaches}) {
    const occupied=hearthPlotReservation({plan,approaches}), {min,max}=plan.bounds;
    const footprint={min:[min[0]+s,min[2]+s],max:[max[0]-s,max[2]-s]}, [first,second]=approaches.map(lane=>lane.at(-1));
    const [dx,dz]=outward[plan.entrances[0].facing], street=[first];
    for(let n=1;n<=streetCells;n++){
      const x=first[0]+n*dx,z=first[2]+n*dz;
      if(occupied(x,z)||closed(x,z))return 'protected-outlet';
      street.unshift([x,bearing(x,z).topY+1,z]);
    }
    if([...street,second].some(at=>endpointConflict(ground,site,at,false,reservedAt)))return 'protected-endpoint';
    const reserved=(x,z)=>occupied(x,z)||clearOf(footprint,x,z)>roadMargin||closed(x,z);
    const link=findVillageConnection(ground,site,first,second,reserved,{bearingColumnAt:bearing,detourMargin:32});
    if(!link?.forward.ok||!link.reverse.ok)return 'no-road-to-second-door';
    const routes=[street,link.route];
    const paving=prepareVillageRoad(ground,{site,routes,retainNaturalApproaches:true,reserved});
    if(!paving?.cells.length||!paving.isCurrent()||paving.cells.some(cell=>pavingProtection(ground,cell.at))||
      !verifyPavedVillageConnections(ground,routes).ok)return 'paving-refused';
    return {routes,cells:paving.cells,reserved};
  }

  async function stage(candidate,road) {
    const {plan,approaches}=candidate, {min,max}=plan.bounds;
    if(grove){
      // Every released tree must stand on this lot, one of its lanes or its road. Never clear a bystander.
      const own=new Set([...approaches.flat(),...road.routes.flat()].map(([x,,z])=>key(x,z)));
      const trees=grove.record.trees?.map(tree=>tree.cells)??[grove.record.cells];
      assert(trees.every(cells=>cells.some(([x,,z])=>own.has(key(x,z))||x>=min[0]&&x<max[0]&&z>=min[2]&&z<max[2])),'unrelated-grove');
    }
    const fresh=prepareHearthVillagePlacement(()=>ground,site,contract,place,candidate,stock);
    assert(fresh.ok,fresh.reason);
    const stable=()=>current()&&hash(blueprint)===sourceVersion&&hash(contract)===source.placementContractSha256&&!fresh.checkRevision();
    const materializer=await prepareSettlementMaterializer({world,catalog,buildHearthsDoorSuccessor,...(!grove&&{priorSave:before}),
      survey:{site,plots:[{candidate}],isCurrent:stable,
        ...(grove&&{trees:{contacts,reservedAt,record:JSON.stringify(grove.record),before:JSON.stringify(before)}})}});
    const placed=materializer.stage(storage);
    assert(placed.ok,placed.state);
    const {scope,record}=placed;
    const reopen=bytes=>{
      const {stage:saved}=openVillagePlacementStage(bytes,scope), bank=draftVillagePlacementStorage(world.seed,saved.staged);
      const opened=openM2World(bank,planM2WorldChoice(String(world.seed)));
      assert.equal(opened.source,'primary');
      mountSettlementConstruction(opened.world,bank,{includePack3:true,allowCompactPack1:true});
      assert.deepEqual(readVillagePlacementSave(bank,world.seed,{includePack3:true}),saved.staged);
      return {bank,loaded:opened.world,saved};
    };
    const {bank,loaded,saved}=reopen(record);
    assert.deepEqual(saved.before,before);
    assert.deepEqual(saved.plots,[{canonicalId,sourceVersion,origin:plan.origin,turns:plan.turns}]);
    const paved=prepareVillageRoadPlacement({getWorld:()=>loaded,storage:bank,site,plots:[plan],routes:road.routes,
      retainNaturalApproaches:true,verifyNavigation:true,retainPack3Owner:true,reserved:road.reserved});
    assert(paved.ok,paved.state);
    assert(consecutiveVillageRoadStages(record,paved.record,scope));
    const final=reopen(paved.record);
    assert.deepEqual(final.saved.road,road.cells);
    const typed={kind:twoDoorPlanKind,scope,beforeSha256,original:{canonicalId,sourceVersion},placementContractSha256:hash(contract),
      pose:{origin:plan.origin,turns:plan.turns},entrances:plan.entrances,approaches,road:{routes:road.routes,cells:road.cells},
      terrain:{foundationCells:plan.foundationCells,foundation:plan.foundation,approachFill:candidate.approachFill??[],
        entranceCuts:candidate.entranceCuts??[],footingFills:candidate.footingFills??[],footprintCuts:candidate.footprintCuts??[],
        treeCells:(grove?.record.cells??[]).map(([x,y,z])=>[x,y,z])}};
    const planBytes=JSON.stringify(typed), exact=JSON.parse(planBytes);
    readTwoDoorPlan(exact,contract);
    checkTwoDoorGround(exact,saved.staged);
    const {walks,through}=walkTwoDoors(final.loaded,exact,blueprint,contract);
    assert(stable()&&fresh.recheck().ok,'stale two-door draft');
    return {ok:true,state:'detached-two-door-village',metrics,planSha256:sha(planBytes),pose:typed.pose,
      doors:walks.map(({entrance:{at,facing},forward,reverse})=>({at,facing,forward:forward.ok,reverse:reverse.ok})),
      roadCells:road.cells.length,linkCells:road.routes[1].length,throughCells:through.cells.length,
      pair:{scope,planBytes,placement:record,paving:paved.record}};
  }

  // Like the one-door path: score the whole window by its own earthwork first, then check the most level lot first. A score
  // keeps no plan. Every checked lot is planned again from its exact ground.
  const lots=[], count=refusals=>{for(const [why,n] of Object.entries(refusals))if(!['scored','other-pose'].includes(why))
    metrics.refusals[why]=(metrics.refusals[why]??0)+n;}, startRanking=performance.now();
  const survey=options=>surveyHearthVillagePlot(ground,site,contract,place,{...stock,bearingColumnAt:bearing,radius,stride:1,...options});
  const scored=survey({
    ...(exactOrigin&&{screenPose:({origin})=>origin[1]===exactOrigin[1]||'outside-exact-pose'}),
    screenFoundation(x,z,turns) {
      if(exactOrigin&&(x!==exactOrigin[0]||z!==exactOrigin[2]))return 'outside-exact-pose';
      if(lotBudget.overallExpired())return 'search-timed-out';
      if(columns.size>=maxColumns)return 'bounded-out';
      if(mask.refuses(x,z,turns))return 'plot-reserved';
      if(outlets.some(([a,b])=>taken(x+a,z+b)))return 'protected-outlet';
    },
    acceptPlacement({plan,approaches,approachFill=[],footingFills=[],footprintCuts=[],entranceCuts=[]}) {
      if(approaches.length!==2||approaches.some(lane=>lane.length!==laneCells))return 'incomplete-door-pair';
      const [x,,z]=plan.origin, steps=approachFill.reduce((n,row)=>n+row.toYExclusive-row.fromY,0);
      lots.push({x,z,cost:plan.foundationCells+footingFills.length+6*(footprintCuts.length+entranceCuts.length)+20*steps+
        Math.hypot(x+plan.bounds.max[0]-2*site.center[0],z+plan.bounds.max[2]-2*site.center[2])/2});
      return 'scored';
    }});
  count(scored.refusals);
  Object.assign(metrics,{poses:scored.attempts,scored:lots.length,rankMs:Math.round(performance.now()-startRanking),stages:0});
  let firstFailure;
  for(const {x,z} of lots.sort((a,b)=>a.cost-b.cost)){
    if(lotBudget.overallExpired()||metrics.checks>=Math.min(maxChecks,targetScores)||metrics.stages>=4)break;
    if(lotBudget.expired(key(x,z)))continue;
    metrics.checks++;
    let road;
    const [w,,d]=contract.dimensions, found=survey({centers:[[x+Math.floor(w/2),site.center[1],z+Math.floor(d/2)]],radius:1,
      screenFoundation:(a,b)=>a===x&&b===z?undefined:'other-pose',
      acceptPlacement(candidate){road=roads(candidate);return typeof road==='string'?road:true;}});
    count(found.refusals);
    if(!found.candidate)continue;
    metrics.stages++;
    const {origin,turns}=found.candidate.plan, started=performance.now();
    try{
      const result=await stage(found.candidate,road);
      metrics.stageMs=Math.round(performance.now()-started);
      if(!lotBudget.expired(key(x,z)))return result;
    }catch(error){
      if(!current())return refuse('changed-source-or-before');
      const failure={reason:error.message.slice(0,400),pose:{origin,turns}};
      (metrics.stageRefusals??=[]).push(failure);firstFailure??=failure;
    }
  }
  return firstFailure?refuse('two-door-stage-refused',firstFailure):refuse(lotBudget.overallExpired()?'search-timed-out':'no-two-door-lot-within-bounds');
}
