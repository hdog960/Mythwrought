import assert from 'node:assert/strict';
import test from 'node:test';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as generator} from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {BLOCK,VoxelWorld,meshChunk,raycast} from '../src/voxel.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {GLEAMSTEP_RUSH_ID} from '../src/veilreach/flora.mjs';
import {createSkylands,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {openSurveyedCelestialFrontierSource} from '../src/veilreach-expansion/surveyed-source.mjs';

class TerrainWitness extends VoxelWorld{
  constructor(source){super(source.profile.seed);this.source=source;}
  naturalAndLandmarkBlock(x,y,z){return this.source.get(x,y,z);}
}

test('Needlewalk links Windcut to a distinct aerie with native, walkable rock',()=>{
  const seed=27206;
  const ground=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
  const source=openSurveyedCelestialFrontierSource(seed,ground,{needlewalk:true});
  const baseline=openSurveyedCelestialFrontierSource(seed,ground,{windcutHollow:true});
  const {gate,needlewalk,ravine}=source;
  assert.ok(gate&&needlewalk&&ravine);
  assert.equal(source.profile.sourceVersion,'celestial-frontier-needlewalk-v1');
  assert.deepEqual(gate,baseline.gate);
  assert.deepEqual(ravine,baseline.ravine);
  assert.deepEqual(source.needlewalk,openSurveyedCelestialFrontierSource(seed,ground,{needlewalk:true}).needlewalk);
  const supported=[];
  for(let dx=-19;dx<=19;dx++)for(let dy=1;dy<=21;dy++){
    const x=ravine.x+dx,y=ravine.floor+dy,z=ravine.z;
    if(source.get(x,y,z)===GLEAMSTEP_RUSH_ID)supported.push([x,y,z]);
  }
  assert.ok(supported.length>0);
  for(const [x,y,z] of supported)assert.deepEqual(source.supportedCells(x,y-1,z),[[x,y,z]]);
  const inherited=createSkylands(seed,VEILREACH_SOURCE_V2);
  assert.ok(inherited.region(0,0).every(island=>
    Math.max(Math.abs(island.x-needlewalk.x),Math.abs(island.z-needlewalk.z))>island.reach+13+needlewalk.radius));

  const {x,z,floor}=gate,world=new TerrainWitness(source);
  assert.notEqual(baseline.get(x-13,floor+2,z),BLOCK.AIR);
  assert.equal(world.get(x-13,floor+2,z),BLOCK.AIR);
  assert.notEqual(world.get(x-29,floor,z),BLOCK.AIR);
  assert.equal(world.get(x-29,floor-7,z),BLOCK.AIR);
  assert.equal(baseline.get(needlewalk.x,floor,needlewalk.z),BLOCK.AIR);
  assert.notEqual(world.get(needlewalk.x,floor,needlewalk.z),BLOCK.AIR);
  assert.notEqual(world.get(needlewalk.x-4,floor+5,needlewalk.z+12),BLOCK.AIR);
  assert.equal(world.get(x,floor+17,z),baseline.get(x,floor+17,z));

  const player={x:x+.5,z:z+.5,feet:floor+1,yaw:-Math.PI/2,onGround:true,vX:0,vY:0,vZ:0};
  function walkTo(target,yaw){
    const direction=Math.sign(target-player.x);
    player.yaw=yaw;
    for(let frame=0;frame<1150&&direction*(player.x-target)<-.02;frame++){
      const step=stepPlayer(world,player,{forward:1},1/60);
      assert.equal(step.hitWall,false);
      assert.ok(player.onGround&&Math.abs(player.feet-floor-1)<.03);
    }
    assert.ok(Math.abs(player.x-target)<.1);
  }
  walkTo(needlewalk.x+.5,-Math.PI/2);
  walkTo(x+.5,Math.PI/2);

  const section=runtimeSectionForY(floor),cx=Math.floor(needlewalk.x/16),cz=Math.floor(needlewalk.z/16);
  assert.ok(source.sectionMask(cx,cz)&1<<(section-1));
  for(const chunkX of [cx,cx+1,Math.floor(x/16)-1]){
    const mesh=meshChunk(world,chunkX,cz,section);
    assert.ok(mesh.length>0);
    validateUpperSectionGeometry(mesh,new Float32Array());
  }
  const hit=raycast(world,[needlewalk.x+.5,floor+2.4,z+.5],[0,-1,0]);
  assert.deepEqual(hit?.hit,[needlewalk.x,floor,z]);
  assert.ok(world.set(...hit.hit,BLOCK.AIR));
  const reopen=new TerrainWitness(openSurveyedCelestialFrontierSource(seed,ground,{needlewalk:true}));
  for(const edit of world.save().edits)assert.ok(reopen.set(...edit));
  assert.equal(reopen.get(...hit.hit),BLOCK.AIR);
});

test('UNI can reserve Peaks tiles independently of the optional Needlewalk footprint',()=>{
  const ground={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const full=openSurveyedCelestialFrontierSource(27206,ground,()=>true,{needlewalk:true});
  assert.ok(full.needlewalk&&full.gate&&full.ravine);
  const withoutSpur=openSurveyedCelestialFrontierSource(27206,ground,
    site=>site.id!=='veilreach:needlewalk',{needlewalk:true});
  assert.equal(withoutSpur.needlewalk,null);
  assert.deepEqual(withoutSpur.gate,full.gate);
  assert.deepEqual(withoutSpur.ravine,full.ravine);
  const reserved=openSurveyedCelestialFrontierSource(27206,ground,()=>false);
  assert.equal(reserved.gate,null);
  assert.equal(reserved.ravine,null);
  const hollowReserved=openSurveyedCelestialFrontierSource(27206,ground,{
    allowSite:()=>false,windcutHollow:true
  });
  assert.equal(hollowReserved.gate,null);
  assert.equal(hollowReserved.ravine,null);
  assert.equal(hollowReserved.profile.sourceVersion,'celestial-frontier-windcut-hollow-v1');
});
