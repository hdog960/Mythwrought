/** Stock dry compact preflight for registered ordinary institution hill placements.
 * This is an in-memory preview, never a native placement receipt or a permit.
 * Caller supplies exact authenticated source+contract, stock builder planner, and
 * a fresh dedicated in-memory world/bank; actual native still rechecks everything. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepareOrdinaryInstitutionHill,ordinaryTheaterHillDoorLanes,readOrdinaryInstitutionHillTreeProbes} from '../../src/civilization/ordinary-theater-hill.mjs';
import {settlementCellProtected,settlementRegionContains} from '../../src/civilization/site-discovery.mjs';
import {readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {isOriginalModuleBlueprint,mountSettlementConstruction,prepareSettlementMaterializer} from '../../src/civilization/settlement-materializer.mjs';
import {resolveOriginalManual14Construction} from '../../src/civilization/manual14-expanded-world.mjs';
import {scanHearthPlot} from '../../src/civilization/village-plot.mjs';
import {tradePlacementTransform} from '../../src/civilization/trade-materializer.mjs';
import {isOriginalInstitutionBlueprint} from '../../src/civilization/original-institution.mjs';
import {isOriginalMountainMarket} from '../../src/civilization/original-mountain-market.mjs';
import {rankStockCompactDry,screenStockTradeRoofCandidate} from './prestige-stock-trade-roof-budget.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),snap=(world,storage)=>JSON.stringify([world.save(),world.pack2Snapshot(),Array.from({length:storage.length},(_,i)=>{const k=storage.key(i);return[k,storage.getItem(k)];})]);
export async function preflightStockHillCompact({world,storage,sourceBytes,contractBytes,source,site,region,pose,reach,owners,checkCurrent,planBuildingPlacement}){
  assert(world&&storage&&source&&site&&pose&&owners&&typeof checkCurrent==='function'&&typeof planBuildingPlacement==='function');
  assert(Buffer.isBuffer(sourceBytes)&&Buffer.isBuffer(contractBytes));assert.deepEqual([sha(sourceBytes),sha(contractBytes)],[source.version,source.contractSha256]);
  const blueprint=JSON.parse(sourceBytes),contract=JSON.parse(contractBytes),origin=pose.origin,turns=pose.turns,seed=world.seed,center=[pose.center[0],pose.center[2]];
  assert.deepEqual([blueprint.id,contract.canonicalId,contract.sourceVersion],[source.id,source.id,source.version]);assert.deepEqual([site.id,site.biome],[`civ:surface-v1:${seed}:${region.join(':')}`,blueprint.biome]);assert(contract.orientations.includes(turns)&&origin.every(Number.isSafeInteger)&&[...center,reach].every(Number.isSafeInteger));assert(reach>=32&&reach<=192&&checkCurrent());
  if(!world.pack3Runtime)mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:true});
  const initial=snap(world,storage),current=()=>checkCurrent()&&snap(world,storage)===initial;
  const result=(r)=>{assert(current(),'Dry preflight changed custody or world');return{...r,source,seed,region,site:site.id,origin,turns,center,authority:false,officialNative:false,productionMutated:false,noGpu:true,privateDryMemory:true};};
  const before=JSON.stringify(readVillagePlacementSave(storage,seed,{allowCompactPack1:true,includePack3:true}));
  const scope={site:site.id,seed,generator:'mythwrought-world-ascension-v120'},isReserved=(x,z)=>!settlementRegionContains(...region,x,z)||owners.occupied(x,z)||Math.abs(x-center[0])>reach||Math.abs(z-center[1])>reach,reservedAt=(x,y,z)=>isReserved(x,z)||Boolean(settlementCellProtected(world,x,y,z));
  const exactPose={origin,turns},lanes=ordinaryTheaterHillDoorLanes(contract,exactPose),[x,,z]=origin,[width,,depth]=contract.dimensions,[w,d]=turns%2?[depth,width]:[width,depth];if(!lanes)return result({clear:false,reason:'no-door-lanes'});
  const columns=new Set(lanes),probes=[];for(let a=x-1;a<=x+w;a++)for(let c=z-1;c<=z+d;c++)columns.add([a,c].join(','));for(const k of columns){const[a,c]=k.split(',').map(Number);if(!isReserved(a,c))probes.push(...readOrdinaryInstitutionHillTreeProbes(world,site.biome,contract,exactPose,a,c));}
  const proof=await prepareOrdinaryInstitutionHill(world,{scope,before,beforeSha256:sha(before),site,pose:exactPose,contract,blueprint,probes,reservedAt,current,autoExteriorRamp:true});if(!proof.ok)return result({clear:false,reason:proof.reason,at:proof.at});
  const candidates=[],scan=scanHearthPlot(proof.view,site,contract,planBuildingPlacement,site.classification,{centers:[pose.center],radius:1,stride:1,tradeApproach:true,isReserved,adaptEntranceTerrain:true,screenFoundation:(x,z,t)=>x===origin[0]&&z===origin[2]&&t===turns?undefined:'other-pose',acceptPlacement(candidate){if(JSON.stringify(candidate.plan.origin)!==JSON.stringify(origin)||candidate.plan.turns!==turns)return'different-pose';candidates.push(candidate);return true;}});let step=scan.next();while(!step.done&&current())step=scan.next();if(!step.done||!candidates.length)return result({clear:false,reason:'exact-hill-pose-not-accepted',refusals:step.done?step.value.refusals:null});
  const selected=candidates[0],plan=selected.plan;
  if(blueprint.type!=='city-wall'&&!isOriginalMountainMarket(plan.canonicalId)&&!isOriginalModuleBlueprint(blueprint)&&!isOriginalInstitutionBlueprint(blueprint)&&!(Array.isArray(blueprint.placements)&&Array.isArray(blueprint.walkable))&&Array.isArray(blueprint.voxels)&&Number.isSafeInteger(blueprint.extents?.x)&&Number.isSafeInteger(blueprint.extents?.z)){
    const budget=screenStockTradeRoofCandidate(world,{blueprint,plan,candidate:selected,orient:tradePlacementTransform(blueprint,plan)});
    if(budget.stockCompactBudgetRefusal)return result(budget);
  }
  const catalog={loadBlueprint:(id,scope)=>id===source.id&&scope.version===source.version&&scope.settlement===site.classification?blueprint:null,get:id=>id===source.id?{canonicalId:source.id,sourceVersion:source.version,placement:contract,settlements:[site.classification]}:null};
  const resolveManual14Source=s=>resolveOriginalManual14Construction(catalog,s),writer=await prepareSettlementMaterializer({world,survey:{site,plots:[{candidate:candidates[0]}],isCurrent:current,ordinaryInstitutionHill:proof.proof},catalog});
  try{let rb;const staged=await writer.stageForWorld(storage,{resolveManual14Source},x=>{rb=x;});assert(staged.ok&&rb?.reopened?.source==='primary');return result({clear:true,stockMaterializerPass:true,stageBuiltInMemoryOnly:true,approaches:candidates[0].approaches});}
  catch(e){return result({clear:false,reason:e.message,sectionKey:e.sectionKey??null,renderBudget:e.renderBudget??null,indexBudget:e.indexBudget??null});}
}

/** Ordered dry-only candidates; makeInput must supply exact current source and dedicated world/bank each time. */
export function rankStockHillCompact({rankedPoses,checkCurrent,makeInput}){
  assert(typeof makeInput==='function');
  return rankStockCompactDry({rankedPoses,checkCurrent,preflight:async pose=>preflightStockHillCompact({...await makeInput(pose),pose,checkCurrent})});
}
