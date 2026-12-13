import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import test from 'node:test';
import {auditGatewayConnectors} from '../dev-recovery/aetherwilds-gateway-connectors.mjs';
import {gatewayBlueprint} from '../src/aetherwilds/gateway.mjs';
import {WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR, WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_OUTER_VERDANT_GATEWAY_GENERATOR,
  WORLD_ASCENSION_NATURAL_GATEWAY_COHORT_GENERATOR, WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR,
  WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR} from '../src/environment-ground.mjs';
import {traverseRetainedDescent} from '../src/living-underworld/retained-switchback-descent-route.mjs';
import {FourRegionWorld,fourRegionProfile,openAdmittedFourRegionWorld,restoreFourRegionWorld} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {BLOCK,collides} from '../src/voxel.mjs';
import {createAetherwildsArrival} from '../src/world-ascension/aetherwilds-arrival.mjs';
import {VERDANT_AETHERWILDS_GATEWAY_SEED, ALTERNATE_VERDANT_AETHERWILDS_GATEWAY_SEED,
  OUTER_VERDANT_AETHERWILDS_GATEWAY_SEED} from '../src/world-ascension/aetherwilds-gateway.mjs';

const editions=[
  {seed:VERDANT_AETHERWILDS_GATEWAY_SEED,generator:WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR,
    previousGenerator:WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR,origin:[136,-26,121],
    surface:{x:134,feet:2,z:59},anchor:{x:129,feet:-25,z:120},lengths:[85,87],home:[353.5,32,-583.5],
    expectedArrival:[348.5,34,-569.5],bytes:1903608,report:process.env.VERDANT_NATIVE_REPORT},
  {seed:ALTERNATE_VERDANT_AETHERWILDS_GATEWAY_SEED,generator:WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR,
    previousGenerator:WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR,origin:[95,-28,150],
    surface:{x:190,feet:2,z:128},anchor:{x:102,feet:-27,z:150},lengths:[108,108],home:[480.5,24,-445.5],
    expectedArrival:[492.5,23,-437.5],bytes:2000808,report:process.env.ALTERNATE_VERDANT_NATIVE_REPORT},
  {seed:OUTER_VERDANT_AETHERWILDS_GATEWAY_SEED,generator:WORLD_ASCENSION_AETHERWILDS_OUTER_VERDANT_GATEWAY_GENERATOR,
    previousGenerator:WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR,origin:[137,-28,115],
    surface:{x:143,feet:1,z:36},anchor:{x:144,feet:-27,z:117},lengths:[105,99],home:[882.5,25,149.5],
    expectedArrival:[889.5,23,161.5],bytes:1961064,report:process.env.OUTER_VERDANT_NATIVE_REPORT},
];

