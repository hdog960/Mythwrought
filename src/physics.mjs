// MYTHWROUGHT v0.06 — deterministic AABB voxel walking and jumping.
// Uses WORLD voxel coordinates; no isolated physics dimension or save-schema changes.
// An accessible, responsive first-person controller; not a Souls-style stamina system.
import {BLOCK,BODY_RADIUS,BODY_HEIGHT,WORLD_MAX_Y,WORLD_MIN_Y,collides as terrainCollides} from './voxel.mjs';
import {PHYSICAL_MIN_Y,PHYSICAL_MAX_Y} from './world-height.mjs';
export const MOVEMENT_MAX_FEET=PHYSICAL_MAX_Y+1-BODY_HEIGHT;
// Physical envelope belongs to movement, not natural generation or saved voxels.
function collides(world,x,feet,z){
  return feet<PHYSICAL_MIN_Y||feet>MOVEMENT_MAX_FEET||terrainCollides(world,x,feet,z);
}
import {WATER_CANDIDATE_ID,parseWaterCell,waterSurfaceHeight} from './block-packs/pack-2/water.mjs';
export const WALK_SPEED=4.25;
export const SWIM_SPEED=2.6;
const SWIM_THRESHOLD=.35, SWIM_ASCENT=2.4, SWIM_DESCENT=-1.8;
// Integrate the original water prism over the actual rectangular body footprint.
// Original fluid surface is affine along one horizontal axis, so integrating
// the positive part of a linear height is exact (no corner-sample bias).
function positiveMean(a,b){
 if(a>=0&&b>=0)return (a+b)*.5;
 if(a<=0&&b<=0)return 0;
 const hi=Math.max(a,b);return hi*hi/(2*Math.abs(a-b));
}
function waterFraction(world,p,base,height){
 if(typeof world?.getPack2State!=='function')return 0;
 if(![p.x,p.z,base,height].every(Number.isFinite)||height<=0)return 0;
 const x0=p.x-BODY_RADIUS,x1=p.x+BODY_RADIUS,z0=p.z-BODY_RADIUS,z1=p.z+BODY_RADIUS;
 const minX=Math.floor(x0),maxX=Math.floor(x1),minZ=Math.floor(z0),maxZ=Math.floor(z1),bottom=Math.floor(base),top=base+height;
 if(![minX,maxX,minZ,maxZ,bottom,Math.floor(top)].every(Number.isSafeInteger)||maxX-minX>1||maxZ-minZ>1)return 0;
 let volume=0;
 for(let ix=0;ix<=maxX-minX;ix++)for(let iz=0;iz<=maxZ-minZ;iz++){
  const x=minX+ix,z=minZ+iz;
  const left=Math.max(x0,x)-x,right=Math.min(x1,x+1)-x,back=Math.max(z0,z)-z,front=Math.min(z1,z+1)-z;
  const area=(right-left)*(front-back);
  if(area<=0)continue;
  for(let offset=0;offset<3;offset++){
   const y=bottom+offset;
   if(y>=top)break;
   const raw=world.getPack2State(x,y,z);
   if(raw?.id!==WATER_CANDIDATE_ID)continue;
   const cell=parseWaterCell(raw,{allowFalling:true}),lo=Math.max(base,y),hi=Math.min(top,y+1);
   if(hi<=lo)continue;
   const a=y+waterSurfaceHeight(cell,left,back),b=y+waterSurfaceHeight(cell,right,front);
   volume+=area*(positiveMean(a-lo,b-lo)-positiveMean(a-hi,b-hi));
  }
 }
 const fraction=volume/((2*BODY_RADIUS)**2*height);
 return fraction>1-1e-12?1:Math.max(0,Math.min(1,fraction));
}
export function waterImmersion(world,p){
 return waterFraction(world,p,p.feet,BODY_HEIGHT);
}
// Read-only occupancy of the uppermost 0.28 body units; no breathing mechanics.
export function waterHeadImmersion(world,p){
 return waterFraction(world,p,p.feet+BODY_HEIGHT-.28,.28);
}
export const GRAVITY=19.6;
export const JUMP_VELOCITY=7.2;
export const STEP_HEIGHT=1.01;
export const GROUND_PROBE=.065;
export const JUMP_BUFFER=.115;
export const COYOTE_TIME=.09;
const MAX_FRAME_DT=.05;
const MAX_PHYSICS_DT=1/90;
// Ephemeral movement-owned attachment history; never written to player saves.
// Match exact world, pose and velocity so teleport/flight cannot reuse a stale climb.
const climbMomentum=new WeakMap();
// One previous frame, not a saved teleport history. Recovery is allowed only
// when the actual previous end pose became embedded (e.g. a source edit).
const clearFrame=new WeakMap();
const RECOVERY_LIMIT=.25;
function recoverEmbedded(world,p){
 const previous=clearFrame.get(p);
 clearFrame.delete(p);climbMomentum.delete(p);
 const atPreviousEnd=previous?.world===world&&previous.end.x===p.x&&
   previous.end.feet===p.feet&&previous.end.z===p.z;
 if(atPreviousEnd){
  const q=previous.start;
  const distance=Math.hypot(q.x-p.x,q.feet-p.feet,q.z-p.z);
  if(distance>0&&distance<=RECOVERY_LIMIT&&!collides(world,q.x,q.feet,q.z)){
   p.x=q.x;p.feet=q.feet;p.z=q.z;
  }
 }
 p.vX=p.vY=p.vZ=0;p.jumpBuffer=0;p.coyote=0;
 p.onGround=!collides(world,p.x,p.feet,p.z)&&collides(world,p.x,p.feet-.002,p.z);
}
function releaseClimbMomentum(world,p,attached){
  const prior=climbMomentum.get(p);
  if(!attached&&prior?.world===world&&prior.x===p.x&&prior.z===p.z&&
     prior.feet===p.feet&&prior.vY===p.vY)p.vY=0;
  climbMomentum.delete(p);
}

