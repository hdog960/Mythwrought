import test from 'node:test';import assert from 'node:assert/strict';import {BLOCK} from '../src/voxel.mjs';
import {planExactGeneratedTreeCutRetry,isGeneratedTreeCutRetryReason} from '../tools/civilization/plan-exact-generated-tree-cut-retry.mjs';
test('cut-depth and count failures are retryable only through exact whole-owner contact proof',()=>{
 const at=[-1868,13,1089],prior=[[-1870,12,1090]],reply={ok:true,cells:[{at,material:409}]};let probes;
 for(const reason of ['protected-cut','prestige-cut-depth','hillside-cut-budget']){
  assert(isGeneratedTreeCutRetryReason(reason));assert.equal(planExactGeneratedTreeCutRetry({ok:false,reason,at},prior,p=>{probes=p;return reply}),reply);
  assert.deepEqual(probes,[...prior,at]);
 }
 assert(!isGeneratedTreeCutRetryReason('foundation-depth'));
 assert.equal(planExactGeneratedTreeCutRetry({ok:false,reason:'prestige-cut-depth',at},prior,()=>({ok:true,cells:[]})).ok,false);
 assert.equal(planExactGeneratedTreeCutRetry({ok:false,reason:'prestige-cut-depth',at},prior,()=>({ok:false,reason:'protected-generated-tree'})).ok,false);
 assert.equal(planExactGeneratedTreeCutRetry({ok:false,reason:'prestige-cut-depth',at},[at],()=>assert.fail('duplicate retry')).ok,false);
});
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import {openVillagePlacementStage,villagePlacementStageScope} from '../src/civilization/placement-stage.mjs';import {draftVillagePlacementStorage,readVillagePlacementSave} from '../src/civilization/placement-save-repair.mjs';import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';import {planGeneratedTreeClearance,generatedTreeClearanceView} from '../src/civilization/prestige-generated-trees.mjs';import {readSettlementPlotBearing} from '../src/civilization/site-discovery.mjs';
test('actual Elderwillow depth refusal is whole source canopy, not five-deep dirt; owner, source and water-state guards remain',()=>{
 const raw=fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-14/ordinary-eastern-forest-v1246-stock-entry/wide-native-stage-pair.json.gz',import.meta.url));assert.equal(createHash('sha256').update(raw).digest('hex'),'de6079686cda4ddcd4dc7b2df129b21949bfafe58b031257f8e1597a925bd4bf');
 const pair=JSON.parse(gunzipSync(raw)),scope=villagePlacementStageScope(pair.placement),before=openVillagePlacementStage(pair.placement,scope).stage.before,storage=draftVillagePlacementStorage(scope.seed,before),{world}=openM2World(storage,planM2WorldChoice(String(scope.seed)));mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
 const at=[-1868,13,1089],fit={ok:false,at,reason:'prestige-cut-depth'},held=(x,y,z)=>x>=-1930&&x< -1893&&z>=1065&&z<1107,plan=(w,reservedAt)=>probes=>planGeneratedTreeClearance(w,{probes,reservedAt,biome:'enchanted-forest'});
 assert.equal(world.get(...at),409);assert.deepEqual(readSettlementPlotBearing(world,at[0],at[2],'enchanted-forest'),{topY:6,id:405});assert.equal(world.get(at[0],12,at[2]),BLOCK.AIR);
 const real=planExactGeneratedTreeCutRetry(fit,[],plan(world,held));assert.equal(real.ok,true);assert.deepEqual(real.trees,[{owner:'enchanted-tree',family:'Enchanted tree',site:[-234,136],origin:[-1868,6,1091],cellCount:82}]);assert.equal(real.cells.length,82);
 assert.equal(generatedTreeClearanceView(world,real.cells).get(...at),BLOCK.AIR);assert.equal(world.get(...at),409);
 const other=real.cells.find(c=>c.at.join()!==at.join()).at;
 assert.equal(planExactGeneratedTreeCutRetry(fit,[],plan(world,(...p)=>held(...p)||p.join()===other.join())).reason,'reserved-generated-tree');
 const protectedWater=new Proxy(world,{get(target,key){if(key==='getPack2State')return (...p)=>p.join()===other.join()?{id:76,source:true}:target.getPack2State(...p);const v=target[key];return typeof v==='function'?v.bind(target):v;}});
 assert.equal(planExactGeneratedTreeCutRetry(fit,[],plan(protectedWater,held)).reason,'pack2-generated-tree');
 const changed=new Proxy(world,{get(target,key){if(key==='get')return (...p)=>p.join()===other.join()?BLOCK.DIRT:target.get(...p);const v=target[key];return typeof v==='function'?v.bind(target):v;}});
 assert.equal(planExactGeneratedTreeCutRetry(fit,[],plan(changed,held)).ok,false);
 const soil={...fit,at:[-1868,6,1089]};assert.equal(planExactGeneratedTreeCutRetry(soil,[],plan(world,held)).ok,false);
 assert.deepEqual(readVillagePlacementSave(storage,scope.seed,{includePack3:true}),before);
});
