// Read-only collision view for the existing walking engine. Does not replace
// stepPlayer, mount a production callback, or mutate the original world.
import {PHYSICAL_MIN_Y,PHYSICAL_MAX_Y} from '../../world-height.mjs';
const EPS=1e-9;
export function createRiderPhysicsView(world,scene,isResident){
 if(!world||typeof world.get!=='function'||typeof scene?.machineBodyFits!=='function'||typeof isResident!=='function')throw Error('original rider collision host required');
 // Preserve original method receiver and dynamically read existing overlays.
 // Explicit methods are the actual stepPlayer/collides read surface.
 const view={
   get(x,y,z){return world.get(x,y,z);},
   getPack2State(x,y,z){return world.getPack2State?.(x,y,z);},
   rotationAt(x,y,z){return world.rotationAt?.(x,y,z)??0;},
   get pack3Runtime(){return world.pack3Runtime;},
   manual14Collision(body){return world.manual14Collision?.(body)??false;},
   pack5Collision(body){return world.pack5Collision?.(body)??false;},
   stagedNonblockClimb(actor){return world.stagedNonblockClimb?.(actor)===true;},
   stagedNonblockCollision(body){
     if(!Array.isArray(body)||body.length!==6||!body.every(Number.isFinite)||![0,1,2].every(i=>body[i]<body[i+3]))return true;
     if(body[1]<PHYSICAL_MIN_Y||body[4]>PHYSICAL_MAX_Y+1+EPS)return true;
     let n=0;
     for(let x=Math.floor(body[0]+EPS);x<=Math.floor(body[3]-EPS);x++)
      for(let y=Math.floor(body[1]+EPS);y<=Math.floor(body[4]-EPS);y++)
       for(let z=Math.floor(body[2]+EPS);z<=Math.floor(body[5]-EPS);z++)
        if(++n>64||isResident(x,y,z)!==true)return true;
     if(typeof world.stagedNonblockCollision==='function'&&world.stagedNonblockCollision(body)!==false)return true;
     return !scene.machineBodyFits(body);
   }
 };
 return Object.freeze(view);
}