export function findSafeSpawn(world,originX=0,originZ=0){
  const candidates=[];
  for(let r=0;r<=7;r++)
    for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++)
      if(Math.max(Math.abs(dx),Math.abs(dz))===r)candidates.push([originX+dx,originZ+dz]);
  for(const [cx,cz] of candidates){
    const x=Math.floor(cx)+.5,z=Math.floor(cz)+.5;
    for(let y=WORLD_MAX_Y+1;y>WORLD_MIN_Y;y--){
      if(world.get(Math.floor(x),y-1,Math.floor(z))!==BLOCK.AIR &&
         !collides(world,x,y,z) && collides(world,x,y-GROUND_PROBE,z))
        return {x,z,feet:y};
    }
  }
  throw Error('No safe spawn surface within the bounded starting area');
}
export function newPlayer(world){
  return {...findSafeSpawn(world),yaw:Math.PI,pitch:-.12,vX:0,vZ:0,vY:0,
    onGround:true,coyote:COYOTE_TIME,jumpBuffer:0};
}
function resolveAxis(world,p,axis,delta){
  if(!delta)return {blocked:false,stepped:false};
  const destination=p[axis]+delta;
  const x=axis==='x'?destination:p.x;
  const z=axis==='z'?destination:p.z;
  if(!collides(world,x,p.feet,z)){p[axis]=destination;return {blocked:false,stepped:false};}
  if(p.onGround && p.vY<=0 && collides(world,p.x,p.feet-.002,p.z)){
    // Authored stairs, paving, slabs and gravel have REAL partial-height
    // collision boxes. A fixed +1 voxel "step" can leave the ground probe
    // above their surface, making the player jump over otherwise walkable art.
    // Find the first collision-free elevation, not an invented full-block top.
    // Search only on an actual horizontal obstruction; this is not a per-frame
    // terrain-height scan and never changes any asset's collision geometry.
    const probes=8,refinements=8;
    let lower=0,upper=null,clear=true;
    for(let n=1;n<=probes;n++){
      const rise=STEP_HEIGHT*n/probes;
      // The body must be able to rise at its CURRENT position: no clipping
      // through ceilings, overhangs or shaped furniture while stepping.
      if(collides(world,p.x,p.feet+rise,p.z)){clear=false;break;}
      if(!collides(world,x,p.feet+rise,z)){upper=rise;break;}
      lower=rise;
    }
    if(clear && upper!==null){
      // Binary refinement puts feet just ABOVE the true surface (including
      // uneven gravel). The certified ground probe then reaches that surface.
      // A fixed 1.01 rise only reliably contacted full-height blocks.
      for(let n=0;n<refinements;n++){
        const mid=(lower+upper)*.5;
        if(collides(world,p.x,p.feet+mid,p.z)){clear=false;break;}
        if(collides(world,x,p.feet+mid,z))lower=mid;else upper=mid;
      }
      const rise=Math.min(STEP_HEIGHT,upper+.0005);
      if(clear && !collides(world,p.x,p.feet+rise,p.z) &&
         !collides(world,x,p.feet+rise,z) &&
         collides(world,x,p.feet+rise-GROUND_PROBE,z)){
        p.feet+=rise;p[axis]=destination;p.onGround=true;p.vY=0;
        return {blocked:false,stepped:true};
      }
    }
  }
  // Sweep to the last clear fraction instead of moving through or jittering at a wall.
  let lo=0,hi=1;
  for(let n=0;n<14;n++){
    const t=(lo+hi)*.5;
    const px=axis==='x'?p.x+delta*t:p.x;
    const pz=axis==='z'?p.z+delta*t:p.z;
    if(collides(world,px,p.feet,pz))hi=t;else lo=t;
  }
  p[axis]+=delta*lo;
  return {blocked:true,stepped:false};
}
function resolveY(world,p,dt){
  const start=p.feet,next=start+p.vY*dt;
  if(!collides(world,p.x,next,p.z)){p.feet=next;p.onGround=false;return {landed:false,ceiling:false};}
  let lo=0,hi=1;
  for(let n=0;n<16;n++){
    const t=(lo+hi)*.5;
    if(collides(world,p.x,start+(next-start)*t,p.z))hi=t;else lo=t;
  }
  p.feet=start+(next-start)*lo;
  const down=p.vY<0;
  p.vY=0;p.onGround=down;
  return {landed:down,ceiling:!down};
}

