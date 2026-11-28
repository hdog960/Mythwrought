import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK,collides} from '../src/voxel.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {createGroundDodgeCommit,GROUND_DODGE_COMMIT} from '../src/movement12/actor-dodge-commit.mjs';
import {createDodgeCommand} from '../src/age-of-valor/dodge.mjs';
const identity={worldId:'fixture-world',profileId:'fixture-profile',actionId:'dodge-1',sourceId:'fixture-player'};
function scenario({wall=false,unknown=false,mode='walking'}={}){
 const world=new Pack2LiveWorld(new VoxelWorld(179)),feet=200;
 for(let x=-1;x<=5;x++)for(let z=-1;z<=1;z++)assert.equal(world.set(x,feet-1,z,BLOCK.STONE),true);
 if(wall)for(const y of [200,201])assert.equal(world.set(2,y,0,BLOCK.STONE),true);
 const actor={x:.5,z:.5,feet,vX:0,vY:0,vZ:0,onGround:true,coyote:.09,jumpBuffer:0},before={...actor};
 const commit=createGroundDodgeCommit({world,actor,readAuthority:()=>({world,actor,revision:1,mode}),regionReady:()=>!unknown,geometryReady:()=>true});
 // Fixture only: movement does not produce a scoped AV receipt.
 let movement;
 const dodge=createDodgeCommand({identity,fixture:true,readAuthority:()=>({...identity,active:true,state:'dodging',fixture:true}),maxDistance:3,durationMs:100,move:q=>{
  movement=commit({x:q.direction[0]*q.maxDistance,z:q.direction[1]*q.maxDistance});
  if(movement.contract!==GROUND_DODGE_COMMIT||movement.status!=='committed')return null;
  return {...identity,version:1,fixture:true,accepted:true,blocked:movement.partial,collisionVerified:true,displacement:[actor.x-before.x,actor.z-before.z]};
 }});
 return {world,actor,before,result:dodge.execute([1,0]),get movement(){return movement},dodge};
}
test('detached AV fixture consumes released grounded commit and wall prefix; rejects unknown/nonwalking',()=>{
 const clear=scenario();assert.equal(clear.result.status,'accepted');assert.ok(Math.abs(clear.actor.x-3.5)<1e-8);
 assert.equal(clear.dodge.execute([1,0]).status,'already-used');assert.equal(clear.movement.collisionVerified,undefined);
 const wall=scenario({wall:true});assert.equal(wall.result.status,'accepted');assert.equal(wall.result.blocked,true);assert.ok(wall.actor.x<1.73);assert.equal(collides(wall.world,wall.actor.x,wall.actor.feet,wall.actor.z),false);
 for(const input of [{unknown:true},{mode:'flight'}]){const v=scenario(input);assert.equal(v.result.status,'authority-uncertain');assert.deepEqual(v.actor,v.before);}
});
