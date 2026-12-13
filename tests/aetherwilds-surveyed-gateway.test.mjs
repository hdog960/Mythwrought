import assert from 'node:assert/strict';
import test from 'node:test';
import {traverseRetainedDescent} from '../src/living-underworld/retained-switchback-descent-route.mjs';
import {auditGatewayConnectors} from '../dev-recovery/aetherwilds-gateway-connectors.mjs';
import {gatewayBlueprint} from '../src/aetherwilds/gateway.mjs';
import {WORLD_ASCENSION_AETHERWILDS_DREAMWOOD_GENERATOR,WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_WILDLIFE_GENERATOR,WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR,WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR,
  WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR,WORLD_ASCENSION_VERDANT_FRONTIER_GENERATOR,
  WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR} from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {BLOCK,collides} from '../src/voxel.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {createAetherwildsArrival} from '../src/world-ascension/aetherwilds-arrival.mjs';
import {createAetherwildsWildlife,validAetherwildsWildlife} from '../src/world-ascension/aetherwilds-native-wildlife.mjs';
import {aetherwildsMiningFamily,observeAetherwildsHarvest} from '../src/world-ascension/aetherwilds-local-harvest.mjs';
import {createAetherwildsPositionOwner} from '../src/world-ascension/aetherwilds-position.mjs';
import {observeAetherwildsPedestal} from '../src/world-ascension/aetherwilds-relic-claim.mjs';
import {aetherwildsRodFootprint,aetherwildsRodPair} from '../src/world-ascension/aetherwilds-rod.mjs';

for(const {seed,previous,home} of [
  {seed:39092,previous:WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR,home:[353.5,32,-583.5]},
  {seed:38612,previous:WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR,home:[480.5,24,-445.5]},
])test(`Verdant gateway and original Frontier share seed ${seed}`,()=>{
  const generator=WORLD_ASCENSION_VERDANT_FRONTIER_GENERATOR,profile=fourRegionProfile(seed,generator);
  const original=new FourRegionWorld(seed,fourRegionProfile(seed,previous));
  const frontier=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR));
  const combined=new FourRegionWorld(seed,profile);
  const site=original.aetherwildsGatewaySite;
  assert.ok(site?.artifactEligible&&frontier.celestialFrontierGate&&frontier.celestialFrontierRavine);
  assert.deepEqual(combined.aetherwildsGatewaySite,site);
  assert.deepEqual(combined.generatedDungeonSite,original.generatedDungeonSite);
  assert.deepEqual(combined.lowestUnderworldLanding,original.lowestUnderworldLanding);
  assert.deepEqual([...combined.generatedUnderworldCutKeys()],[...original.generatedUnderworldCutKeys()]);
  assert.deepEqual(combined.celestialFrontierGate,frontier.celestialFrontierGate);
  assert.deepEqual(combined.celestialFrontierRavine,frontier.celestialFrontierRavine);
  const {x,y,z}=site.origin;
  for(let dx=-9;dx<=9;dx++)for(let dy=-3;dy<=9;dy++)for(let dz=-9;dz<=9;dz++)
    assert.equal(combined.get(x+dx,y+dy,z+dz),original.get(x+dx,y+dy,z+dz));
  const reopened=restoreFourRegionWorld(combined.save(),profile);
  assert.deepEqual(reopened.save(),original.save());
  assert.deepEqual(reopened.aetherwildsGatewaySite,site);
  assert.deepEqual(reopened.celestialFrontierGate,frontier.celestialFrontierGate);
  assert.deepEqual(new Pack2LiveWorld(reopened).pack2Snapshot(),new Pack2LiveWorld(original).pack2Snapshot());

  const originalTerrain=createAetherwildsArrival(seed,{generator:previous});
  const combinedTerrain=createAetherwildsArrival(seed,{generator});
  assert.deepEqual(combinedTerrain.arrival,originalTerrain.arrival);
  assert.deepEqual(combinedTerrain.stageArrival(),originalTerrain.stageArrival());
  const handle=()=>({}),noop=()=>{};
  const gl={
    createProgram:handle,createShader:handle,deleteProgram:noop,deleteShader:noop,compileShader:noop,
    shaderSource:noop,attachShader:noop,linkProgram:noop,getUniformLocation:handle,
    getProgramParameter:()=>true,getShaderParameter:()=>true,drawArraysInstanced:noop,isContextLost:()=>false,
  };
  const view={resident:()=>true,requestHabitat:noop};
  const {x:playerX,feet,z:playerZ}=originalTerrain.arrival;
  const pose={x:playerX,feet,z:playerZ,yaw:0,pitch:0};
  const animals=createAetherwildsWildlife(gl,originalTerrain,view);
  animals.advance(pose,1/30);
  const checkpoint=animals.checkpoint();
  assert.ok(checkpoint);
  assert.deepEqual(animals.snapshot().meadowGlider.originalHome,home);
  assert.ok(validAetherwildsWildlife(checkpoint,seed,generator));
  const recovered=createAetherwildsWildlife(gl,combinedTerrain,view,checkpoint);
  assert.deepEqual(recovered.checkpoint(),checkpoint);
  recovered.close();
  animals.close();
});