for(const {seed,generator,previousGenerator,origin,surface,anchor,lengths,home,expectedArrival,bytes,report} of editions)
test('the Verdant gateway retains the original seed terrain, thresholds, and destination on '+seed,async()=>{
  const profile=fourRegionProfile(seed,generator);
  const previous=new FourRegionWorld(seed,fourRegionProfile(seed,previousGenerator));
  const base=new FourRegionWorld(seed,profile),world=new Pack2LiveWorld(base);
  const site=base.aetherwildsGatewaySite,blueprint=gatewayBlueprint();
  const [gateX,gateY,gateZ]=origin;
  assert.deepEqual(site,{id:'aw:gateway:v2:'+seed+':'+origin.join(':'),origin:{x:gateX,y:gateY,z:gateZ},
    pedestal:{x:gateX,y:gateY+3,z:gateZ},artifactEligible:true});
  assert.equal(previous.aetherwildsGatewaySite,undefined);
  assert.deepEqual(base.generatedDungeonSite,previous.generatedDungeonSite);
  assert.deepEqual(base.lowestUnderworldLanding,previous.lowestUnderworldLanding);
  for(const {x,y,z,material} of blueprint.cells) {
    const position=[site.origin.x+x,site.origin.y+y,site.origin.z+z];
    assert.equal(base.aetherwildsGatewayMaterial(world.get(...position))?.symbol,'aw:'+material);
  }

  const materials=[...new Set(blueprint.cells.map(cell=>'aw:'+cell.material))]
    .map(id=>({id,solid:true,boxes:[[0,0,0,1,1,1]]}));
  for(let y=surface.feet+2;y<=46;y++)assert.equal(world.get(surface.x,y,surface.z),BLOCK.AIR);
  const witness=auditGatewayConnectors(new Pack2LiveWorld(previous),site.origin,blueprint,materials,
    anchor,surface,[4,251,4,251,-47,33]);
  assert.deepEqual(witness.treadCells,[]);
  const routes=witness.routes.map(({route})=>{
    const course=[...witness.surfaceAccess.projected.route,...route.slice(1)];
    const outbound=traverseRetainedDescent(world,course),inbound=traverseRetainedDescent(world,course.toReversed());
    assert.ok(outbound.ok&&inbound.ok);
    return {positions:course.length,outbound,inbound};
  });
  assert.deepEqual(routes.map(route=>route.positions),lengths);

  const destination=createAetherwildsArrival(seed,{generator});
  const {arrival}=destination,{x,feet,z}=arrival;
  const {budget}=destination.stageArrival();
  assert.deepEqual([x,feet,z],expectedArrival);
  assert.equal(budget.owners,4);
  assert.equal(budget.bytes,bytes);
  assert.equal(collides(destination.world,x,feet,z),false);
  assert.equal(collides(destination.world,x,feet-.002,z),true);
  const id='aw:meadow-glider';
  const observation={playerDistance:Math.hypot(x-home[0],feet-home[1],z-home[2]),
    resident:true,capacityAvailable:true,occupied:false};
  assert.ok(destination.admitNativeHabitat(id,home,observation));
  assert.equal(destination.admitNativeHabitat(id,home,{...observation,resident:false}),false);
  assert.equal(destination.admitNativeHabitat(id,home,{...observation,playerDistance:8}),false);
  const edit=[42,240,-42];
  assert.ok(world.set(...edit,BLOCK.STONE));
  const saved=world.save();
  const reopened=restoreFourRegionWorld(saved,profile);
  assert.deepEqual(reopened.aetherwildsGatewaySite,site);
  assert.equal(reopened.get(...edit),BLOCK.STONE);
  assert.deepEqual(reopened.save(),saved);

  if(report)await writeFile(report,JSON.stringify({
    seed,generator,previousGenerator,site,sourceCells:blueprint.cells.length,surface,anchor,
    naturalThresholds:true,routes,ownerFaces:witness.ownerFaces,arrival,budget,
    habitat:{id,home,observation},existingDungeonAndLandingPreserved:true,schema1Reopened:true
  },null,2)+'\n');
});

test('the new seed 20 gateway shares original Frontier and retains the old seed 20 profile',()=>{
  const seed=20,generator=WORLD_ASCENSION_NATURAL_GATEWAY_COHORT_GENERATOR;
  const previous=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR));
  const base=openAdmittedFourRegionWorld(seed,generator,{allowSurveyedFrontierFallback:true,allowRotatedStairFallback:true});
  assert.equal(base.generationProfile.generator,generator);
  assert.equal(previous.aetherwildsGatewaySite,undefined);
  assert.deepEqual(base.celestialFrontierGate,previous.celestialFrontierGate);
  assert.deepEqual(base.lowestUnderworldLanding,previous.lowestUnderworldLanding);
  assert.deepEqual(base.generatedDungeonSite,previous.generatedDungeonSite);
  const site=base.aetherwildsGatewaySite;
  assert.deepEqual(site,{id:'aw:gateway:v2:20:-100:-26:147',origin:{x:-100,y:-26,z:147},
    pedestal:{x:-100,y:-23,z:147},artifactEligible:true});
  const destination=createAetherwildsArrival(seed,{generator});
  const {x,feet,z,rod}=destination.arrival;
  assert.deepEqual([x,feet,z,rod.x,rod.y,rod.z],[1928.5,38,-1296.5,1929,38,-1297]);
  const home=[1920.5,36,-1305.5];
  assert.ok(destination.admitNativeHabitat('aw:meadow-glider',home,{
    playerDistance:Math.hypot(x-home[0],feet-home[1],z-home[2]),resident:true,capacityAvailable:true,occupied:false,
  }));
  const world=new Pack2LiveWorld(base);
  assert.ok(world.set(42,240,-42,BLOCK.STONE));
  const saved=world.save();
  assert.deepEqual(restoreFourRegionWorld(saved,base.generationProfile).save(),saved);
});
