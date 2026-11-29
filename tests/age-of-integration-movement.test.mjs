import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK,collides} from '../src/voxel.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {stepPlayer,waterImmersion,waterHeadImmersion} from '../src/physics.mjs';
import {waterCell} from '../src/block-packs/pack-2/water.mjs';
import {projectMovementObservation} from '../src/age-of-integration/movement-observation.mjs';
const scope={worldId:'fixture-world',profileId:'fixture-profile',actorId:'fixture-player',revision:'fixture-physics',source:'original:step-player'};
const context={...scope,mode:'survival',active:true,visible:true,writable:true,continuous:true,riding:false,sequence:1,attemptId:'1'};
const cursor={...scope,sequence:0},dt=1/90,Y=-30;
function room(){
 const base=new VoxelWorld(179);
 for(let x=-2;x<=4;x++)for(let z=-2;z<=3;z++){
  base.set(x,Y-2,z,BLOCK.STONE);
  for(let y=Y-1;y<=Y+4;y++)base.set(x,y,z,BLOCK.AIR);
 }
 return new Pack2LiveWorld(base);
}
function hero(p={}){return {x:.5,z:.5,feet:Y,yaw:Math.PI/2,pitch:0,vX:0,vY:0,vZ:0,onGround:true,coyote:.09,jumpBuffer:0,...p};}
function tick(world,p,input){
 const before={...p},clearBefore=!collides(world,p.x,p.feet,p.z),climbBefore=world.stagedNonblockClimb?.(p)===true;
 const bodyBefore=waterImmersion(world,p),headBefore=waterHeadImmersion(world,p);
 const result=stepPlayer(world,p,input,dt),after={...p};
 const contact={clearBefore,clearAfter:!collides(world,p.x,p.feet,p.z),climbBefore,climbAfter:world.stagedNonblockClimb?.(p)===true,
 liquidKnown:true,bodyBefore,headBefore,bodyAfter:waterImmersion(world,p),headAfter:waterHeadImmersion(world,p)};
 const args={scope,context,cursor,before,after,result,contact,dt};
 return {args,out:projectMovementObservation(args)};
}
test('GI4 actual original step onto a solid block yields one review-only observation',()=>{
 const w=room();for(let x=-2;x<=4;x++)for(let z=-2;z<=3;z++)w.set(x,Y-1,z,BLOCK.STONE);
 for(let z=-2;z<=2;z++)w.set(2,Y,z,BLOCK.STONE);
 const p=hero();let accepted;
 for(let n=0;n<120;n++){const r=tick(w,p,{forward:1});if(r.out.ok){accepted=r;break;}}
 assert.ok(accepted);assert.equal(accepted.out.event.kind,'ground-step-observation');
 assert.equal(accepted.out.event.eligibleForXp,false);
 assert.equal(projectMovementObservation({...accepted.args,cursor:accepted.out.proposedCursor}).ok,false);
 assert.equal(projectMovementObservation({...accepted.args,context:{...context,mode:'creative'}}).ok,false);
 assert.equal(projectMovementObservation({...accepted.args,context:{...context,continuous:false}}).ok,false);
});
test('GI4 actual Pack2 water descent, known and submerged, not a dry fall',()=>{
 const w=room();
 for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)for(let y=Y-1;y<=Y+3;y++)assert.equal(w.placePack2(x,y,z,76,waterCell()),true);
 const p=hero({onGround:false,coyote:0});let accepted;
 for(let n=0;n<20;n++){const r=tick(w,p,{swimDown:true});if(r.out.ok){accepted=r;break;}}
 assert.ok(accepted);assert.equal(accepted.out.event.kind,'submerged-descent-observation');
 assert.equal(projectMovementObservation({...accepted.args,contact:{...accepted.args.contact,liquidKnown:false}}).ok,false);
 const dry=room(),fall=hero({onGround:false,coyote:0,vY:-1});
 assert.equal(tick(dry,fall,{}).out.ok,false);
});
test('GI4 stationary and ordinary ground movement cannot become skill awards',()=>{
 const w=room();for(let x=-2;x<=4;x++)for(let z=-2;z<=3;z++)w.set(x,Y-1,z,BLOCK.STONE);
 const p=hero();assert.equal(tick(w,p,{}).out.ok,false);
 for(let n=0;n<10;n++)assert.equal(tick(w,p,{forward:1}).out.ok,false);
});
