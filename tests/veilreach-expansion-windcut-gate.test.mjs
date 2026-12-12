import assert from 'node:assert/strict';
import test from 'node:test';
import {stepPlayer} from '../src/physics.mjs';
import {meshChunk,raycast,BLOCK,VoxelWorld} from '../src/voxel.mjs';
import {runtimeSectionBounds,runtimeSectionForY} from '../src/world-height.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {createSkylands,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {createCelestialFrontierSource} from '../src/veilreach-expansion/source.mjs';
import {observeWindcutGate} from '../src/veilreach-expansion/windcut-gate.mjs';

class GateWitness extends VoxelWorld{
  constructor(source){super(source.seed);this.source=source;}
  naturalAndLandmarkBlock(x,y,z){return this.source.get(x,y,z);}
}
test('Windcut Gate keeps the crown and both buttresses connected and walkable',()=>{
  const source=createCelestialFrontierSource(180), {x,z,floor}=source.gate;
  const world=new GateWitness(source);
  for(const dz of [-12,0,12]){
    assert.equal(world.get(x,floor+2,z+dz),BLOCK.AIR);
    assert.notEqual(world.get(x,floor,z+dz),BLOCK.AIR);
    assert.notEqual(world.get(x,floor+17,z+dz),BLOCK.AIR);
    for(const dx of [-8,8])for(let dy=0;dy<17;dy++)
      assert.notEqual(world.get(x+dx,floor+dy,z+dz),BLOCK.AIR);
  }
  for(const direction of [-1,1]){
    const player={x:x+.5,z:z+.5-15*direction,feet:floor+1,yaw:direction===1?0:Math.PI,
      vX:0,vY:0,vZ:0,onGround:true};
    for(let frame=0;frame<450&&direction*(player.z-z-.5)<15;frame++){
      assert.equal(stepPlayer(world,player,{forward:1},1/60).hitWall,false);
      assert.equal(player.feet,floor+1);
    }
    assert.ok(direction*(player.z-z-.5)>=15);
  }
  const rock=raycast(world,[x+.5,floor+2.5,z+.5],[1,0,0]);
  assert.ok(rock?.hit);
  assert.ok(world.set(...rock.hit,BLOCK.AIR));
  assert.equal(world.get(...rock.hit),BLOCK.AIR);
  const restored=new GateWitness(createCelestialFrontierSource(180));
  for(const edit of world.save().edits)assert.ok(restored.set(...edit));
  assert.deepEqual(restored.save(),world.save());
  assert.equal(restored.get(...rock.hit),BLOCK.AIR);
});

test('Windcut Gate site, exact occupancy and native mesh budgets are deterministic',()=>{
  for(const seed of [180,-743,27193]){
    const source=createCelestialFrontierSource(seed);
    const old=createSkylands(seed,VEILREACH_SOURCE_V2);
    const {x,z,floor,radius}=source.gate;
    assert.deepEqual(source.gate,createCelestialFrontierSource(seed).gate);
    const original=old.region(0,0)[0];
    assert.equal(source.get(original.x,old.topAt(original.x,original.z),original.z),
      old.get(original.x,old.topAt(original.x,original.z),original.z));
    const world=new GateWitness(source);
    let meshes=0;
    for(let cx=Math.floor((x-radius)/16);cx<=Math.floor((x+radius)/16);cx++)
      for(let cz=Math.floor((z-radius)/16);cz<=Math.floor((z+radius)/16);cz++){
        const mask=source.sectionMask(cx,cz);
        for(let section=runtimeSectionForY(floor-22);section<=runtimeSectionForY(floor+27);section++){
          const {minY,maxY}=runtimeSectionBounds(section);
          let filled=false;
          for(let px=cx*16;px<cx*16+16&&!filled;px++)
            for(let pz=cz*16;pz<cz*16+16&&!filled;pz++)
              for(let py=minY;py<=maxY&&!filled;py++)filled=source.get(px,py,pz)!==BLOCK.AIR;
          assert.equal(Boolean(mask&1<<(section-1)),filled);
          if(seed!==180||!filled)continue;
          const vertices=meshChunk(world,cx,cz,section);
          if(vertices.length)meshes++;
          validateUpperSectionGeometry(vertices,new Float32Array());
        }
      }
    if(seed===180)assert.ok(meshes>8);
  }
});

test('v53 registers the arch without changing v48 terrain or restoring edits against the wrong source',async()=>{
  const {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld}=await import('../src/manual-biomes/profile-world.mjs');
  const {WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR, WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR}=await import('../src/environment-ground.mjs');
  const seed=27206;
  const inherited=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR));
  const profile=fourRegionProfile(seed,WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR);
  const frontier=new FourRegionWorld(seed,profile);
  const {x,z,floor}=createCelestialFrontierSource(seed).gate;
  assert.equal(inherited.get(x+8,floor+5,z),BLOCK.AIR);
  assert.notEqual(frontier.get(x+8,floor+5,z),BLOCK.AIR);
  assert.deepEqual(frontier.generatedDungeonSite,inherited.generatedDungeonSite);
  for(const y of [-190,-110,-40,0,6,18,64,110,180,256]){
    for(const [px,pz] of [[0,0],[33,42],[x+64,z+64]])
      assert.equal(frontier.get(px,y,pz),inherited.get(px,y,pz));
  }
  const witness={x:x+.5,feet:floor+1,z:z+.5,onGround:true};
  assert.deepEqual(observeWindcutGate(frontier,witness,()=>true),[x,floor+1,z]);
  assert.equal(observeWindcutGate(frontier,{...witness,onGround:false},()=>true),null);
  assert.equal(observeWindcutGate(frontier,witness,()=>false),null);
  assert.ok(frontier.set(x,floor+17,z,BLOCK.AIR));
  assert.equal(observeWindcutGate(frontier,witness,()=>true),null);
  assert.ok(frontier.set(x+8,floor+5,z,BLOCK.AIR));
  const restored=restoreFourRegionWorld(frontier.save(),profile);
  assert.deepEqual(restored.save(),frontier.save());
  assert.equal(restored.get(x+8,floor+5,z),BLOCK.AIR);
});
