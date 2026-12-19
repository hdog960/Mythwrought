import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as baselineGenerator} from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer,waterImmersion} from '../src/physics.mjs';
import {BLOCK,collides,worldKey} from '../src/voxel.mjs';
import {inspectBlockTarget} from '../src/blocks.mjs';
import {createM7MobCollisionReader} from '../src/mobs/ecosystem-world-geometry.mjs';
import {createMobHostView} from '../src/mobs/host-view.mjs';
import {aimedCreature,BehaviorController} from '../src/mobs/behavior.mjs';
import {MobCombat} from '../src/mobs/combat.mjs';
import {FIXED_STEP,MobEngine} from '../src/mobs/engine.mjs';
import {createLiveMobSession} from '../src/mobs/live-game.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';
import {FRONTIER_FAUNA_SEED} from '../src/veilreach-expansion/frontier-archipelago-catalog.mjs';
import {worldGeneratorForArchipelagoBotany} from '../src/veilreach-expansion/frontier-botany-catalog.mjs';
import {worldGeneratorForStructure} from '../src/veilreach-expansion/frontier-structure-catalog.mjs';
import {BELLFLOAT_SPECIES,bellfloatShedPerch,surveyedFrontierFauna,surveyedFrontierObservationLayout}
  from '../src/veilreach-expansion/mounted-surveyed-frontier-fauna.mjs';
import {frontierInventoryCatalog,observeFrontierHarvest} from '../src/veilreach-expansion/gleamstep-harvest.mjs';
import {frontierSleetLiningRecipe} from '../src/veilreach-expansion/frontier-recipes.mjs';
import {observeArchipelagoOrganic} from '../src/veilreach-expansion/frontier-rare-materials.mjs';
import {applyPrivateInventoryDelta,emptyStarterInventory,craftPrivateHandcraft,frontierAshlarBrush,frontierAshlarBrushRecipe,
  frontierBellfloatThread,frontierWinterHandlingPouchRecipe,grantPrivateBellfloatThread,grantPrivateBotanicalHarvest,grantPrivateFrontierAtmosphere,
  grantPrivateMineralHarvest,grantPrivateWallrunnerPadScale,privateCivilizationActor,privateHandcraftRecipe,readPrivateInventory,
  replacePrivateInventory} from '../src/age-of-integration/private-inventory-ports.mjs';
import {openSurveyedCelestialFrontierSource} from '../src/veilreach-expansion/surveyed-source.mjs';
import {gleamstepVent,observeFrontierUpdraft,readFrontierLift,windcutVent} from '../src/veilreach-expansion/windcut-lift.mjs';

function traverse(world,point,heading,advance){
  const player={x:point.x,z:point.z,feet:point.lower,yaw:heading,onGround:true,vX:0,vY:0,vZ:0};
  const wind=p=>readFrontierLift(world,p);
  const step=input=>{
    const result=stepPlayer(world,player,input,1/60,wind);
    assert.equal(result.ceiling,false);
    assert.equal(collides(world,player.x,player.feet,player.z),false);
  };
  assert.equal(waterImmersion(world,player),0);
  assert.deepEqual(wind(player),point);
  assert.deepEqual(observeFrontierUpdraft(world,player,()=>true)?.point,
    [Math.floor(point.x),point.lower,Math.floor(point.z)]);
  step({jump:true});
  for(let frame=0;frame<1400&&player.feet<point.upper-.001;frame++)step({});
  assert.ok(Math.abs(player.feet-point.upper)<.002);
  const destination=advance(player,step);
  assert.deepEqual(wind(player),destination);
  step({jump:true});
  for(let frame=0;frame<1400&&player.feet>destination.lower+.001;frame++)step({});
  assert.ok(Math.abs(player.feet-destination.lower)<.002&&player.onGround);
  assert.equal(waterImmersion(world,player),0);
}

const cohort=[
  [27070,[647,-149,124],[771,-149,124]],
  [27193,[372,-158,127],[496,-158,127]]
];