test('surveyed seed -757 mounts the native gateway and stable rod pair without rewriting the earlier profile',()=>{
  const seed=-757;
  const profile=fourRegionProfile(seed,'mythwrought-world-ascension-v58');
  const oldProfile=fourRegionProfile(seed,WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR);
  const ordinary=new FourRegionWorld(seed,oldProfile);
  const base=new FourRegionWorld(seed,profile),world=new Pack2LiveWorld(base);
  const reviewed=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR));
  const reviewedWorld=new Pack2LiveWorld(reviewed);
  const site=base.aetherwildsGatewaySite;
  assert.equal(site.id,'aw:gateway:v2:-757:96:-28:155');
  assert.equal(site.artifactEligible,true);
  assert.equal(ordinary.aetherwildsGatewaySite,undefined);
  assert.deepEqual(base.lowestUnderworldLanding,ordinary.lowestUnderworldLanding);
  assert.deepEqual(base.generatedDungeonSite,ordinary.generatedDungeonSite);
  assert.deepEqual(base.save().edits,[]);
  assert.deepEqual(reviewed.aetherwildsGatewaySite,site);
  assert.deepEqual(reviewed.lowestUnderworldLanding,ordinary.lowestUnderworldLanding);
  assert.deepEqual(reviewed.generatedDungeonSite,ordinary.generatedDungeonSite);
  assert.deepEqual(reviewed.save().edits,[]);

  for(const {x,y,z,material} of gatewayBlueprint().cells){
    const cell=[site.origin.x+x,site.origin.y+y,site.origin.z+z];
    const original=world.get(...cell),current=reviewedWorld.get(...cell);
    assert.equal(base.aetherwildsGatewayMaterial(original)?.symbol,'aw:'+material);
    assert.equal(current,original);
  }
  const blueprint=gatewayBlueprint();
  const materials=[...new Set(blueprint.cells.map(cell=>'aw:'+cell.material))]
    .map(id=>({id,solid:true,boxes:[[0,0,0,1,1,1]]}));
  const exposedRoute=[
    [121,2,204],[121,1,203],[120,1,202],[120,0,201],[119,0,200],
    [119,-1,199],[118,-1,198],[118,-2,197],[118,-3,196]
  ].map(([x,feet,z])=>({x,feet,z}));
  const mouth=exposedRoute.at(-1);
  const anchor={x:104,feet:-27,z:161};
  const projected=auditGatewayConnectors(new Pack2LiveWorld(ordinary),site.origin,blueprint,materials,
    anchor,mouth,[60,160,110,210,-35,10]);
  const {x:surfaceX,feet:surfaceY,z:surfaceZ}=exposedRoute[0];
  for(let y=surfaceY+2;y<=46;y++)assert.equal(world.get(surfaceX,y,surfaceZ),BLOCK.AIR);
  for(const {route} of projected.routes){
    const course=[...exposedRoute,...projected.surfaceAccess.projected.route.slice(1),...route.slice(1)];
    for(const direction of [course,course.toReversed()]){
      const run=traverseRetainedDescent(world,direction);
      assert.equal(run.ok,true,JSON.stringify(run));
    }
  }

  const player={x:site.origin.x+.5,feet:site.origin.y+1,z:site.origin.z+2.5,onGround:true};
  const eye=[player.x,player.feet+1.55,player.z];
  const target=[site.pedestal.x+.5,site.pedestal.y+.5,site.pedestal.z+.5];
  const direction=target.map((point,index)=>point-eye[index]);
  const length=Math.hypot(...direction);
  assert.equal(observeAetherwildsPedestal(world,player,eye,direction.map(value=>value/length),()=>true,()=>0)?.site,site);

  const destination=createAetherwildsArrival(seed,{generator:profile.generator});
  const {x,feet,z}=destination.arrival;
  assert.equal(collides(destination.world,x,feet,z),false);
  assert.equal(collides(destination.world,x,feet-.002,z),true);
  const pair=aetherwildsRodPair(site,destination.arrival);
  assert.equal(pair.id,'aw:pair:-757:96:-28:155');
  const [floor,rodTop,head]=aetherwildsRodFootprint(pair);
  assert.equal(base.aetherwildsGatewayMaterial(world.get(...floor))?.symbol,'aw:ancient-rune-masonry');
  assert.equal(world.get(...rodTop),BLOCK.AIR);
  assert.equal(world.get(...head),BLOCK.AIR);

  const cell=[42,240,-42];
  assert.ok(world.set(...cell,BLOCK.STONE));
  const saved=world.save();
  const reopened=restoreFourRegionWorld(saved,profile);
  assert.equal(reopened.get(...cell),BLOCK.STONE);
  assert.deepEqual(reopened.aetherwildsGatewaySite,site);
  assert.deepEqual(reopened.save(),saved);
});

