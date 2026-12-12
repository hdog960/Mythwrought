import assert from 'node:assert/strict';
import test from 'node:test';
import {createSkylands,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {placeWindcutGate} from '../src/veilreach-expansion/windcut-gate.mjs';
import {placeGleamstepRavine,gleamstepBlock,observeGleamstepRavine} from '../src/veilreach-expansion/gleamstep-ravine.mjs';
import {BLOCK,meshChunk} from '../src/voxel.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {runtimeSectionBounds,runtimeSectionForY} from '../src/world-height.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {createCelestialFrontierSource} from '../src/veilreach-expansion/source.mjs';
import {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR,WORLD_ASCENSION_GLEAMSTEP_GENERATOR} from '../src/environment-ground.mjs';

test('Gleamstep has two native ridges and a walkable exposed fault bookended by open sky',()=>{
  const seed=27206,inherited=createSkylands(seed,VEILREACH_SOURCE_V2);
  const first=placeWindcutGate(inherited),site=placeGleamstepRavine(inherited,first);
  const {x,z,floor,radius}=site;
  assert.deepEqual(placeGleamstepRavine(createSkylands(seed,VEILREACH_SOURCE_V2),first),site);
  const source=createCelestialFrontierSource(seed,{gleamstep:true});
  const profile=fourRegionProfile(seed,WORLD_ASCENSION_GLEAMSTEP_GENERATOR);
  const world=new FourRegionWorld(seed,profile);
  const previous=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR));
  assert.deepEqual(source.ravine,site);
  assert.deepEqual(world.celestialFrontierGate,previous.celestialFrontierGate);
  assert.deepEqual(world.generatedDungeonSite,previous.generatedDungeonSite);
  const rock=[x-12,floor+8,z];
  assert.equal(previous.get(...rock),BLOCK.AIR);
  assert.equal(world.get(...rock),gleamstepBlock(site,...rock));
  assert.notEqual(world.get(...rock),BLOCK.AIR);
  assert.equal(world.get(x,floor+1,z),BLOCK.AIR);
  assert.notEqual(world.get(x-12,floor+8,z),BLOCK.AIR);
  assert.notEqual(world.get(x+12,floor+8,z),BLOCK.AIR);
  assert.equal(world.get(x,floor,z-23),BLOCK.AIR);
  assert.equal(world.get(x,floor,z+23),BLOCK.AIR);
  for(const sign of [-1,1]){
    const player={x:x+.5,z:z+.5-sign*16,feet:floor+1,yaw:sign>0?0:Math.PI,
      vX:0,vY:0,vZ:0,onGround:true};
    for(let i=0;i<500&&sign*(player.z-z-.5)<16;i++){
      assert.equal(stepPlayer(world,player,{forward:1},1/60).hitWall,false);
      assert.equal(player.feet,floor+1);
    }
    assert.ok(sign*(player.z-z-.5)>=16);
  }
  let visible=0;
  for(let cx=Math.floor((x-radius)/16);cx<=Math.floor((x+radius)/16);cx++)
    for(let cz=Math.floor((z-radius)/16);cz<=Math.floor((z+radius)/16);cz++){
      const mask=source.sectionMask(cx,cz);
      assert.equal(source.sectionMask(cx,cz,true),mask);
      for(let section=runtimeSectionForY(floor-20);section<=runtimeSectionForY(floor+25);section++){
        const {minY,maxY}=runtimeSectionBounds(section);
        let occupied=false;
        for(let px=cx*16;px<cx*16+16&&!occupied;px++)
          for(let pz=cz*16;pz<cz*16+16&&!occupied;pz++)
            for(let y=minY;y<=maxY&&!occupied;y++)occupied=source.get(px,y,pz)!==BLOCK.AIR;
        assert.equal(Boolean(mask&1<<(section-1)),occupied);
        if(!occupied)continue;
        const mesh=meshChunk(world,cx,cz,section);
        validateUpperSectionGeometry(mesh,new Float32Array());
        if(mesh.length)visible++;
      }
    }
  assert.ok(visible>8);
  const witness={x:x+.5,z:z+.5,feet:floor+1,onGround:true};
  assert.deepEqual(observeGleamstepRavine(world,witness,()=>true),[x,floor+1,z]);
  assert.equal(observeGleamstepRavine(previous,witness,()=>true),null);
  assert.equal(observeGleamstepRavine(world,{...witness,onGround:false},()=>true),null);
  assert.equal(observeGleamstepRavine(world,witness,px=>px!==x-7),null);
  assert.ok(world.set(x+7,floor+1,z,BLOCK.AIR));
  assert.equal(observeGleamstepRavine(world,witness,()=>true),null);
  assert.ok(world.set(...rock,BLOCK.AIR));
  const restored=restoreFourRegionWorld(world.save(),profile);
  assert.deepEqual(restored.save(),world.save());
  assert.equal(restored.get(...rock),BLOCK.AIR);
});
