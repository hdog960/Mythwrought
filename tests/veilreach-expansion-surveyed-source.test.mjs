import assert from 'node:assert/strict';
import test from 'node:test';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as baselineGenerator} from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer,waterImmersion} from '../src/physics.mjs';
import {collides,worldKey} from '../src/voxel.mjs';
import {createM7MobCollisionReader} from '../src/mobs/ecosystem-world-geometry.mjs';
import {createMobHostView} from '../src/mobs/host-view.mjs';
import {BehaviorController} from '../src/mobs/behavior.mjs';
import {MobCombat} from '../src/mobs/combat.mjs';
import {FIXED_STEP,MobEngine} from '../src/mobs/engine.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';
import {FRONTIER_FAUNA_SEED} from '../src/veilreach-expansion/frontier-archipelago-catalog.mjs';
import {worldGeneratorForArchipelagoBotany} from '../src/veilreach-expansion/frontier-botany-catalog.mjs';
import {surveyedFrontierFauna,surveyedFrontierObservationLayout} from '../src/veilreach-expansion/mounted-surveyed-frontier-fauna.mjs';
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
  assert.deepEqual(base.save().edits,[]);
  t.diagnostic(JSON.stringify({seed,generator,sourceVersion:base.upperSourceProfile.sourceVersion,
    species:owner.species.id,perch,stance,support:[...support,world.get(...support)],
    nightAdmitted:false,unloadedAdmitted:false,editedSupportAdmitted:false,
    retreat:{face,climbTicks,landing:atLip.position,grounded:atLip.grounded,health:atLip.health,windup,playerHealth}}));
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
