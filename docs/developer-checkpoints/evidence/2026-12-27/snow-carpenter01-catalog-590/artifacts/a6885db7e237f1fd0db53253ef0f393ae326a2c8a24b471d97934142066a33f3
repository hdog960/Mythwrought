// Read-only actual M7 switchback navigation. Select retained, supported
// positions within the existing authored route, never carve or install cells.
import {BLOCK,collides} from '../voxel.mjs';
import {stepPlayer} from '../physics.mjs';
const freeze=Object.freeze;
const at=(p)=>({x:p.x+.5,z:p.z+.5,feet:p.feet,yaw:0,pitch:0,
 vX:0,vZ:0,vY:0,onGround:true,coyote:.09,jumpBuffer:0});
const nativeController=Object.freeze({collides,stepPlayer});
const supported=(world,p,collision=collides)=>!collision(world,p.x+.5,p.feet,p.z+.5)&&
 collision(world,p.x+.5,p.feet-.002,p.z+.5);
function advance(world,state,target,controller=nativeController){
 const p={...state};let frames=0;
 for(let n=0;n<120;n++){
  const dx=target.x+.5-p.x,dz=target.z+.5-p.z,d=Math.hypot(dx,dz);
  if(d>.085)p.yaw=Math.atan2(dx,dz);
  controller.stepPlayer(world,p,{forward:d>.085?1:0,strafe:0,jump:false},1/60);
  frames++;
  if(controller.collides(world,p.x,p.feet,p.z)||p.feet<target.feet-1.05)
   return {ok:false,frames,reason:'BODY_OR_DROP'};
  if(Math.hypot(target.x+.5-p.x,target.z+.5-p.z)<=.12&&
     Math.abs(p.feet-target.feet)<=.025&&p.onGround&&
     controller.collides(world,p.x,p.feet-.002,p.z))
   return {ok:true,state:p,frames};
 }
 return {ok:false,frames,reason:'TARGET_NOT_REACHED'};
}
export function traverseRetainedDescent(world,route,controller=nativeController){
 if(!world||typeof world.get!=='function'||!Array.isArray(route)||!route.length)
  throw TypeError('Original world and nonempty route required');
 if(!supported(world,route[0],controller.collides))return freeze({ok:false,frames:0,reached:0,reason:'INITIAL_SUPPORT'});
 let state=at(route[0]),frames=0;
 for(let i=1;i<route.length;i++){
  const r=advance(world,state,route[i],controller);frames+=r.frames;
  if(!r.ok)return freeze({ok:false,frames,reached:i,reason:r.reason,blockedAt:freeze({...route[i]})});
  state=r.state;
 }
 return freeze({ok:true,frames,reached:route.length,reason:null});
}