test('native wildlife waits for the exact resident habitat and restores only through the new profile',()=>{
  const seed=-757,generator=WORLD_ASCENSION_AETHERWILDS_WILDLIFE_GENERATOR;
  const prof=fourRegionProfile(seed,generator);
  assert.equal(new FourRegionWorld(seed,prof).aetherwildsGatewaySite.id,'aw:gateway:v2:-757:96:-28:155');

  const terrain=createAetherwildsArrival(seed,{generator});
  const at=terrain.arrival,pose={x:at.x,feet:at.feet,z:at.z,yaw:0,pitch:0};
  const home=[315.5,31,1224.5],handle=()=>({}),noop=()=>{};
  const gl={
    createProgram:handle,createShader:handle,deleteProgram:noop,deleteShader:noop,compileShader:noop,
    shaderSource:noop,attachShader:noop,linkProgram:noop,getUniformLocation:handle,
    getProgramParameter:()=>true,getShaderParameter:()=>true,drawArraysInstanced:noop,isContextLost:()=>false,
  };
  let resident=false,requested;
  const view={
    resident:()=>resident,
    requestHabitat:(_pose,cells)=>{requested=cells;},
  };
  const animals=createAetherwildsWildlife(gl,terrain,view);
  assert.equal(animals.checkpoint(),null);
  animals.advance(pose,1/30);
  assert.ok(requested?.length);
  assert.equal(animals.snapshot().meadowGlider,null);
  resident=true;
  animals.advance({x:home[0],feet:home[1],z:home[2]},1/30);
  assert.equal(animals.snapshot().meadowGlider,null);
  animals.advance(pose,1/30);
  const glider=animals.snapshot().meadowGlider,checkpoint=animals.checkpoint();
  assert.deepEqual(glider.originalHome,home);
  assert.equal(glider.clearance,'clear');
  assert.equal(checkpoint.entities.length,1);
  assert.equal(validAetherwildsWildlife(checkpoint,seed),false);
  assert.equal(validAetherwildsWildlife(checkpoint,seed,generator),true);

  const owner=createAetherwildsPositionOwner('player',seed,()=>pose,()=>checkpoint,undefined,undefined,{generator});
  const record={crossingId:'crossing:1',pose,wildlife:checkpoint};
  assert.equal(owner.validate(record),true);
  const forged=structuredClone(record);
  forged.wildlife.entities[0].origin[0]+=1;
  assert.equal(owner.validate(forged),false);
  const reopened=createAetherwildsWildlife(gl,terrain,view,checkpoint);
  assert.equal(reopened.snapshot().meadowGlider.id,glider.id);
  assert.deepEqual(reopened.checkpoint(),checkpoint);
  requested=undefined;
  resident=false;
  reopened.advance(pose,1/30);
  assert.ok(requested?.length);
  assert.notEqual(reopened.snapshot().meadowGlider.clearance,'clear');
  resident=true;
  reopened.advance(pose,1/30);
  assert.equal(reopened.snapshot().meadowGlider.clearance,'clear');
  assert.equal(reopened.checkpoint().entities.length,1);
  reopened.close();
  animals.close();
});