test('the original Halflight Bellfloat sheds its own thread after real flight and return',t=>{
  const seed=FRONTIER_FAUNA_SEED,generator=worldGeneratorForStructure('halflight-cairns');
  const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  const world=new Pack2LiveWorld(base);
  const save=JSON.stringify(world.save());
  const perch=bellfloatShedPerch(world),observation=[624.5,142,600.5],collection=[634.5,142,595.5];
  assert.deepEqual(perch,[634.5,142,594.5]);
  assert.equal(collides(world,...collection),false);
  assert.ok(collides(world,collection[0],collection[1]-.025,collection[2]));
  assert.equal(bellfloatShedPerch({base:{...base,seed:seed+1}}),null);
  let observer=observation,now=0,resident=true;
  const nativeFauna=surveyedFrontierFauna(world,{readTime:()=>now});
  const session=createLiveMobSession({world,seed,nativeFauna,playerAt:()=>observer,
    resident:()=>resident,biomeAt:()=> 'alpine',caveAt:()=>null,skyAt:()=>({light:.2,dayPhase:'night'}),
    storage:{getItem:()=>null,setItem:()=>{}},
  });
  let tookFlight=null;
  const actors=()=>session.nativeFaunaActors(BELLFLOAT_SPECIES);
  function advance(){now+=34;session.advance(1/30);}
  try{
    advance();
    assert.equal(actors().length,1);
    observer=collection;
    assert.deepEqual(session.nearbyFaunaMolt(),[]);
    observer=observation;
    for(let frame=0;frame<840;frame++){
      advance();
      const [actor]=actors();
      if(!actor.grounded&&actor.motionMode==='fly'&&actor.position[1]>=perch[1]+1.45)tookFlight??=actor.id;
      if(tookFlight&&actor.grounded&&Math.hypot(...actor.position.map((value,axis)=>value-perch[axis]))<=.16)break;
    }
    assert.ok(tookFlight);
    assert.deepEqual(session.nearbyFaunaMolt(),[]);
    observer=collection;
    const [shed]=session.nearbyFaunaMolt();
    assert.deepEqual(shed?.origin,perch);
    assert.equal(shed.species,BELLFLOAT_SPECIES);
    assert.equal(shed.bird,tookFlight);
    assert.ok(shed.landedAt>shed.airborneAt);
    const source={profile:base.upperSourceProfile,archipelago:base.celestialFrontierArchipelago};
    const receipt={profile:source.profile,species:shed.species,kind:'verified-shed',mode:'survival'};
    assert.equal(observeArchipelagoOrganic({source,receipt,verifyYield:row=>row===receipt})?.id,'veilreach:resource:bellfloat-thread');
    resident=false;
    assert.deepEqual(session.nearbyFaunaMolt(),[]);
    assert.equal(JSON.stringify(world.save()),save);
    t.diagnostic(JSON.stringify({seed,generator,perch,observation,collection,shed}));
  }finally{session.dispose();}
});

test('the original Ashlar Brush requires its three exact materials and preserves inventory encoding',()=>{
  const id=frontierAshlarBrush.id,thread=frontierBellfloatThread.id,recipe=frontierAshlarBrushRecipe;
  const washer='artifice:material:frontier-lantern-cairn-washer',slat='artifice:material:splitwood-slat';
  const seed=FRONTIER_FAUNA_SEED,generator=worldGeneratorForStructure('halflight-cairns');
  const world=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  assert.ok(frontierInventoryCatalog(world).recipes.includes(recipe));
  const windfold=worldGeneratorForStructure('fallen-beam-court');
  assert.ok(!frontierInventoryCatalog(new FourRegionWorld(seed,fourRegionProfile(seed,windfold))).recipes.includes(recipe));
  assert.deepEqual(recipe.ingredients.map(({itemId,quantity})=>[itemId,quantity]),[[thread,1],[washer,1],[slat,1]]);
  const gathered=grantPrivateBellfloatThread(grantPrivateMineralHarvest(emptyStarterInventory,washer));
  assert.equal(craftPrivateHandcraft(gathered,recipe,'halflight-brush',recipe.durationTicks),null);
  const slatRecipe=privateHandcraftRecipe('artifice:recipe:splitwood-slat');
  const [twig]=slatRecipe.ingredients;
  const supplied=craftPrivateHandcraft(applyPrivateInventoryDelta(gathered,{itemId:twig.itemId,playerItemDelta:twig.quantity}),
    slatRecipe,'halflight-slat',slatRecipe.durationTicks);
  assert.deepEqual(supplied?.stock,{[thread]:1,[washer]:1,[slat]:1});
  assert.equal(craftPrivateHandcraft(supplied,recipe,'halflight-brush',recipe.durationTicks-1),null);
  const crafted=craftPrivateHandcraft(supplied,recipe,'halflight-brush',recipe.durationTicks);
  assert.deepEqual(crafted?.stock,{[id]:1});
  const stored=replacePrivateInventory('{"history":1}',privateCivilizationActor,crafted);
  assert.deepEqual(readPrivateInventory(stored,privateCivilizationActor),crafted);
  assert.equal(JSON.parse(stored).history,1);
});

