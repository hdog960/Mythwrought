import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK,collides} from '../src/voxel.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {physicalRegionAt} from '../src/world-height.mjs';
import {describeCandidateObject,createCandidateScene} from '../src/nonblock/candidate-scene.mjs';
import {projectMovementObservation} from '../src/age-of-integration/movement-observation.mjs';
const dt=1/90;
function mount(orientation=0){
 const placement={sceneId:'scene36:ladder-assembly',anchor:[0,100,0],orientation};
 const obj=describeCandidateObject(179,placement),world=new VoxelWorld(179);
 for(const cell of obj.supports)assert.equal(world.set(...cell,BLOCK.STONE),true);
 const key=c=>physicalRegionAt(...c).key;
 const anchorKey=key(placement.anchor),supportKey=key(obj.supports[0]);
 const residents=new Set([anchorKey,...obj.supports.map(key)]);
 const scene=createCandidateScene(179,'gi-ladder-fixture-'+orientation,[placement],{
  storage:{getItem:()=>null,setItem:()=>{}},residentAt:(...c)=>residents.has(key(c)),
  blockAt:(...c)=>world.get(...c)!==BLOCK.AIR,voxelPick:()=>null});
 world.stagedNonblockClimb=p=>scene.climbableAt(p);
 world.stagedNonblockCollision=b=>scene.bodyIntersects(b);
 const [dx,dz]=[[0,-.20],[.20,0],[0,.20],[-.20,0]][orientation];
 const player={x:.5+dx,z:.5+dz,feet:100.1,yaw:0,pitch:0,vX:0,vY:0,vZ:0,onGround:false,coyote:0,jumpBuffer:0};
 const scope={worldId:'fixture-world',profileId:'fixture-profile',revision:'fixture-physics',actorId:'fixture-player',source:'original:step-player'};
 const context={...scope,mode:'survival',active:true,visible:true,continuous:true,riding:false,writable:true,sequence:1,attemptId:'1'};
 const cursor={...scope,sequence:0};
 function tick(input,patch={}){
  const before={...player},clearBefore=!collides(world,player.x,player.feet,player.z),climbBefore=scene.climbableAt(player);
  const result=stepPlayer(world,player,input,dt),after={...player};
  const args={scope,context,cursor,before,after,result,dt,contact:{clearBefore,clearAfter:!collides(world,player.x,player.feet,player.z),climbBefore,climbAfter:scene.climbableAt(player),liquidKnown:false},...patch};
  return {args,out:projectMovementObservation(args)};
 }
 return {world,obj,scene,player,residents,anchorKey,supportKey,context,tick};
}
test('GI4 actual original authored ladder in all four rotations yields review-only climb; removed support denies',()=>{
 for(let orientation=0;orientation<4;orientation++){
  const s=mount(orientation);
  assert.equal(s.scene.climbableAt(s.player),true);
  const a=s.tick({forward:1});
  assert.equal(a.out.ok,true);assert.equal(a.out.event.kind,'climb-ascent-observation');
  assert.ok(a.out.event.rise>0);assert.equal(a.out.event.eligibleForXp,false);
  assert.equal(a.out.event.durable,false);assert.equal(a.out.event.reviewOnly,true);
  assert.equal(projectMovementObservation({...a.args,cursor:a.out.proposedCursor}).ok,false);
  for(const cell of s.obj.supports)assert.equal(s.world.set(...cell,BLOCK.AIR),true);
  assert.equal(s.scene.climbableAt(s.player),false);
  assert.equal(s.tick({}).out.ok,false);assert.ok(s.player.vY<0);
 }
});
test('GI4 actual separately resident ladder support unload denies; discontinuous remount never grants',()=>{
 const s=mount();
 assert.notEqual(s.anchorKey,s.supportKey);
 assert.equal(s.tick({forward:1}).out.ok,true);
 s.residents.delete(s.supportKey);
 assert.equal(s.scene.climbableAt(s.player),false);
 assert.equal(s.scene.visible().length,0);
 assert.equal(s.tick({}).out.ok,false);
 s.residents.add(s.supportKey);
 assert.equal(s.scene.climbableAt(s.player),true);
 assert.equal(s.tick({forward:1},{context:{...s.context,continuous:false}}).out.ok,false);
});
