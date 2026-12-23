// Developer-only stock detached ordinary theater hill: actual six-bank stages, no approval.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepareOrdinaryTheaterHill} from '../../src/civilization/ordinary-theater-hill.mjs';
import {draftVillagePlacementStorage} from '../../src/civilization/placement-save-repair.mjs';
import {mountSettlementConstruction,prepareSettlementMaterializer} from '../../src/civilization/settlement-materializer.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {consecutiveVillageRoadStages,encodeVillagePlacementStage,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {prepareVillageRoadPlacement} from '../../src/civilization/road-placement.mjs';
import {tradePlacementTransform} from '../../src/civilization/trade-materializer.mjs';
import {surveyPairedTheater,checkTheaterSupport,verifyMountedTheater} from './paired-theater-frontage.mjs';
const js=JSON.stringify, hash=x=>createHash('sha256').update(js(x)).digest('hex'), key=at=>at.join(',');
const same=(a,b)=>js(a)===js(b),fail=(reason,at)=>({ok:false,reason,at});

export async function stageOrdinaryTheaterHill({world,site,before,source,handle,input,pose,contract,forestProofs,
  current,reservedAt,blockedXZ,roadBiomeAllowed,roadReservedAt,bounds,lotBudget}){
 const [x,y,z]=pose.origin,[w,h,d]=contract.dimensions,[width,depth]=pose.turns%2?[d,w]:[w,d],lot=x+','+z;
 const scope={site:site.id,seed:world.seed,generator:world.base.generationProfile.generator},beforeSha256=hash(before);
 const footprint={min:[x,z],max:[x+width,z+depth]};
 const fresh=()=>current()&&!lotBudget.overallExpired()&&!lotBudget.expired(lot);
 if(!fresh()||site.classification!=='village'||!['enchanted-forest','mountain'].includes(site.biome)||scope.generator!=='mythwrought-world-ascension-v120'||
   contract.orientations.length!==1||contract.orientations[0]!==pose.turns||
   !input.placements?.includes(contract)||contract.entrances.length!==1||input.blueprint.category!=='theater'||
   !source.turnContracts?.some(r=>r.turns===pose.turns&&r.placementContractSha256===hash(contract)))return fail('invalid-ordinary-theater-hill');
 const front=tradePlacementTransform(input.blueprint,pose)(contract.entrances[0].at),[dx,dz]=[[0,-1],[1,0],[0,1],[-1,0]][pose.turns];
 const course=new Set(Array.from({length:8},(_,i)=>[front[0]+dx*(i+1),front[2]+dz*(i+1)].join(',')));
 const probes=[...forestProofs.values()].filter(([a,b,c])=>a>=x-1&&a<x+width+1&&c>=z-1&&c<z+depth+1||course.has([a,c].join(',')));
 const planned=prepareOrdinaryTheaterHill(world,{scope,before:js(before),beforeSha256,site,pose,contract,probes,reservedAt,current:fresh});
 if(!planned.ok)return planned;
 const metrics={poses:0,columns:0,bearingRequests:0,checks:0};
 const native=surveyPairedTheater({input,site,world:planned.view,reservedAt,blockedXZ,bounds:{...bounds,exactOrigin:pose.origin,exactTurns:pose.turns},
   metrics,lotBudget,roadBiomeAllowed,roadReservedAt});
 if(!native.candidate||!fresh())return {ok:false,reason:'unverified-theater-hill-road',metrics};
 const {candidate,road}=native;
 const open=port=>{const loaded=openM2World(port,planM2WorldChoice(String(scope.seed)));
   assert.equal(loaded.source,'primary');assert.equal(loaded.world.base.generationProfile.generator,scope.generator);
   mountSettlementConstruction(loaded.world,port,{includePack3:true,allowCompactPack1:true});return loaded.world;};
 const detached=draftVillagePlacementStorage(scope.seed,before),{brush,trees}=planned.rows;
 const readSource=()=>fresh()&&hash(input.blueprint)===source.sourceVersion&&hash(contract)===source.turnContracts.find(p=>p.turns===pose.turns)?.placementContractSha256;
 checkTheaterSupport(planned.view,candidate,reservedAt);
 const materializer=await prepareSettlementMaterializer({world,survey:{site,plots:[{candidate}],isCurrent:readSource,ordinaryTheaterHill:planned.proof},
   catalog:{get:id=>id===source.canonicalId?{sourceVersion:source.sourceVersion,placement:contract}:null,
     loadBlueprint:async(id,o)=>id===source.canonicalId&&o.version===source.sourceVersion&&o.settlement==='village'?input.blueprint:null}});
 const placed=materializer.stage(detached);if(!placed.ok)return fail(placed.state);
 const a=openVillagePlacementStage(placed.record,scope).stage;
 if(!same(a.before,before)||!readSource())return fail('theater-hill-changed-original-before');
 const bank=draftVillagePlacementStorage(scope.seed,a.staged),loaded=open(bank);
 const paved=prepareVillageRoadPlacement({getWorld:()=>loaded,storage:bank,site,plots:[candidate.plan],routes:[road.route],retainNaturalApproaches:true,
   verifyNavigation:true,retainPack3Owner:true,reserved:road.reserved,roadBiomeAllowed:road.roadBiomeAllowed});
 if(!paved.ok)return fail(paved.state);
 const placement=encodeVillagePlacementStage({...scope,plans:a.plots,before,staged:a.staged});
 if(!consecutiveVillageRoadStages(placement,paved.record,scope)||!readSource())return fail('theater-hill-stage-chain');
 const final=openVillagePlacementStage(paved.record,scope).stage,reopened=open(draftVillagePlacementStorage(scope.seed,final.staged));
 const replacedByRoad=new Set(final.road.map(c=>key(c.at)));
 for(const {at,state} of brush.edits)if(!replacedByRoad.has(key(at))&&reopened.get(...at)!==state.id)return fail('theater-hill-fill-lost',at);
 const walks=verifyMountedTheater(reopened,{...input,placement:contract},candidate,road.route);
 return {ok:true,state:'detached-ordinary-theater',metrics,selectedContract:{basis:'single-trade-constructor',turnBasisSha256:handle.turnBasisSha256,
   placementContractSha256:hash(contract),turns:pose.turns},pose,foundationCells:candidate.plan.foundationCells,contacts:contract.foundations.length,
   approaches:candidate.approaches,route:road.route,hill:{fills:brush.edits.length,authenticCanopyCells:trees.cells.length,brushSha256:hash(brush)},
   entrances:walks.map(w=>({door:w.entrance,forward:w.forward.ok,reverse:w.reverse.ok})),ordinary:{placement,paving:paved.record,scope}};
}
