import assert from 'node:assert/strict';
import test from 'node:test';
import {applyBlockAction,BLOCK_NAMES} from '../src/blocks.mjs';
import {BLOCK,collides,meshChunk,raycast} from '../src/voxel.mjs';
import {FourRegionWorld,fourRegionProfile,restoreFourRegionWorld} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR,WORLD_ASCENSION_GLEAMSTEP_GENERATOR} from '../src/environment-ground.mjs';
import {GLEAMSTEP_RUSH_ID} from '../src/veilreach/flora.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {canRenewGleamstepRush,gleamstepFiber,observeGleamstepFiber} from '../src/veilreach-expansion/gleamstep-harvest.mjs';

test('Gleamstep rush grows on native terraces and can be mined from the original fault',()=>{
  const seed=27206;
  const profile=fourRegionProfile(seed,WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR);
  const world=new FourRegionWorld(seed,profile);
  const previous=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_GLEAMSTEP_GENERATOR));
  const site=world.celestialFrontierRavine;
  assert.deepEqual(previous.celestialFrontierRavine,site);
  assert.deepEqual(previous.generatedDungeonSite,world.generatedDungeonSite);
  assert.equal(BLOCK_NAMES[GLEAMSTEP_RUSH_ID],'Gleamstep rush');
  const plants=[];
  for(let x=site.x-20;x<=site.x+20;x++)for(let z=site.z-15;z<=site.z+15;z++)
    for(let y=site.floor+1;y<=site.floor+25;y++)if(world.get(x,y,z)===GLEAMSTEP_RUSH_ID){
      assert.equal(previous.get(x,y,z),BLOCK.AIR);
      assert.equal(previous.get(x,y-1,z),world.get(x,y-1,z));
      assert.ok(previous.get(x,y-1,z));
      assert.deepEqual(world.upperSupportedCells(x,y-1,z),[[x,y,z]]);
      assert.equal(collides(world,x+.5,y,z+.5),false);
      plants.push([x,y,z]);
    }
  assert.ok(plants.length>=50&&plants.length<=250);
  assert.equal(world.set(site.x,site.floor+1,site.z,GLEAMSTEP_RUSH_ID),false);
  let reachable;
  for(const plant of plants){
    const [x,y,z]=plant;
    const player={x:site.x+.5,z:z+.5,feet:site.floor+1,onGround:true};
    const eye=[player.x,player.feet+1.55,player.z];
    const delta=[x+.42-eye[0],y+.5-eye[1],z+.47-eye[2]];
    const length=Math.hypot(...delta),direction=delta.map(component=>component/length);
    const hit=raycast(world,eye,direction,6)?.hit;
    if(hit?.every((value,index)=>value===plant[index])){
      reachable={plant,player,eye,direction};
      break;
    }
  }
  assert.ok(reachable,'The plant can be reached using the ordinary Survival path and Mine ray');
  const {plant,player,eye,direction}=reachable,[x,y,z]=plant;
  const observed={world,player,eye,direction,creative:false,revision:0,residentAt:()=>true};
  assert.equal(gleamstepFiber.id,'artifice:material:plant-fiber');
  assert.deepEqual(observeGleamstepFiber(observed)?.cell,plant);
  assert.equal(observeGleamstepFiber({...observed,creative:true}),null);
  assert.equal(observeGleamstepFiber({...observed,player:{...player,onGround:false}}),null);
  assert.equal(observeGleamstepFiber({...observed,residentAt:(_x,py)=>py!==y-1}),null);
  const root=world.get(x,y-1,z);
  assert.ok(world.set(x,y-1,z,BLOCK.STONE));
  assert.equal(observeGleamstepFiber(observed),null);
  assert.ok(world.set(x,y-1,z,root));
  const mesh=meshChunk(world,Math.floor(x/16),Math.floor(z/16),runtimeSectionForY(y));
  assert.ok(mesh.length);
  validateUpperSectionGeometry(mesh,new Float32Array());
  const result=applyBlockAction(world,eye,direction,'mine',BLOCK.STONE,player);
  assert.equal(result.ok,true);
  assert.equal(result.previous,GLEAMSTEP_RUSH_ID);
  assert.equal(observeGleamstepFiber(observed),null);
  assert.equal(canRenewGleamstepRush(world,plant),true);
  assert.ok(world.set(x,y-1,z,BLOCK.STONE));
  assert.equal(canRenewGleamstepRush(world,plant),false);
  assert.ok(world.set(x,y-1,z,root));
  assert.ok(world.set(...plant,BLOCK.STONE));
  assert.equal(canRenewGleamstepRush(world,plant),false);
  assert.ok(world.set(...plant,BLOCK.AIR));
  const restored=restoreFourRegionWorld(world.save(),profile);
  assert.equal(restored.get(...plant),BLOCK.AIR);
  assert.deepEqual(restored.save(),world.save());

  const [sx,sy,sz]=plants.find(other=>other!==plant);
  const beforeProtectedSupport=world.save();
  const refused=applyBlockAction(world,[sx+.8,sy+2,sz+.8],[0,-1,0],'mine',BLOCK.STONE,player,undefined,
    {allowAffectedCell:([x,y,z])=>x===sx&&y===sy-1&&z===sz});
  assert.equal(refused.ok,false);
  assert.deepEqual(world.save(),beforeProtectedSupport);
  const support=applyBlockAction(world,[sx+.8,sy+2,sz+.8],[0,-1,0],'mine',BLOCK.STONE,player);
  assert.equal(support.ok,true);
  assert.deepEqual(support.affectedCells,[[sx,sy-1,sz],[sx,sy,sz]]);
  assert.equal(world.get(sx,sy,sz),BLOCK.AIR);
});
