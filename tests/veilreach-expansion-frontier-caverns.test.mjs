import assert from 'node:assert/strict';
import test from 'node:test';
import {stepPlayer} from '../src/physics.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as lowerGenerator} from '../src/environment-ground.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {BLOCK,collides,VoxelWorld,meshChunk,raycast} from '../src/voxel.mjs';
import {runtimeMeshKey,runtimeSectionForY} from '../src/world-height.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {openFrontierArchipelago} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {frontierCaverns,observeFrontierCavern,openFrontierCavern,planFrontierCavern} from '../src/veilreach-expansion/frontier-caverns.mjs';

const terrain={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
const seed=27206;
const native=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,lowerGenerator)));

test('forty-six caves carve different routes in original rock and return above ground',()=>{
  assert.equal(frontierCaverns.length,46);
  assert.equal(new Set(frontierCaverns.map(cave=>JSON.stringify(cave.bounds))).size,46);
  assert.deepEqual(frontierCaverns.slice(0,15).map(row=>row.id),[
    'cloudwell-tube','steps-fault','harbors-underquay','lee-root-gallery','skyroot-throat',
    'breakwater-pyrite-niche','outwash-fork','lantern-three-piers','compass-east-cellars',
    'pilgrim-shade-vent','four-gates-cloister','keel-bowl-tube','sundial-morning-cleft',
    'lockwater-interchange','whiteglass-needle'
  ]);
  for(const {id,layout} of frontierCaverns){
    const outside=openFrontierArchipelago(seed,native,layout);
    const source=openFrontierCavern(seed,native,id);
    const {cavern}=source;
    assert.ok(cavern,id);
    assert.deepEqual(cavern,planFrontierCavern(outside,id));
    assert.notEqual(source.profile.sourceVersion,outside.profile.sourceVersion);
    assert.ok(cavern.cuts.every(cell=>outside.get(...cell)!==BLOCK.AIR&&source.get(...cell)===BLOCK.AIR));

    const [x,feet,z]=cavern.approaches[0];
    const player={x:x+.5,z:z+.5,feet,yaw:0,onGround:true,vX:0,vY:0,vZ:0};
    let lowest=feet,observed=false;
    for(const [tx,ty,tz] of cavern.walk){
      const horizontal=Math.abs(tx+.5-player.x)>Math.abs(tz+.5-player.z);
      const axis=horizontal?'x':'z',target=(horizontal?tx:tz)+.5;
      const direction=Math.sign(target-player[axis]);
      player.yaw=horizontal?direction*Math.PI/2:direction>0?0:Math.PI;
      for(let i=0;i<900&&direction*(target-player[axis])>.025;i++){
        stepPlayer(source,player,{forward:1},1/60);
        assert.equal(collides(source,player.x,player.feet,player.z),false);
      }
      for(let i=0;i<40&&!player.onGround;i++)stepPlayer(source,player,{},1/60);
      assert.ok(player.onGround&&Math.abs(player.x-tx-.5)<.12&&Math.abs(player.z-tz-.5)<.12&&
        Math.abs(player.feet-ty)<.03,`${id} ${tx},${ty},${tz} ${JSON.stringify(player)}`);
      const marker=observeFrontierCavern(source,source,player,()=>true);
      if(marker){
        assert.deepEqual(marker,{id,point:[tx,ty,tz]});
        assert.equal(observeFrontierCavern(source,source,player,()=>false),null);
        const edited={...source,edits:new Map([[[tx,ty-1,tz].join(','),source.get(tx,ty-1,tz)]])};
        assert.equal(observeFrontierCavern(source,edited,player,()=>true),null);
        observed=true;
      }
      lowest=Math.min(lowest,player.feet);
    }
    assert.ok(observed,id);
    assert.ok(feet-lowest>=7,id);
    assert.ok(Math.abs(player.feet-feet)<.03,id);
  }
});

test('undercroft refuses failed supports and projects cave cells through targeting, masks and edit replay',()=>{
  const {id,layout}=frontierCaverns[0];
  assert.equal(openFrontierCavern(seed,terrain,id,()=>false).cavern,null);
  const original=openFrontierArchipelago(seed,terrain,layout);
  const source=openFrontierCavern(seed,terrain,id);
  const [x,feet,z]=source.cavern.walk[2];
  const blocked={...original,get:(px,y,pz)=>px===x&&y===feet-1&&pz===z?BLOCK.AIR:original.get(px,y,pz)};
  assert.equal(planFrontierCavern(blocked,id),null);
  const makeWorld=()=>new class extends VoxelWorld{
    naturalAndLandmarkBlock(x,y,z){return source.get(x,y,z);}
  }(seed);
  const world=makeWorld();
  const section=runtimeSectionForY(feet),cx=Math.floor(x/16),cz=Math.floor(z/16);
  assert.ok(source.occupied(runtimeMeshKey(cx,cz,section)));
  validateUpperSectionGeometry(meshChunk(world,cx,cz,section),new Float32Array());
  assert.deepEqual(raycast(world,[x+.5,feet+1.1,z+.5],[0,-1,0]).hit,[x,feet-1,z]);
  assert.equal(world.set(x,feet,z,BLOCK.STONE),true);
  const reloaded=makeWorld();
  for(const edit of world.save().edits)reloaded.set(...edit);
  assert.equal(reloaded.get(x,feet,z),BLOCK.STONE);
  assert.deepEqual(reloaded.save(),world.save());
});