test('Cloudwell Wallrunner is admitted on original snowline support by day',t=>{
  const seed=FRONTIER_FAUNA_SEED,generator=worldGeneratorForArchipelagoBotany('cloudwell-ring');
  const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  const world=new Pack2LiveWorld(base);
  let resident=true;
  const native=createMobHostView(createM7MobCollisionReader(world),
    {sectionAt:runtimeSectionForY,resident:()=>resident,revision:()=>0});
  const fauna=surveyedFrontierFauna(world);
  assert.deepEqual(fauna.map(owner=>owner.species.id),['frontier-frostcrown-wallrunner']);
  assert.equal(surveyedFrontierObservationLayout(worldGeneratorForArchipelagoBotany('windfold-chain')),null);
  const [owner]=fauna;
  assert.equal(owner.active('dawn'),false);
  assert.equal(owner.active('night'),false);
  assert.equal(owner.active('day'),true);
  assert.equal(owner.flyer,false);
  assert.deepEqual(owner.species.movement.capabilities,['climb','walk']);
  const stance=[579.5,152,523.5],eye=[stance[0],stance[1]+1.55,stance[2]];
  const perch=owner.observe(native,stance),support=[577,151,521];
  assert.deepEqual(perch,[577.5,152,521.5]);
  assert.equal(world.get(...support),401);
  assert.ok(native.grounded(stance,{radius:.30,height:1.8}));
  assert.ok(native.lineOfSight(eye,[perch[0],perch[1]+owner.species.body.height*.6,perch[2]]));
  resident=false;
  assert.equal(owner.observe(native,stance),null);
  resident=true;
  const sameBlockOverlay={base,get:(...cell)=>world.get(...cell),edits:new Map([[worldKey(...support),401]])};
  assert.equal(surveyedFrontierFauna(sameBlockOverlay)[0].observe(native,stance),null);

  const face=[[576,152,522,402],[576,153,522,402],[576,154,522,401]];
  assert.deepEqual(face.map(([x,y,z])=>world.get(x,y,z)),face.map(cell=>cell[3]));
  const approach=[576.5,152,521.6],landing=[576.5,155,522.5];
  const climbView=createMobHostView(createM7MobCollisionReader(world),{
    sectionAt:runtimeSectionForY,resident:()=>resident,revision:()=>0,
    biomeAt:point=>({id:'snow',hazard:false,climbable:owner.climbableAt(point,climbView)}),
    caveAt:()=>({ready:true}),skyAt:()=>({light:1,dayPhase:'day'}),
  });
  assert.equal(climbView.environment(approach).climbable,true);
  assert.equal(climbView.environment(stance).climbable,false);
  const sameFaceOverlay={...sameBlockOverlay,edits:new Map([[worldKey(...face[1].slice(0,3)),402]])};
  assert.equal(surveyedFrontierFauna(sameFaceOverlay)[0].climbableAt(approach,climbView),false);
  resident=false;
  assert.notEqual(climbView.environment(approach).climbable,true);
  resident=true;

  const engine=new MobEngine(climbView,seed,{resolveSpecies:id=>id===owner.species.id?owner.species:null});
  const actor=engine.spawn(owner.species.id,perch);
  assert.ok(actor);
  const behavior=new BehaviorController(engine,climbView),combat=new MobCombat(engine,climbView,behavior);
  let playerHealth=100;
  const target={id:'player',height:1.72,position:[577.05,152,521.5],
    damage(amount){playerHealth-=amount;return true;}};
  assert.ok(climbView.grounded(target.position,{radius:.30,height:1.8}));
  const context={territorialCombat:()=>owner.territorialCombat,override:mob=>owner.directive(mob,climbView,0,target.position)};
  let windup=false;
  for(let tick=0;tick<60&&playerHealth===100;tick++){
    combat.advance(FIXED_STEP,target,context);
    windup ||= behavior.state(actor)==='prepare-attack';
  }
  assert.equal(playerHealth,96);
  assert.ok(windup);
  assert.ok(engine.damage(actor,4));
  let climbTicks=0;
  for(let tick=0;tick<150&&behavior.state(actor)!=='ledge-guard';tick++){
    combat.advance(FIXED_STEP,target,context);
    if(engine.get(actor).motionMode==='climb')climbTicks++;
  }
  const atLip=engine.get(actor);
  assert.equal(behavior.state(actor),'ledge-guard');
  assert.ok(climbTicks>=40&&atLip.grounded&&Math.hypot(...atLip.position.map((v,i)=>v-landing[i]))<.2);
  assert.equal(atLip.health,20);
  for(let tick=0;tick<15;tick++)combat.advance(FIXED_STEP,target,context);
  assert.deepEqual(engine.get(actor).position,atLip.position);
  assert.deepEqual(owner.readEncounterPoint(atLip,climbView),atLip.position);
  const player={x:575.5,feet:152,z:521.5,yaw:0,pitch:0,onGround:true,vX:0,vY:0,vZ:0,coyote:.09,jumpBuffer:0};
  const sights=()=>{
    const eye=[player.x,player.feet+1.55,player.z];
    const center=[atLip.position[0],atLip.position[1]+owner.species.body.height*.58,atLip.position[2]];
    const ray=center.map((value,axis)=>value-eye[axis]),reach=Math.hypot(...ray);
    const visible=aimedCreature([atLip],climbView,eye,ray.map(value=>value/reach))?.id===actor;
    return {reach,visible};
  };
  assert.equal(sights().visible,false);
  const course=[[577.5,152,521.5],[577.5,151,522.5],[577.5,153,524.5]];
  let frames=0,contacts=0;
  for(const [x,feet,z] of course){
    const range=()=>Math.hypot(x-player.x,z-player.z);
    for(let tick=0;tick<110;tick++){
      if(range()>.07)player.yaw=Math.atan2(x-player.x,z-player.z);
      const move=stepPlayer(world,player,{forward:range()>.07?1:0},1/60);
      contacts+=Number(Boolean(move.hitWall));frames++;
      assert.equal(collides(world,player.x,player.feet,player.z),false);
      assert.equal(Boolean(move.jumped),false);
      if(range()<=.12&&Math.abs(player.feet-feet)<=.025&&player.onGround)break;
    }
    for(let tick=0;tick<4;tick++){stepPlayer(world,player,{},1/60);frames++;}
    assert.ok(range()<.19&&Math.abs(player.feet-feet)<=.025&&player.onGround);
  }
  assert.equal(contacts,0);
  assert.equal(sights().visible,true);
  assert.deepEqual(base.save().edits,[]);
  t.diagnostic(JSON.stringify({seed,generator,sourceVersion:base.upperSourceProfile.sourceVersion,
    species:owner.species.id,perch,stance,support:[...support,world.get(...support)],
    nightAdmitted:false,unloadedAdmitted:false,editedSupportAdmitted:false,
    retreat:{face,climbTicks,landing:atLip.position,grounded:atLip.grounded,health:atLip.health,windup,playerHealth},
    stockMeleeRoute:{course,frames,contacts,reach:sights().reach,final:[player.x,player.feet,player.z]}}));
});

