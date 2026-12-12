import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import test from 'node:test';
import {auditGatewayConnectors} from '../dev-recovery/aetherwilds-gateway-connectors.mjs';
import {gatewayBlueprint} from '../src/aetherwilds/gateway.mjs';
import {WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR as generator,
  WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as previousGenerator} from '../src/environment-ground.mjs';
import {traverseRetainedDescent} from '../src/living-underworld/retained-switchback-descent-route.mjs';
import {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {BLOCK,collides} from '../src/voxel.mjs';
import {createAetherwildsArrival} from '../src/world-ascension/aetherwilds-arrival.mjs';
import {VERDANT_AETHERWILDS_GATEWAY_SEED as seed} from '../src/world-ascension/aetherwilds-gateway.mjs';

test('the Verdant gateway retains the original seed terrain, two thresholds, and destination',async()=>{
  const profile=fourRegionProfile(seed,generator);
  const previous=new FourRegionWorld(seed,fourRegionProfile(seed,previousGenerator));
  const base=new FourRegionWorld(seed,profile),world=new Pack2LiveWorld(base);
  const site=base.aetherwildsGatewaySite,blueprint=gatewayBlueprint();
  assert.deepEqual(site,{id:'aw:gateway:v2:39092:136:-26:121',origin:{x:136,y:-26,z:121},
    pedestal:{x:136,y:-23,z:121},artifactEligible:true});
  assert.equal(previous.aetherwildsGatewaySite,undefined);
  assert.deepEqual(base.generatedDungeonSite,previous.generatedDungeonSite);
  assert.deepEqual(base.lowestUnderworldLanding,previous.lowestUnderworldLanding);
  for(const {x,y,z,material} of blueprint.cells) {
    const position=[site.origin.x+x,site.origin.y+y,site.origin.z+z];
    assert.equal(base.aetherwildsGatewayMaterial(world.get(...position))?.symbol,'aw:'+material);
  }

  const materials=[...new Set(blueprint.cells.map(cell=>'aw:'+cell.material))]
    .map(id=>({id,solid:true,boxes:[[0,0,0,1,1,1]]}));
  const surface={x:134,feet:2,z:59},anchor={x:129,feet:-25,z:120};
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
  assert.deepEqual(routes.map(route=>route.positions),[85,87]);

  const destination=createAetherwildsArrival(seed,{generator});
  const {arrival}=destination,{x,feet,z}=arrival;
  const {budget}=destination.stageArrival();
  assert.equal(budget.owners,4);
  assert.equal(collides(destination.world,x,feet,z),false);
  assert.equal(collides(destination.world,x,feet-.002,z),true);
  const home=[353.5,32,-583.5],id='aw:meadow-glider';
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

  if(process.env.VERDANT_NATIVE_REPORT)await writeFile(process.env.VERDANT_NATIVE_REPORT,JSON.stringify({
    seed,generator,previousGenerator,site,sourceCells:blueprint.cells.length,surface,anchor,
    naturalThresholds:true,routes,ownerFaces:witness.ownerFaces,arrival,budget,
    habitat:{id,home,observation},existingDungeonAndLandingPreserved:true,schema1Reopened:true
  },null,2)+'\n');
});