export function sweptPlayerDisplacement(world,player,toward,maxDistance){
  if(!player.onGround||!Array.isArray(toward)||toward.length!==3||!toward.every(Number.isFinite)||
     ![player.x,player.feet,player.z,maxDistance].every(Number.isFinite)||maxDistance<=0||maxDistance>3||
     Math.abs(player.feet-toward[1])>=.08||collides(world,player.x,player.feet,player.z))return null;
  const dx=toward[0]-player.x,dz=toward[2]-player.z,distance=Math.hypot(dx,dz);
  if(!distance)return null;
  const ratio=Math.min(1,maxDistance/distance);
  const count=Math.ceil(distance*ratio/.1);
  // Reuse the ordinary body sweep while leaving authored steps and jumps to player input.
  const probe={x:player.x,feet:player.feet,z:player.z,onGround:false};
  for(let index=0;index<count;index++){
    if(resolveAxis(world,probe,'x',dx*ratio/count).blocked||
       resolveAxis(world,probe,'z',dz*ratio/count).blocked)return null;
  }
  if(!collides(world,probe.x,probe.feet-GROUND_PROBE,probe.z))return null;
  return [probe.x,probe.feet,probe.z];
}

const windRides=new WeakMap();
const windBounds=['x','z','lower','upper'];

export function validWindRideSnapshot(snapshot){
  return snapshot!==null&&typeof snapshot==='object'&&Object.keys(snapshot).length===windBounds.length+1&&
    Object.hasOwn(snapshot,'direction')&&(snapshot.direction===1||snapshot.direction===-1)&&
    windBounds.every(key=>Object.hasOwn(snapshot,key)&&Number.isFinite(snapshot[key]))&&
    snapshot.lower<snapshot.upper;
}

export function captureWindRide(world,player){
  const ride=windRides.get(player);
  if(!ride||ride.world!==world)return null;
  const {x,z,lower,upper}=ride.entry;
  const snapshot={direction:ride.direction,x,z,lower,upper};
  return validWindRideSnapshot(snapshot)?snapshot:null;
}