test('surveyed Dreamwood is reachable and harvests only the original resident tree in the new profile',()=>{
  const seed=-757,generator=WORLD_ASCENSION_AETHERWILDS_DREAMWOOD_GENERATOR;
  const terrain=createAetherwildsArrival(seed,{generator}),world=terrain.world;
  const {x,feet,z}=terrain.arrival;
  const player={x,feet,z,yaw:-Math.PI/2,onGround:true,vX:0,vY:0,vZ:0};
  const stop=267.5;
  for(let frame=0;frame<1600&&player.x-stop>.13;frame++)stepPlayer(world,player,{forward:1},1/60);
  for(let frame=0;frame<18;frame++)stepPlayer(world,player,{},1/60);
  assert.ok(player.onGround&&Math.abs(player.x-stop)<.3&&Math.abs(player.feet-24)<.03);
  const cell=[264,24,1224],material='aw:dreamwood-trunk';
  const eye=[player.x,player.feet+1.55,player.z],delta=cell.map((axis,i)=>axis+.5-eye[i]);
  const length=Math.hypot(...delta),direction=delta.map(value=>value/length);
  const observe=(resident=()=>true)=>observeAetherwildsHarvest(terrain,player,eye,direction,resident);
  const record={cell,material,resource:'verdant-timber',item:'dreamwood-log'};
  assert.equal(aetherwildsMiningFamily(seed,cell,WORLD_ASCENSION_AETHERWILDS_WILDLIFE_GENERATOR),undefined);
  assert.equal(aetherwildsMiningFamily(seed,[264,25,1224],generator),undefined);
  assert.equal(observe(()=>false),null);
  assert.deepEqual(observe(),{...record,revision:0});
  assert.ok(terrain.applyHarvest([], [record]).solid.length>0);
  assert.equal(world.get(...cell),BLOCK.AIR);
  assert.equal(observe(),null);
  assert.deepEqual(terrain.applyHarvest([], [record]),{foliage:[],solid:[]});
  const reopened=createAetherwildsArrival(seed,{generator});
  reopened.applyHarvest([], [record]);
  assert.equal(reopened.world.get(...cell),BLOCK.AIR);
});

test('surveyed Verdant Stone preserves the earlier Dreamwood and admits only the original cave deposit',()=>{
  const seed=-757,generator=WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR;
  const terrain=createAetherwildsArrival(seed,{generator});
  const cell=[24,41,1058],media='aw:verdant-stone';
  const player={x:24.5,feet:40,z:1056.5,onGround:true};
  const eye=[player.x,player.feet+1.55,player.z];
  const direction=cell.map((coordinate,index)=>coordinate+.5-eye[index]),length=Math.hypot(...direction);
  const record={cell,material:media,resource:'verdant-stone',item:'verdant-stone'};
  const observe=(resident=()=>true)=>observeAetherwildsHarvest(terrain,player,eye,direction.map(n=>n/length),resident);
  assert.equal(aetherwildsMiningFamily(seed,cell,WORLD_ASCENSION_AETHERWILDS_DREAMWOOD_GENERATOR),undefined);
  assert.equal(aetherwildsMiningFamily(seed,[24,42,1058],generator),undefined);
  assert.equal(aetherwildsMiningFamily(seed,[264,24,1224],generator).id,'verdant-timber');
  assert.equal(observe(()=>false),null);
  assert.deepEqual(observe(),{...record,revision:0});
  assert.ok(terrain.applyHarvest([], [record]).solid.length>0);
  assert.equal(observe(),null);
  assert.equal(terrain.world.get(...cell),BLOCK.AIR);
  const reopened=createAetherwildsArrival(seed,{generator});
  reopened.applyHarvest([], [record]);
  assert.equal(reopened.world.get(...cell),BLOCK.AIR);
});
