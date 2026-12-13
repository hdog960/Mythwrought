import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
const [repo,builder,output]=process.argv.slice(2);
const load=path=>import(new URL(path,pathToFileURL(repo+'/')));
const source=path=>import(new URL(path,pathToFileURL(builder+'/')));
const [{openPinnedBuilderSources},{FourRegionWorld,fourRegionProfile},{Pack2LiveWorld},
  {discoverProceduralSettlementSite,readSettlementBearingColumn},{hearthPlotReservation,surveyHearthTownPlot},
  {createPlacementContract,planBuildingPlacement},{meshManual14Chunk,manual14ChunkKey},{traverseRetainedDescent},
  {mountSettlementConstruction,prepareSettlementMaterializer},{openVillageDraft,storageForVillageImage},{encodeVillagePlacementStage,openVillagePlacementStage},
  {openM2World,planM2WorldChoice},{findVillageConnection,verifyPavedVillageConnections},
  {prepareTownRoadPlacement},{pavedRoadPosition,VILLAGE_ROAD_PAVING_ID},
]=await Promise.all([
  load('tools/civilization/pinned-builder-sources.mjs'),load('src/manual-biomes/profile-world.mjs'),
  load('src/pack2-world.mjs'),load('src/civilization/site-discovery.mjs'),load('src/civilization/village-plot.mjs'),
  source('src/building-pool/unified/placement.mjs'),load('src/builder-assets/manual14-mesh.mjs'),
  load('src/living-underworld/retained-switchback-descent-route.mjs'),
  load('src/civilization/settlement-materializer.mjs'),load('tools/civilization/village-plot-replay.mjs'),
  load('src/civilization/placement-stage.mjs'),
  load('src/manual-biomes/m2-runtime-bridge.mjs'),
  load('src/civilization/village-connection.mjs'),load('src/civilization/road-placement.mjs'),
  load('src/civilization/village-road.mjs'),
]);
const {inherited,builderHead}=await openPinnedBuilderSources(builder);
const id='r3:lumberyard:desert:small:1',entry=inherited.get(id),version=entry.sourceVersion;
const bp=await inherited.inspectBlueprint(id,version);
const cells=bp.modules.flatMap(row=>row.cells);
assert.equal(createHash('sha256').update(JSON.stringify(bp)).digest('hex'),version);
assert.equal(cells.length,1806);
const seed=30231,generator='mythwrought-world-ascension-v55';
const newWorld=()=>new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
const original=newWorld(),site=discoverProceduralSettlementSite(original,-4,1);
assert.equal(site.biome,'desert');
assert.equal(site.classification,'town');
const {width,height,depth}=bp.envelope;
const foundations=bp.modules.find(m=>m.role==='foundation').cells.map(([x,y,z])=>[x,z]);
const portals=bp.openings.map(({x,y,z,facing})=>({at:[x,y,z],facing,road:true}));
const contract=createPlacementContract({canonicalId:id,sourceVersion:version,dimensions:[width,height,depth],
  foundations,entrances:portals,orientations:[0],surfaceKinds:['desert'],setbacks:1,maxFoundationDepth:4,
  maxSurfaceRise:4,maxFoundationCells:foundations.length*4});
const symbols=Object.fromEntries([...new Set(cells.map(c=>c[3]))].map(asset=>[asset,cells.filter(c=>c[3]===asset).length]));
assert.equal(symbols['pack1:002']+symbols['pack1:007']+symbols['pack1:010'],760);
const reference = JSON.parse(gunzipSync(await readFile(new URL(
  'docs/developer-checkpoints/evidence/2026-12-12/v876-pack1-lumberyard/native-lumberyard-compact.json.gz',
  pathToFileURL(repo+'/')))));