for(const [seed,connection,socket] of cohort)test(`surveyed source admits three dry, bidirectional Survival approaches in seed ${seed}`,t=>{
  const baseline=new FourRegionWorld(seed,fourRegionProfile(seed,baselineGenerator));
  const native=new Pack2LiveWorld(baseline);
  const upper=openSurveyedCelestialFrontierSource(seed,native);
  const {gate,ravine}=upper;
  assert.ok(gate&&ravine);
  assert.equal(upper.profile.sourceVersion,'celestial-frontier-surveyed-approaches-v1');
  assert.deepEqual(baseline.generatedDungeonSite.connection,connection);
  assert.deepEqual(baseline.generatedDungeonSite.socket,socket);

  // This test composes the new upper provider with stock terrain and movement.
  // Registration and stock browser qualification belong to the receiving world.
  const naturalAndLandmarkBlock=(x,y,z)=>upper.get(x,y,z)||baseline.naturalAndLandmarkBlock(x,y,z);
  const world={
    base:{celestialFrontierGate:gate,celestialFrontierRavine:ravine,naturalAndLandmarkBlock},
    get:(x,y,z)=>upper.get(x,y,z)||native.get(x,y,z),
    getPack2State:(...cell)=>native.getPack2State(...cell)
  };
  const windcut={...windcutVent(gate),lower:gate.launch};
  const sides=[-1,1].map(side=>({...gleamstepVent(ravine,side),lower:ravine.launches[side<0?0:1]}));

  traverse(world,windcut,0,(player,step)=>{
    for(let frame=0;frame<220&&player.z<gate.z-14;frame++)step({forward:1});
    assert.ok(player.z>=gate.z-14&&player.onGround);
    assert.ok(Math.abs(player.feet-gate.floor-1)<.025);
    for(let frame=0;frame<220&&player.z-windcut.z>.12;frame++)step({forward:-1});
    return windcut;
  });

  for(const [index,from] of sides.entries()){
    const direction=index===0?1:-1;
    const to=sides[1-index];
    traverse(world,from,index===0?0:Math.PI,(player,step)=>{
      for(let frame=0;frame<850&&direction*(player.z-to.z)<-.18;frame++)step({forward:1});
      assert.ok(Math.abs(player.z-to.z)<.3);
      assert.ok(player.feet>ravine.floor+.75);
      return to;
    });
  }
  assert.deepEqual(baseline.save().edits,[]);
  assert.equal(native.pack2Cells.size,0);
  t.diagnostic(JSON.stringify({seed,gate,ravine,connection,socket}));
});

