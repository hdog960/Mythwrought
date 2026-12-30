// Detached rejection only. No pose cache, no owner writes, no positive authority.
import {orientedTradeShape} from '../../src/civilization/trade-materializer.mjs';
import {generalStoreSources} from '../../src/civilization/original-general-store.mjs';
import {SettlementLayoutRefusal} from '../../src/civilization/settlement-fit.mjs';
import {supportsStockPack3RoofInstancing} from '../../src/builder-assets/pack3-live.mjs';
import {validatePack3ChunkVertexBudget,Pack3ChunkBudgetExceeded,PACK3_RUNTIME_LIMIT} from '../../src/builder-assets/pack3-runtime.mjs';
import {runtimeSectionForY} from '../../src/world-height.mjs';
import {CHUNK_SIZE} from '../../src/voxel.mjs';

const bucket=([x,y,z])=>[Math.floor(x/CHUNK_SIZE),Math.floor(z/CHUNK_SIZE),runtimeSectionForY(y)].join();
export function preflightTradeRoof(world,bridge,plots){
  const runtime=bridge?.runtime;
  if(!runtime || runtime!==world.pack3Runtime || plots.length!==1)return;
  const {blueprint:b,plan,orient,overlay,candidate}=plots[0];
  // Leave remapped, mixed and special assemblies to the normal writer.
  if(overlay || !orient || !b?.voxels || candidate?.plan!==plan || b.id!==plan.canonicalId ||
    b.nativeMaterialOverrides?.length || generalStoreSources.some(s=>s.canonicalId===b.id))return;
  const rows=[],keys=new Set(),seen=new Set();
  for(const v of b.voxels){
    if(!v.material.startsWith('pack3:'))continue;
    if(v.kind!=='roof')return;
    const at=orient([v.x,v.y,v.z]),key=at.join();
    if(seen.has(key)||runtime.get(at))return;
    const shape=orientedTradeShape(v.material,v.orientation??0,plan.turns,v.physicalVariant);
    if(shape.sourcePack!==3)return;
    rows.push({at,asset:v.material,orientation:shape.orientation,...(shape.authoredRoof&&{authoredRoof:true})});
    keys.add(bucket(at));seen.add(key);
  }
  if(!rows.length || runtime.size()+rows.length>PACK3_RUNTIME_LIMIT)return;
  if(runtime.size())for(const {at,asset,yaw,authoredRoof} of runtime.entries()){
    if(keys.has(bucket(at)))rows.push({at,asset,orientation:yaw,authoredRoof});
  }
  try{
    validatePack3ChunkVertexBudget(rows,{allowIndexed:true,allowRoofInstancing:supportsStockPack3RoofInstancing(world)});
  }catch(e){
    if(!(e instanceof Pack3ChunkBudgetExceeded))throw e;
    throw new SettlementLayoutRefusal(e.message,e.sectionKey,e.pack3Budget);
  }
}

/** Ranking is private and bounded by caller's authoritative ordered list.
 * A pass here is not site clearance. Full dry stock callback is mandatory.
 * Unrelated failure (including stale authority) NEVER becomes retry credit. */
export function screenStockTradeRoofCandidate(world,plot) {
  const start=performance.now();
  try { preflightTradeRoof(world,{runtime:world.pack3Runtime},[plot]); }
  catch(e) {
    if(!(e instanceof SettlementLayoutRefusal)||e.pack3Budget?.category!=='pack3-section-budget')throw e;
    return {clear:false,stockCompactBudgetRefusal:true,reason:e.message,sectionKey:e.sectionKey,pack3Budget:e.pack3Budget,elapsedMs:performance.now()-start,authority:false};
  }
  return {clear:null,stockCompactBudgetRefusal:false,elapsedMs:performance.now()-start,authority:false};
}
export async function rankStockTradeRoofCandidates({world,rankedPlots,checkCurrent,fullStockDry}) {
  if(!Array.isArray(rankedPlots)||!rankedPlots.length||typeof checkCurrent!=='function'||typeof fullStockDry!=='function')throw Error('Exact ordered dry preflight inputs required');
  const attempts=[];
  for(const plot of rankedPlots){
    if(!checkCurrent())throw Error('Stale dry authority');
    const result=screenStockTradeRoofCandidate(world,plot);
    if(!checkCurrent())throw Error('Stale dry authority after budget');
    if(result.stockCompactBudgetRefusal){attempts.push({result,plan:plot.plan});continue;}
    const completed=await fullStockDry(plot);
    if(!checkCurrent())throw Error('Stale dry authority after full stock');
    attempts.push({result,completed,plan:plot.plan});
    // No budget clearance or unsupported shape becomes a positive site result.
    if(completed?.clear===true&&completed.stockMaterializerPass===true)return {clear:true,attempts,authority:false,officialNative:false};
    // Only a refusal created by this exact earlier typed screen advances this loop.
    return {clear:false,attempts,hold:true,authority:false,officialNative:false};
  }
  return {clear:false,attempts,hold:true,authority:false,officialNative:false};
}
// Development-only continuation for a real exact dry hill rank. The callback
// is the stock preflight, not a fit claim supplied by a detached screen.
export async function rankStockCompactDry({rankedPoses,checkCurrent,preflight}) {
  if(!Array.isArray(rankedPoses)||!rankedPoses.length||typeof checkCurrent!=='function'||typeof preflight!=='function')throw Error('Exact bounded dry rank required');
  const attempts=[];
  for(const pose of rankedPoses) {
    if(!checkCurrent())throw Error('Stale dry authority');
    const result=await preflight(pose);
    if(!checkCurrent())throw Error('Stale dry authority after preflight');
    attempts.push({pose,result});
    if(result?.clear===true&&result.stockMaterializerPass===true&&result.stageBuiltInMemoryOnly===true)return {clear:true,attempts,authority:false,officialNative:false};
    if(result?.stockCompactBudgetRefusal===true&&result.clear===false&&result.pack3Budget?.category==='pack3-section-budget'&&typeof result.sectionKey==='string')continue;
    return {clear:false,hold:true,attempts,authority:false,officialNative:false};
  }
  return {clear:false,hold:true,attempts,authority:false,officialNative:false};
}
