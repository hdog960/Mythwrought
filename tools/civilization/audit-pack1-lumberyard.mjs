import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const [repo,builder,output]=process.argv.slice(2);
const load=path=>import(new URL(path,pathToFileURL(repo+'/')));
const source=path=>import(new URL(path,pathToFileURL(builder+'/')));
const [{openPinnedBuilderSources},{FourRegionWorld,fourRegionProfile},{Pack2LiveWorld},
  {discoverProceduralSettlementSite},{surveyHearthTownPlot},{rankFoundationCenters},
  {createPlacementContract,planBuildingPlacement},{tradePlacementTransform},
  {meshManual14Chunk,manual14ChunkKey,validateManual14ChunkBudgets},{resolveManualFivePackAsset},
  {createManual14Layer},{biome130Block},{BLOCK,collides},{traverseRetainedDescent},
]=await Promise.all([
  load('tools/civilization/pinned-builder-sources.mjs'),load('src/manual-biomes/profile-world.mjs'),
  load('src/pack2-world.mjs'),load('src/civilization/site-discovery.mjs'),load('src/civilization/village-plot.mjs'),
  load('tools/civilization/foundation-survey-centers.mjs'),source('src/building-pool/unified/placement.mjs'),
  load('src/civilization/trade-materializer.mjs'),load('src/builder-assets/manual14-mesh.mjs'),
  load('src/builder-assets/manual-five-pack.mjs'),load('src/builder-assets/manual14-layer.mjs'),
  load('src/biome130-registry.mjs'),load('src/voxel.mjs'),load('src/living-underworld/retained-switchback-descent-route.mjs'),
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
const best=rankFoundationCenters(original,site,contract,new Map(),{reach:site.radius*5,limit:8,separation:10});
const attemptData={};
let found;
const manual=cells.filter(c=>c[3].startsWith('pack1:')).map(([x,y,z,asset])=>{
  const shape=resolveManualFivePackAsset(asset);
  return {local:[x,y,z],asset,numericId:shape.numericId,sourcePack:1,orientation:shape.orientation,variant:shape.variant,shape};
});
assert.equal(manual.length,760);
const symbols=Object.fromEntries([...new Set(cells.map(c=>c[3]))].map(asset=>[asset,cells.filter(c=>c[3]===asset).length]));
function place(candidate){
  const at=tradePlacementTransform({extents:{x:width,z:depth}},candidate.plan);
  const rows=manual.map(({local,...row})=>({...row,at:at(local)}));
  try{validateManual14ChunkBudgets(rows,{allowCompactPack1:true});}catch(error){return error.message;}
  const world=newWorld();
  const layer=createManual14Layer(world,{allowCompactPack1:true});
  world.manual14Layer=layer;world.manual14Collision=layer.collision;
  for(const {x,z,fromY,toYExclusive} of [...candidate.plan.foundation,...candidate.approachFill])
    for(let y=fromY;y<toYExclusive;y++)assert.ok(world.get(x,y,z)===BLOCK.AIR&&world.set(x,y,z,BLOCK.STONE));
  for(const [x,y,z,asset] of cells){
    if(asset.startsWith('pack1:'))continue;
    const cell=at([x,y,z]);
    assert.equal(world.get(...cell),BLOCK.AIR);
    if(asset==='builtin:stone'||asset==='builtin:wood'){
      assert.ok(world.set(...cell,asset==='builtin:stone'?BLOCK.STONE:BLOCK.WOOD));
    }else if(asset.startsWith('biome130:')){
      assert.ok(world.set(...cell,biome130Block(asset).blockId));
    }else if(asset.startsWith('pack2:')){
      const shape=resolveManualFivePackAsset(asset);
      assert.ok(world.placePack2(...cell,shape.numericId,{rotation:shape.orientation}));
    }else throw Error('No original asset mapping: '+asset);
  }
  try{assert.equal(layer.placeMany(rows),760);}catch(error){return error.message;}
  const route=candidate.approaches[0].toReversed();
  for(let z=21;z>=10;z--){
    const [x,y,pz]=at([12,2,z]);
    const feet=[y,y-.5,y+.5].find(feet=>!collides(world,x+.5,feet,pz+.5)&&collides(world,x+.5,feet-.03,pz+.5));
    if(feet===undefined)return 'Original approach or plaza headroom is blocked';
    route.push([x,feet,pz]);
  }
  const forward=traverseRetainedDescent(world,route.map(([x,feet,z])=>({x,feet,z})));
  const reverse=traverseRetainedDescent(world,route.toReversed().map(([x,feet,z])=>({x,feet,z})));
  if(!forward.ok||!reverse.ok)return 'Native route: '+(forward.reason||reverse.reason);
  const keys=[...new Set(rows.map(row=>manual14ChunkKey(row.at)))].sort();
  const meshes=keys.map(key=>{
    const mesh=meshManual14Chunk(layer,...key.split(',').map(Number));
    assert.ok(mesh.vertices<=12000);
    return {key,vertices:mesh.vertices,compact:mesh.compactPack1,instances:mesh.instances,
      hash:createHash('sha256').update(Buffer.from(mesh.opaque.buffer)).digest('hex')};
  });
  return {scope:{seed,generator,site:site.id},origin:candidate.plan.origin,bounds:candidate.plan.bounds,
    exactCells:cells.length,manualRows:rows.length,foundationCells:candidate.plan.foundationCells,route,forward,reverse,meshes,
    saved:{base:world.save(),pack2:world.pack2Snapshot(),manual14:layer.snapshot()}};
}
const surveyed=surveyHearthTownPlot(original,site,contract,planBuildingPlacement,{centers:best,radius:22,stride:2,
  tradeApproach:true,acceptPlacement(candidate){
    try{
      const result=place(candidate);
      if(typeof result==='object'){found=result;return true;}
      attemptData[result]=(attemptData[result]??0)+1;return false;
    }catch(error){
      attemptData[error.message]=(attemptData[error.message]??0)+1;return false;
    }
  }});
const report={builderHead,id,version,symbols,protectedSourceUnchanged:true,nativePlacementPassed:Boolean(found),
  sourceDefaultOrientationPending:true,productionAdmitted:false,rejected:{...surveyed.refusals,...attemptData},found};
await writeFile(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({...report,found:found&&{origin:found.origin,route:found.route.length,meshes:found.meshes}}));