const {found} = reference;
const [originX,originY,originZ] = found.origin;
const surveyed = surveyHearthTownPlot(original,site,contract,planBuildingPlacement,{
  centers:[[originX+Math.floor(width/2),originY,originZ+Math.floor(depth/2)]],
  radius:1,stride:1,tradeApproach:true,
  acceptPlacement:({plan})=>plan.origin.every((value,axis)=>value===found.origin[axis])
});
const plot = surveyed.candidate;
assert.ok(plot, 'The exact original lumberyard did not pass the native survey');
assert.deepEqual(plot.plan.bounds,found.bounds);
assert.equal(plot.plan.foundationCells,found.foundationCells);
assert.deepEqual(plot.approaches[0].toReversed(),found.route.slice(0,5));
const {storage,staged:live} = await openVillageDraft(original, undefined, {allowCompactPack1:true});
const scope = found.scope;
const catalog = {loadBlueprint(canonicalId, request) {
  return canonicalId === id && request.version === version && request.settlement === 'town' ? bp : null;
}};
const prepare = (candidate, candidateCatalog = catalog) => prepareSettlementMaterializer({
  world:live,survey:{site,isCurrent:()=>true,plots:[{candidate}]},catalog:candidateCatalog
});
await assert.rejects(prepare({...plot,plan:{...plot.plan,turns:1}}),/requires the source pose/);
await assert.rejects(prepare({...plot,plan:{...plot.plan,sourceVersion:'0'.repeat(64)}}),/catalog did not admit/);
const invalid = structuredClone(bp);
invalid.modules[0].cells[0][3] = 'pack5:023';
await assert.rejects(prepare(plot,{loadBlueprint:()=>invalid}),/needs a verified material and orientation/);
const materializer = await prepare(plot);
const draft = materializer.stage(storage);
assert.equal(draft.ok,true);
const {stage} = openVillagePlacementStage(draft.record,scope);
assert.ok(stage);
const {world:cold,source:coldSource} = openM2World(storageForVillageImage(seed,stage.staged),planM2WorldChoice(String(seed)));
assert.equal(coldSource,'primary');
const coldLayers = mount(cold, stage.staged);
assert.deepEqual({base:cold.save(),pack2:cold.pack2Snapshot(),manual14:coldLayers.manual14.snapshot()},found.saved);
const {staged:warm,layers:warmLayers} = await openVillageDraft(original,undefined,{allowCompactPack1:true});
materializer.place(warm,warmLayers);
const sectionMeshes = (layer,key) => meshManual14Chunk(layer,...key.split(',').map(Number));
function triangleHashes(vertices) {
  const bytes = Buffer.from(vertices.buffer,vertices.byteOffset,vertices.byteLength);
  const size = 3 * 9 * Float32Array.BYTES_PER_ELEMENT;
  const triangles = [];
  for(let i=0;i<bytes.length;i+=size)triangles.push(bytes.subarray(i,i+size).toString('hex'));
  return triangles.sort();
}
for (const {key,hash,vertices,instances,compact} of found.meshes) {
  const written = sectionMeshes(warmLayers.manual14.layer,key);
  const reopened = sectionMeshes(coldLayers.manual14.layer,key);
  assert.equal(createHash('sha256').update(Buffer.from(written.opaque.buffer)).digest('hex'),hash);
  assert.deepEqual([reopened.vertices,reopened.instances,reopened.compactPack1],[vertices,instances,compact]);
  assert.deepEqual(triangleHashes(reopened.opaque),triangleHashes(written.opaque));
  assert.deepEqual(reopened.transparent,written.transparent);
}
const route = found.route.map(([x,feet,z])=>({x,feet,z}));
assert.deepEqual(traverseRetainedDescent(cold,route),found.forward);
assert.deepEqual(traverseRetainedDescent(cold,route.toReversed()),found.reverse);
assert.equal(live.edits.size,0);
function mount(world, image) {
  return mountSettlementConstruction(world,storageForVillageImage(seed,image),{allowCompactPack1:true});
}
async function rehearseBrassfanCompound() {
  const archive = 'assets/civilization/seed30231-v55-brassfan/';
  const {review} = await load(archive+'review.mjs');
  const bytes = gunzipSync(await readFile(new URL(archive+'paving.json.gz',pathToFileURL(repo+'/'))));
  const sha = value => createHash('sha256').update(value).digest('hex');
  assert.equal(sha(bytes),review.pavedStageSha256);
  const {stage:prior} = openVillagePlacementStage(bytes.toString('utf8'),scope);
  const open = image => {
    const storage = storageForVillageImage(seed,image);
    const {world,source} = openM2World(storage,planM2WorldChoice(String(seed)));
    assert.equal(source,'primary');
    const layers = mountSettlementConstruction(world,storage,{allowCompactPack1:true});
    return {world,storage,layers};
  };
  const old = open(prior.staged);
  const compound = await prepareSettlementMaterializer({
    world:old.world,survey:{site,isCurrent:()=>true,plots:[{candidate:plot}]},catalog,priorSave:prior.staged
  });
  const placement = compound.stage(old.storage);
  assert.equal(placement.ok,true);
  const combined = open(openVillagePlacementStage(placement.record,scope).stage.staged);
  assert.equal(combined.layers.manual14.layer.size(),old.layers.manual14.layer.size()+760);
  const preserved = new Set(prior.road.map(({at:[x,,z]}) => [x,z].join(',')));
  const yard = hearthPlotReservation(plot);
  const [originX,,originZ] = prior.plots[0].origin;
  const inn = await inherited.inspectBlueprint(prior.plots[0].canonicalId,prior.plots[0].sourceVersion);
  assert.equal(sha(JSON.stringify(inn)),prior.plots[0].sourceVersion);
  const {width:innWidth,depth:innDepth} = inn.footprint;
  const reserved = (x,z) => yard(x,z) || preserved.has([x,z].join(',')) ||
    x >= originX && x < originX+innDepth && z >= originZ && z < originZ+innWidth;
  const start = plot.approaches[0].at(-1);
  const refusals = [];
  for(const {at:[x,y,z]} of prior.road.slice(0,12)){
    const end = [x,y+1,z];
    const link = findVillageConnection(combined.world,site,start,end,reserved,
      {bearingColumnAt:(x,z)=>readSettlementBearingColumn(original,x,z)});
    if(!link?.forward.ok||!link.reverse.ok){
      refusals.push({end,state:'native-connection',forward:link?.forward,reverse:link?.reverse});
      continue;
    }
    const paving = prepareTownRoadPlacement({getWorld:()=>combined.world,storage:combined.storage,site,
      plots:[...prior.plots,plot.plan],routes:[link.route],reserved,retainNaturalApproaches:true,verifyNavigation:true});
    if(!paving.ok){refusals.push({end,...paving});continue;}
    const {stage:final} = openVillagePlacementStage(paving.record,scope);
    const reopened = open(final.staged);
    assert.deepEqual(verifyPavedVillageConnections(reopened.world,[link.route]),{ok:true});
    const nativeRows = rows => new Set(rows.map(row=>JSON.stringify(row)));
    const oldBase = old.world.save().edits;
    const finalBase = nativeRows(reopened.world.save().edits);
    const oldPack2 = old.world.pack2Snapshot().cells;
    const finalPack2 = nativeRows(reopened.world.pack2Snapshot().cells);
    for (const row of oldBase) assert.ok(finalBase.has(JSON.stringify(row)));
    for (const row of oldPack2) assert.ok(finalPack2.has(JSON.stringify(row)));
    for (const row of old.layers.manual14.snapshot().entries)
      assert.deepEqual(reopened.layers.manual14.layer.get(row.at),old.layers.manual14.layer.get(row.at));
    assert.deepEqual(traverseRetainedDescent(reopened.world,route),found.forward);
    assert.deepEqual(traverseRetainedDescent(reopened.world,route.toReversed()),found.reverse);
    const sections = [...new Set(reopened.layers.manual14.snapshot().entries.map(row=>manual14ChunkKey(row.at)))].sort();
    const vertices = sections.map(key=>[key,sectionMeshes(reopened.layers.manual14.layer,key).vertices]);
    assert.ok(vertices.every(([,count])=>count<=12000));
    const extension = 'lumberyard-01';
    const extensionRecord = encodeVillagePlacementStage({
      ...scope, plans:final.plots, before:prior.staged, staged:final.staged, extension,
    });
    assert.deepEqual(openVillagePlacementStage(extensionRecord,scope).stage.staged,final.staged);
    const stand = ([x,feet,z]) => [x+.5,reopened.world.get(x,feet-1,z)===VILLAGE_ROAD_PAVING_ID
      ?pavedRoadPosition(reopened.world,x,feet,z).feet:feet,z+.5];
    const branch = link.route.toReversed().map(stand);
    const fullRoute = [...branch,...found.route.slice(1).map(stand)];
    const manualByKey = new Map(reopened.layers.manual14.snapshot().entries.map(row=>[row.at.join(','),row]));
    const originalGeometry = cells.map(([x,y,z,asset]) => {
      const at = [x,y,z].map((coordinate,axis)=>coordinate+plot.plan.origin[axis]);
      const manual = manualByKey.get(at.join(','));
      if(asset.startsWith('pack1:'))assert.ok(manual);
      else assert.equal(manual,undefined);
      return {at,asset,id:manual?.numericId??reopened.world.get(...at),...(manual?{orientation:manual.orientation}:{})};
    });
    assert.equal(originalGeometry.length,1806);
    assert.equal(originalGeometry.filter(row=>Object.hasOwn(row,'orientation')).length,760);
    return {state:'native-compound-draft',priorPavingSha256:review.pavedStageSha256,priorRoadCells:prior.road.length,
      sourcePlots:final.plots,refusals,newRoadCells:final.road.length,roadRoute:link.route,vertices,
      extensionRecord,extensionSha256:sha(extensionRecord),fullRoute,approachIndex:branch.length-1,
      originalGeometry,cobbles:final.road,
      preservedArchive:{baseEdits:oldBase.length,pack2Cells:oldPack2.length,manual14:old.layers.manual14.layer.size()},
      recordSha256:sha(paving.record),productionAdmitted:false};
  }
  return {state:'no-qualified-branch-in-tested-candidates',priorPavingSha256:review.pavedStageSha256,refusals,
    originalGeometryCoexisted:true,productionAdmitted:false};
}
const compound = await rehearseBrassfanCompound();
const report={builderHead,id,version,symbols,protectedSourceUnchanged:true,nativePlacementPassed:Boolean(found),
  sourceDefaultOrientationPending:true,productionAdmitted:false,exactPoseRefusals:surveyed.refusals,found,
  sharedMaterializer:{matchesV876NativeAndCold:true,coldTriangleOrderIndependent:true,unadmittedVersionRefused:true,rotatedSourceRefused:true,
    unresolvedMaterialRefused:true,recordSha256:createHash('sha256').update(draft.record).digest('hex')},compound};
await writeFile(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({builderHead,id,version,origin:found.origin,sourceCells:found.exactCells,manualCells:found.manualRows,
  compound:{state:compound.state,priorRoadCells:compound.priorRoadCells,newRoadCells:compound.newRoadCells,
    coursePositions:compound.fullRoute?.length,extensionSha256:compound.extensionSha256,refusals:compound.refusals}}));
if (compound.state !== 'native-compound-draft') process.exitCode = 1;
