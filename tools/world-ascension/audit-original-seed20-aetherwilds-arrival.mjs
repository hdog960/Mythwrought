import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const [checkout, output]=process.argv.slice(2);
const source=pathToFileURL(`${checkout}/src/`);
const [generators, profile, gateway, pack2, voxel, arrival, wildlife, height]=await Promise.all([
  'environment-ground.mjs','manual-biomes/profile-world.mjs','world-ascension/aetherwilds-gateway.mjs',
  'pack2-world.mjs','voxel.mjs','world-ascension/aetherwilds-arrival.mjs','world-ascension/aetherwilds-native-wildlife.mjs','world-height.mjs',
].map(path=>import(new URL(path,source))));
const {WORLD_ASCENSION_NATURAL_GATEWAY_COHORT_GENERATOR: generator,WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR: previous}=generators;
const {FourRegionWorld,fourRegionProfile,openAdmittedFourRegionWorld,restoreFourRegionWorld}=profile;
const compute=(seed,generator)=>new FourRegionWorld(seed,fourRegionProfile(seed,generator));
const options={allowSurveyedFrontierFallback:true,allowRotatedStairFallback:true};
const seed=20;
const registered=gateway.naturalFrontierGatewayForSeed(seed);
assert.equal(generator,registered.generator);
assert.deepEqual(registered.site,{x:-100,y:-26,z:147});
assert.equal(gateway.naturalFrontierGateway(seed,previous),null);
assert.equal(gateway.naturalFrontierGatewayForSeed(27206),null);
const prior=compute(seed,previous);
const candidate=openAdmittedFourRegionWorld(seed,generator,options);
assert.equal(candidate.generationProfile.generator,generator);
assert.deepEqual(candidate.celestialFrontierGate,prior.celestialFrontierGate);
assert.deepEqual(candidate.celestialFrontierRavine,prior.celestialFrontierRavine);
assert.deepEqual(candidate.generatedDungeonSite,prior.generatedDungeonSite);
assert.deepEqual(candidate.lowestUnderworldLanding,prior.lowestUnderworldLanding);
assert.deepEqual([...candidate.generatedUnderworldCutKeys()],[...prior.generatedUnderworldCutKeys()]);
const original=compute(30248,generators.WORLD_ASCENSION_NATURAL_GATEWAY_FRONTIER_GENERATOR);
assert.equal(original.aetherwildsGatewaySite.id,'aw:gateway:v2:30248:143:-28:114');
const {aetherwildsGatewaySite:site}=candidate;
assert.deepEqual(site,{id:'aw:gateway:v2:20:-100:-26:147',origin:registered.site,pedestal:{x:-100,y:-23,z:147},artifactEligible:true});
const world=new pack2.Pack2LiveWorld(candidate);
const edit=[42,240,-42];
assert.equal(world.set(...edit,voxel.BLOCK.STONE),true);
const reopened=restoreFourRegionWorld(world.save(),candidate.generationProfile);
assert.deepEqual(reopened.aetherwildsGatewaySite,site);
assert.deepEqual(reopened.save(),world.save());
const region=arrival.createAetherwildsArrival(seed,{generator});
const landing=region.arrival;
assert.deepEqual([landing.x,landing.feet,landing.z],[1928.5,38,-1296.5]);
assert.deepEqual([landing.rod.x,landing.rod.y,landing.rod.z],[1929,38,-1297]);
assert.equal(region.biomeAt(landing.x,landing.z),'verdant-highlands');
const stage=region.stageArrival();
assert.equal(stage.budget.owners,4);
assert.equal(stage.budget.bytes,1091880);
function ownerView(){
  const owned=new Set(stage.batch.map(mesh=>mesh.key));
  const requested=[];
  return {requested,resident:(x,y,z)=>owned.has(height.physicalRegionAt(x,y,z)?.key),
    requestHabitat(_pose,points){
      for(const point of points){
        const owner=height.physicalRegionAt(...point);
        if(owned.has(owner.key))continue;
        assert.ok(region.meshChunk(owner.cx,owner.cz,height.runtimeSectionForY(point[1])).byteLength);
        requested.push(owner.key);
        owned.add(owner.key);
      }
    }};
}
const view=ownerView();
const handle=()=>({}),noop=()=>{};
const gl={createProgram:handle,createShader:handle,deleteProgram:noop,deleteShader:noop,compileShader:noop,
  shaderSource:noop,attachShader:noop,linkProgram:noop,getUniformLocation:handle,
  getProgramParameter:()=>true,getShaderParameter:()=>true,drawArraysInstanced:noop,isContextLost:()=>false};
const active=wildlife.createAetherwildsWildlife(gl,region,view);
let actor, snapshot;
try{
  for(let frame=0;frame<3;frame++)active.advance({...landing,yaw:0,pitch:0},1/30);
  actor=active.snapshot().meadowGlider;
  assert.deepEqual(actor.originalHome,registered.meadowHome);
  snapshot=active.checkpoint();
  assert.ok(wildlife.validAetherwildsWildlife(snapshot,seed,generator));
}finally{active.close();}
const coldView=ownerView();
const cold=wildlife.createAetherwildsWildlife(gl,region,coldView,snapshot);
try{
  assert.deepEqual(cold.checkpoint(),snapshot);
  assert.deepEqual(cold.snapshot().meadowGlider.originalHome,registered.meadowHome);
  cold.advance({...landing,yaw:0,pitch:0},1/30);
}finally{cold.close();}
const report={seed,generator,site,landing,budget:stage.budget,actor,originalFrontierAndDungeonExact:true,
  historical30248GatewayRetained:true,exactNativeWildlifeCold:true,
  requestedNativeOwners:view.requested,coldRequestedNativeOwners:coldView.requested};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));
