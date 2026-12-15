import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openPinnedBuilderSources,readPinnedBlueprint} from './pinned-builder-sources.mjs';
import {originalModulePlacement,verifyOriginalModuleNavigation} from './original-module-placement.mjs';
import {storageForVillageImage} from './village-plot-replay.mjs';
import {openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {discoverProceduralSettlementSite,settlementRegionContains} from '../../src/civilization/site-discovery.mjs';
import {scanHearthPlot} from '../../src/civilization/village-plot.mjs';
import {mountSettlementConstruction,prepareSettlementMaterializer,originalModuleStaticPlacements} from '../../src/civilization/settlement-materializer.mjs';
import {validateHearthManual14Budget} from '../../src/civilization/hearth-materializer.mjs';
import {Manual14ChunkBudgetExceeded,manual14ChunkKey,meshManual14Chunk} from '../../src/builder-assets/manual14-mesh.mjs';
import {resolveManualFivePackAsset} from '../../src/builder-assets/manual-five-pack.mjs';
import {isSettlementSizeEligible} from '../../src/civilization/settlement-catalog-offer.mjs';
import {hasWalkableSettlementEntrance} from '../../src/civilization/village-connection.mjs';
import {meshChunk} from '../../src/voxel.mjs';
import {composeTerrainMesh} from '../../src/terrain-mesh-composition.mjs';
import {inspectOriginalBlacksmithWorkplace} from '../../src/civilization/original-blacksmith-workplace.mjs';
import {createM7MobCollisionReader} from '../../src/mobs/ecosystem-world-geometry.mjs';
import {createWorldQuery} from '../../src/mobs/world-query.mjs';
import {ELDERWOOD_WORKERS} from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import {desertBlacksmithStockPolicy} from '../../src/age-of-discovery/commerce-settlement.mjs';
import {walkResidentRoute} from './resident-route-traversal.mjs';

// node tools/civilization/audit-original-small-blacksmith-town.mjs <pinned-builder> <new-report.json> [authenticated-transfer-cache]
const [builder,output,cache]=process.argv.slice(2),start=performance.now(),hash=b=>createHash('sha256').update(b).digest('hex');
assert.ok(builder&&output);
const hashView=view=>hash(Buffer.from(view.buffer,view.byteOffset,view.byteLength));
const {sources,inherited,builderHead,builderTree}=await openPinnedBuilderSources(builder);
const id='r3:blacksmith:desert:small:1',pin=sources.get(id),{blueprint,archiveRead}=await readPinnedBlueprint(inherited,pin,cache);
const {createPlacementContract,planBuildingPlacement}=await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')));
const exactFile='docs/developer-checkpoints/evidence/2026-12-14/ordinary-desert-town-v1076-native-stages.json.gz';
const archive=readFileSync(new URL('../../'+exactFile,import.meta.url)),sourceStage=JSON.parse(gunzipSync(archive)).placement;
assert.equal(hash(sourceStage),'f5369df8f56efd53c1743c9e7ae3bf9393436cf4b77989b29627839a1fbb9e35');
const scope=villagePlacementStageScope(sourceStage),{stage}=openVillagePlacementStage(sourceStage,scope);
const storage=storageForVillageImage(scope.seed,stage.before);
const opened=openM2World(storage,planM2WorldChoice(String(scope.seed)));
assert.equal(opened.source,'primary');
const world=opened.world,region=scope.site.split(':').slice(-2).map(Number);
const site=discoverProceduralSettlementSite(world,...region);
assert.ok(site.id===scope.site&&site.biome==='desert'&&site.classification==='town');
assert.ok(isSettlementSizeEligible(site.classification,inherited.get(id).size));
mountSettlementConstruction(world,storage,{allowCompactPack1:true});
const snapshot=()=>readVillagePlacementSave(storage,scope.seed,{includePack3:Object.hasOwn(stage.before,'pack3')});
const before=snapshot();
const cells=originalModuleStaticPlacements(blueprint,pin.version),contract=createPlacementContract(originalModulePlacement(blueprint,pin.version,site.biome));
const manual=cells.filter(row=>/^pack[14]:/.test(row.asset)), candidates=[];
const area=12;
const scan=scanHearthPlot(world,site,contract,planBuildingPlacement,'town',{
 radius:area,stride:2,includeFineAlignments:true,tradeApproach:true,
 isReserved:(x,z)=>!settlementRegionContains(...region,x,z),
 screenPose(pose){
  try{validateHearthManual14Budget(manual,pose,at=>at.map((v,i)=>v+pose.origin[i]),true);return true;}
  catch(error){if(error instanceof Manual14ChunkBudgetExceeded)return error.message;throw error;}
 },
 acceptPlacement(candidate){candidates.push(candidate);return candidates.length===4;}
});
let next=scan.next();while(!next.done)next=scan.next();
const observations=[];
for(const candidate of candidates){
 const {plan}=candidate;
 try{
  let readback;
  const verifier=await prepareSettlementMaterializer({world,survey:{site,plots:[{candidate}],isCurrent:()=>true},
   catalog:{loadBlueprint:(canonicalId,request)=>canonicalId===id&&request.version===pin.version&&request.settlement==='town'?blueprint:null}});
  const result=verifier.stage(storage,value=>readback=value);
  assert.ok(result.ok,JSON.stringify(result));
  const mounted=openVillagePlacementStage(result.record,scope).stage;
  assert.deepEqual(readVillagePlacementSave(readback.storage,scope.seed,{includePack3:Object.hasOwn(mounted.staged,'pack3')}),mounted.staged);
  const cold=openM2World(readback.storage,planM2WorldChoice(String(scope.seed))).world;
  const layers=mountSettlementConstruction(cold,readback.storage,{allowCompactPack1:true});
  layers.validateUpperFurnishings();
  for(const row of manual){
   const at=row.at.map((value,axis)=>value+plan.origin[axis]);
   const receiving=resolveManualFivePackAsset(row.asset,row);
   const actual=layers.manual14.layer.get(at);
   assert.deepEqual([actual.asset,actual.orientation,actual.variant,actual.shape.collisionBoxes],
     [row.asset,receiving.orientation,receiving.variant,receiving.collisionBoxes]);
  }
  const originalKeys=new Set(manual.map(row=>manual14ChunkKey(row.at.map((v,i)=>v+plan.origin[i]))));
  const indexed=[];
  for(const key of originalKeys){
   const xyz=key.split(',').map(Number),fittings=meshManual14Chunk(layers.manual14.layer,...xyz);
   if(!fittings.indexedOpaque)continue;
   const base=meshChunk(cold,...xyz),draw=composeTerrainMesh(base,layers.pack3?.runtime,fittings.opaque,null,...xyz,
    fittings.packedOpaque,fittings.indexedOpaque);
   indexed.push({key,section:xyz[2],bytes:draw.vertices.byteLength+draw.indices.byteLength,manualInputs:fittings.indexedOpaque.indices.length,
    vertexBytes:draw.vertices.byteLength,indexBytes:draw.indices.byteLength,indexCount:draw.indices.length,
    vertexSha256:hashView(draw.vertices),indexSha256:hashView(draw.indices)});
  }
  const publicEntrance=hasWalkableSettlementEntrance(cold,candidate);
  let navigation,navRefusal;
  try{navigation=verifyOriginalModuleNavigation(cold,blueprint,plan);}catch(error){navRefusal=error.message;}
  let workday=null;
  const workplace=inspectOriginalBlacksmithWorkplace(cold,blueprint,plan);
  if(workplace){
   const {species}=ELDERWOOD_WORKERS.find(({id})=>id==='aw:seed-trader');
   const smith={...species,movement:{...species.movement,stepHeight:0}};
   const query=createWorldQuery(createM7MobCollisionReader(cold),{resident:()=>true});
   workday={...workplace,forward:walkResidentRoute(query,workplace.route,scope.seed,smith),
    reverse:walkResidentRoute(query,workplace.route.toReversed(),scope.seed,smith),
    registeredStockPolicy:desertBlacksmithStockPolicy(id)??null};
  }
  const obs={origin:plan.origin,turns:plan.turns,foundationCells:plan.foundationCells,state:'private-native-original-mounted',
   exactStageSha256:hash(result.record),indexed,publicEntrance,entrances:plan.entrances,nativeApproaches:candidate.approaches,
   navigation,navRefusal,workday};
  observations.push(obs);
  if(indexed.some(row=>row.section===0)){
   writeFileSync(output+'.placement.json',result.record,{flag:'wx'});
   break;
  }
 }catch(error){observations.push({origin:plan.origin,turns:plan.turns,state:'native-refusal',reason:error.message,kind:error.name});}
}
assert.deepEqual(snapshot(),before);
writeFileSync(output,JSON.stringify({scope,site, original:id,sourceVersion:pin.version,builderHead,builderTree,archiveRead,
 previous:{path:exactFile,sha256:hash(archive),beforeSha256:hash(JSON.stringify(stage.before))},
 selectedRadius:area,attempts:next.value.attempts,refusals:next.value.refusals,observations,
 productionQualified:false,functionalQualified:false,elapsedMs:Math.round(performance.now()-start)},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({site:site.id,attempts:next.value.attempts,refusals:next.value.refusals,observations}));