export function restoreWindRide(world,player,snapshot,readWind){
  if(!validWindRideSnapshot(snapshot))return false;
  const entry=readWind?.(player);
  if(!entry||!windBounds.every(key=>entry[key]===snapshot[key]))return false;
  windRides.set(player,{world,direction:snapshot.direction,entry});
  return true;
}

export function stepPlayer(world,p,input,dt,readWind=null){
  if(!Number.isFinite(dt)||dt<0)throw Error('Invalid physics delta');
  if(!Number.isFinite(p.x)||!Number.isFinite(p.z)||!Number.isFinite(p.feet))throw Error('Invalid player position');
  const out={stepped:false,landed:false,jumped:false,hitWall:false,ceiling:false};
  if(!dt)return out;
  if(collides(world,p.x,p.feet,p.z)){
    recoverEmbedded(world,p);out.hitWall=true;return out;
  }
  const frameStart={x:p.x,feet:p.feet,z:p.z};
  const elapsed=Math.min(MAX_FRAME_DT,dt);
  const climbAt=()=>world?.stagedNonblockClimb?.(p)===true;
  const entry=readWind?.(p);
  let ride=windRides.get(p);
  if(ride?.world!==world||!entry)ride=null;
  if(entry&&input.jump&&!climbAt()){
    const direction=ride?-ride.direction:p.feet>=entry.upper-.4?-1:1;
    ride={world,direction,entry};
    out.windStart={direction};
    windRides.set(p,ride);
  }else if(input.jump&&!climbAt())p.jumpBuffer=JUMP_BUFFER;
  if(!ride)windRides.delete(p);
  // dt subdivision limits every physics step: never tunnel through a cube on a slow frame.
  const count=Math.max(1,Math.ceil(elapsed/MAX_PHYSICS_DT));
  const h=elapsed/count;
  let side=Math.max(-1,Math.min(1,Number(input.strafe)||0));
  let front=Math.max(-1,Math.min(1,Number(input.forward)||0));
  const magnitude=Math.hypot(side,front);
  if(magnitude>1){side/=magnitude;front/=magnitude;}
  const yaw=Number.isFinite(p.yaw)?p.yaw:0;
  for(let i=0;i<count;i++){
    const climbing=climbAt();
    releaseClimbMomentum(world,p,climbing);
    const travel=climbing?0:front;
    const directionX=Math.sin(yaw)*travel+Math.cos(yaw)*side;
    const directionZ=Math.cos(yaw)*travel-Math.sin(yaw)*side;
    const immersion=climbing?0:waterImmersion(world,p);
    const startX=p.x,startZ=p.z,startFeet=p.feet;
    const swimming=immersion>=SWIM_THRESHOLD;
    const targetX=directionX*(swimming?SWIM_SPEED:WALK_SPEED);
    const targetZ=directionZ*(swimming?SWIM_SPEED:WALK_SPEED);
    // A support probe helps with step checks, but it must NOT freeze a falling
    // player several centimeters above the floor. Ground contact is near-exact.
    const touchingFloor=collides(world,p.x,p.feet-.002,p.z);
    if(touchingFloor&&p.vY<=0){p.onGround=true;p.coyote=COYOTE_TIME;}
    else if(!touchingFloor){p.onGround=false;p.coyote=Math.max(0,(p.coyote||0)-h);}
    p.jumpBuffer=Math.max(0,(p.jumpBuffer||0)-h);
    if(swimming){p.jumpBuffer=0;p.coyote=0;}
    let jumpedNow=false;
    if(!ride&&!climbing&&!swimming&&p.jumpBuffer>0&&(p.onGround||p.coyote>0)){
      p.vY=JUMP_VELOCITY;p.onGround=false;p.coyote=0;p.jumpBuffer=0;out.jumped=true;jumpedNow=true;
    }
    // Two-thumb release must stop promptly; gradual build-up is pleasant but
    // lingering acceleration after finger-up feels like a stuck joystick.
    const easingX=Math.min(1,h*(Math.abs(targetX)<.0001?(p.onGround?105:50):(p.onGround?17:8)));
    const easingZ=Math.min(1,h*(Math.abs(targetZ)<.0001?(p.onGround?105:50):(p.onGround?17:8)));
    p.vX+=(targetX-p.vX)*easingX;
    p.vZ+=(targetZ-p.vZ)*easingZ;
    for(const axis of ['x','z']){
      const velocityAxis=axis==='x'?'vX':'vZ';
      const collision=resolveAxis(world,p,axis,p[velocityAxis]*h);
      out.stepped ||= collision.stepped;
      out.hitWall ||= collision.blocked;
      if(collision.blocked)p[velocityAxis]=0;
    }
    // Horizontal motion can leave support during this very substep. Clear
    // stale grounded state before gravity, without consuming coyote time twice.
    if(p.onGround && !collides(world,p.x,p.feet-.002,p.z))p.onGround=false;
    // A strafe can leave a ladder, or enter/leave water, inside this substep.
    // Use the actual destination pose before vertical forces, not stale mode.
    // Acquire real ladder contact immediately after horizontal movement,
    // except for a normal jump already consumed in this substep.
    const attached=climbAt()&&(climbing||!jumpedNow);
    if(climbing&&!attached)p.vY=0;
    const wetAfter=attached?0:(climbing||p.x!==startX||p.z!==startZ||p.feet!==startFeet
      ?waterImmersion(world,p):immersion);
    const swimAfter=wetAfter>=SWIM_THRESHOLD;
    const wind=ride&&!attached&&!swimAfter?readWind?.(p):null;
    if(ride&&!wind){
      ride=null;
      windRides.delete(p);
      if(!attached&&!swimAfter)p.vY=0;
    }
    if(swimAfter){p.jumpBuffer=0;p.coyote=0;}
    // Don't repeatedly accelerate downward when standing on a stable surface.
    if(attached){
      p.vY=front*2.0;
      p.jumpBuffer=0;p.coyote=0;
    }else if(swimAfter){
      // Existing two-thumb rails: look above/below the horizon while moving
      // forward to surface/dive. A dead zone preserves horizontal swimming.
      // Explicit jump/down wins; simultaneous commands cancel to buoyancy.
      const pitch=Number.isFinite(p.pitch)?p.pitch:0;
      const directed=front>.15&&Math.abs(pitch)>.35;
      const aim=directed?(pitch>0?SWIM_ASCENT:SWIM_DESCENT)*front:0;
      const neutral=(wetAfter-.5)*4;
      const target=input.jump&&input.swimDown?neutral:input.jump?SWIM_ASCENT:
        input.swimDown?SWIM_DESCENT:directed?aim:neutral;
      p.vY=Math.max(-4,Math.min(3,p.vY));
      p.vY+=(target-p.vY)*Math.min(1,8*h);
      if(p.onGround&&p.vY<0)p.vY=0;
    }else if(wind){
      ride.entry=wind;
      const remaining=(ride.direction>0?wind.upper:wind.lower)-p.feet;
      p.vY=ride.direction*Math.max(0,Math.min(8,remaining*ride.direction/h));
      p.jumpBuffer=0;p.coyote=0;
      if(p.vY>0)p.onGround=false;
    }else if(p.onGround&&p.vY<=0)p.vY=0;
    else p.vY=Math.max(-28,p.vY-GRAVITY*h);
    if(p.vY!==0){
      const vertical=resolveY(world,p,h);
      out.landed ||=vertical.landed;out.ceiling ||=vertical.ceiling;
    }
    if(wind&&ride.direction<0&&p.feet<=wind.lower+.002){
      if(collides(world,p.x,p.feet-.002,p.z)){
        out.landed ||= !p.onGround;
        p.onGround=true;
      }
      windRides.delete(p);
      ride=null;
    }
    if(attached&&p.vY!==0){
      if(climbAt())climbMomentum.set(p,{world,x:p.x,z:p.z,feet:p.feet,vY:p.vY});
      else p.vY=0; // either end of the ladder releases imposed climb velocity
    }
  }
  clearFrame.set(p,{world,start:frameStart,end:{x:p.x,feet:p.feet,z:p.z}});
  return out;
}