test('the original Frostcrown lining and pouch use same-world roots and exact handcraft inputs',t=>{
  const seed=FRONTIER_FAUNA_SEED,generator=worldGeneratorForArchipelagoBotany('cloudwell-ring');
  const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
  const before=JSON.stringify(world.save());
  const sources=world.base.celestialFrontierBotany;
  const inputs=[
    {plant:'veilreach:flora:sleet-tassel',cells:[[564,151,510],[560,148,513],[561,152,521],[565,149,524],
      [573,153,522],[573,153,523],[562,148,519],[575,155,510]],quantity:2},
    {plant:'veilreach:flora:white-lip-lichen',cells:[[576,153,507],[558,153,524]],quantity:1},
  ];
  const harvestPose=cell=>{
    const [x,y,z]=cell;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]])for(const dy of [0,1,-1,2,-2]){
      const player={x:x+dx+.5,feet:y+dy,z:z+dz+.5,onGround:true};
      if(collides(world,player.x,player.feet,player.z)||!collides(world,player.x,player.feet-.025,player.z))continue;
      const eye=[player.x,player.feet+1.55,player.z];
      for(const height of [.45,.65,.25]){
        const aim=[x+.5,y+height,z+.5], direction=aim.map((value,axis)=>value-eye[axis]);
        const target=observeFrontierHarvest({world,player,eye,direction,residentAt:()=>true,creative:false,revision:0});
        if(target?.cell.join()===cell.join())return {cell,player,distance:target.distance};
      }
    }
    return null;
  };
  const mounted=[];
  for(const {plant,cells,quantity} of inputs){
    for(const cell of cells)assert.ok(sources.some(row=>row.plant.id===plant&&row.cell.join()===cell.join()));
    const available=cells.map(harvestPose).filter(Boolean);
    assert.ok(available.length>=quantity,plant+' has too few original local rays');
    mounted.push(...available.slice(0,quantity));
  }
  const fixture=JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-14/original-cloudwell-winter-pouch-route-native.json',import.meta.url)));
  assert.deepEqual([fixture.seed,fixture.generator],[seed,generator]);
  const first=fixture.plants[0], correction=first.stockAimCorrection;
  const [x,,z]=first.stance,feet=correction.observedGroundedFeet,eye=[x,feet+1.55,z], player={x,z,feet,onGround:true};
  const direction=aim=>aim.map((value,axis)=>value-eye[axis]);
  assert.deepEqual(inspectBlockTarget(world,eye,direction(correction.firstAttemptAim),BLOCK.STONE,player).hit,
    correction.firstStockTarget);
  assert.deepEqual(inspectBlockTarget(world,eye,direction(first.aim),BLOCK.STONE,player).hit,first.cell);
  assert.deepEqual(observeFrontierHarvest({world,player,eye,direction:direction(first.aim),residentAt:()=>true,
    creative:false,revision:0})?.cell,first.cell);
  assert.equal(JSON.stringify(world.save()),before);

  const fiberMat=privateHandcraftRecipe('artifice:recipe:fiber-mat');
  const recipes=[fiberMat,frontierSleetLiningRecipe,frontierWinterHandlingPouchRecipe];
  const { recipes: availableRecipes, stockGroup } = frontierInventoryCatalog(world);
  for(const recipe of recipes)assert.ok(availableRecipes.includes(recipe));
  assert.deepEqual(stockGroup, {
    requiredItem: frontierWinterHandlingPouchRecipe.outputs[0].itemId, label: 'Winter Handling Pouch',
    itemIds: ['artifice:material:frontier-rime-needle-cluster'],
  });
  assert.deepEqual(recipes.map(row=>row.durationTicks),[12,26,29]);
  assert.deepEqual(frontierSleetLiningRecipe.ingredients,[
    {itemId:'artifice:material:frontier-sleet-tassel',quantity:2},
    {itemId:'artifice:material:frontier-white-lip-lichen',quantity:1},
    {itemId:'artifice:material:fiber-mat',quantity:1},
  ]);

  let stock=emptyStarterInventory;
  for(const {plant,quantity} of inputs)for(let n=0;n<quantity;n++)stock=grantPrivateBotanicalHarvest(stock,plant);
  stock=grantPrivateFrontierAtmosphere(grantPrivateWallrunnerPadScale(stock),'veilreach:resource:rime-needle-cluster');
  assert.equal(craftPrivateHandcraft(stock,frontierSleetLiningRecipe,'missing-mat',26),null);
  assert.equal(craftPrivateHandcraft(stock,frontierWinterHandlingPouchRecipe,'missing-lining',29),null);
  stock=applyPrivateInventoryDelta(stock,{itemId:'artifice:material:plant-fiber',playerItemDelta:4});
  const crafted=recipes.reduce((inventory,recipe,index)=>{
    assert.equal(craftPrivateHandcraft(inventory,recipe,'premature-'+index,recipe.durationTicks-1),null);
    return craftPrivateHandcraft(inventory,recipe,'frostcrown-'+index,recipe.durationTicks);
  },stock);
  assert.deepEqual(crafted.stock,{'artifice:equipment:frontier-winter-handling-pouch':1});
  const encoded=replacePrivateInventory(JSON.stringify({priorMarker:'frostcrown'}),privateCivilizationActor,crafted);
  assert.equal(JSON.parse(encoded).priorMarker,'frostcrown');
  assert.deepEqual(readPrivateInventory(encoded,privateCivilizationActor),crafted);
  assert.equal(JSON.stringify(world.save()),before);
  t.diagnostic(JSON.stringify({seed,generator,mounted,recipes:recipes.map(({id,durationTicks})=>({id,durationTicks})),stock:crafted.stock}));
});
