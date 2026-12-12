import {BLOCK,worldKey} from '../voxel.mjs';
import {normalizeSpecies} from '../mobs/species.mjs';
import {archipelagoWildlife} from './frontier-archipelago-wildlife.mjs';
import {createFrontierWildlifeModels,frontierWildlife} from './frontier-wildlife.mjs';

const original=frontierWildlife.find(row=>row.id==='frontier-windcut-kite');
const reference=archipelagoWildlife.find(row=>row.species.id==='frontier-cloudveil-needlebeak').species;
const species=normalizeSpecies({...reference,id:original.id,displayName:original.displayName,
  body:{...reference.body,radius:original.radius,height:original.height},render:{...reference.render,model:original.id}});
const mesh=createFrontierWildlifeModels().get(original.id);
const sillOffsets=[-15,-17];
const perchTime=5,flightTime=15,returnTime=5;
export const WINDCUT_KITE_MOLT_FLIGHT_HEIGHT=2;

export function windcutKitePerches(world){
  const base=world.base??world,gate=base.celestialFrontierGate;
  if(!base.celestialFrontierBotany||!gate)return [];
  const perches=sillOffsets.map(dz=>Object.freeze([gate.x+.5,gate.floor+1,gate.z+dz+.5]));
  return perches.some(([,y])=>y<original.elevation[0]||y+4>original.elevation[1])?[]:perches;
}

export function openWindcutKite(world,{readTime=Date.now}={}){
  const base=world.base??world,perches=windcutKitePerches(world);
  if(!perches.length)return null;
  const oldFlights=new Set(),molts=new Map();
  function originalPerch(point,query){
    const [x,y,z]=point.map(Math.floor),support=[x,y-1,z];
    const block=base.naturalAndLandmarkBlock(...support);
    return block!==BLOCK.AIR&&world.get(...support)===block&&!world.edits?.has(worldKey(...support))&&
      !world.getPack2State?.(...support)&&!world.pack3Runtime?.get?.(support)&&
      !world.manual14Layer?.get?.(support)&&!world.pack5Layer?.cell?.(support)&&query.grounded(point,species.body);
  }
  return Object.freeze({species,mesh,count:perches.length,
    active:()=>true,
    observe(query,observer,phase,slot){
      const point=perches[slot],distance=Math.hypot(...point.map((value,axis)=>value-observer[axis]));
      if(distance<1.8||distance>19||!originalPerch(point,query))return null;
      return query.volume([point[0],point[1]+1,point[2]],species.body)==='clear'?point:null;
    },
    resumeAtPerch(id){
      oldFlights.delete(id);
    },
    afterMovement(mob,query,index){
      const perch=perches[index];
      // An original flight can turn below the next streamed section's boundary.
      if(mob.motionMode==='fly'&&!mob.grounded&&mob.position[1]>perch[1]+WINDCUT_KITE_MOLT_FLIGHT_HEIGHT){
        oldFlights.add(mob.id);
        return;
      }
      if(!mob.grounded||!oldFlights.has(mob.id)||!originalPerch(perch,query)||
         Math.hypot(...mob.position.map((value,axis)=>value-perch[axis]))>.16)return;
      const landedAt=readTime();
      if(!Number.isSafeInteger(landedAt)||landedAt<0)return;
      oldFlights.delete(mob.id);
      molts.set(index,Object.freeze({origin:perch,bird:mob.id,landedAt}));
    },
    nearbyMolt(query,observer){
      return [...molts.values()].filter(({origin})=>originalPerch(origin,query)&&
        Math.abs(origin[1]-observer[1])<.65&&Math.hypot(origin[0]-observer[0],origin[2]-observer[2])<1.65&&
        query.lineOfSight([observer[0],observer[1]+1.35,observer[2]],[origin[0],origin[1]+.09,origin[2]]))
        .sort((a,b)=>Math.hypot(a.origin[0]-observer[0],a.origin[2]-observer[2])-
          Math.hypot(b.origin[0]-observer[0],b.origin[2]-observer[2]));
    },
    directive(mob,query,age,observer,phase,slot){
      const [x,y,z]=mob.position,[ox,oy,oz]=mob.origin;
      const distance=Math.hypot(x-observer[0],y-observer[1],z-observer[2]);
      const cycle=(age+slot*.55)%(perchTime+flightTime+returnTime);
      const startled=distance<3.1;
      const perched=mob.grounded&&(phase==='night'||cycle<perchTime);
      if(perched&&!startled)return {state:'perch',heading:[0,0]};
      let target=[ox,oy,oz];
      if(startled){
        const dx=x-observer[0],dz=z-observer[2],length=Math.hypot(dx,dz)||1;
        target=[ox+3*dx/length,oy+4,oz+3*dz/length];
      }else if(phase!=='night'&&cycle>=perchTime&&cycle<perchTime+flightTime){
        const angle=Math.max(0,cycle-perchTime-2)*.54;
        target=[ox+3*Math.sin(angle),oy+4,oz+3*(Math.cos(angle)-1)];
      }
      const dx=target[0]-x,dy=target[1]-y,dz=target[2]-z;
      const range=Math.hypot(dx,dy,dz);
      if(range<.02)return {state:'perch',heading:[0,0]};
      const ratio=Math.min(.35/range,1);
      const ahead=[x+dx*ratio,y+dy*ratio,z+dz*ratio];
      if(query.volume(ahead,species.body)!=='clear')return {state:'hold-flight',heading:{direction:[0,0],mode:'fly'}};
      return {state:startled?'flee':target[1]===oy?'return-to-perch':'circle-updraft',
        heading:{direction:[dx/range,dz/range],vertical:dy/range,mode:'fly',pace:Math.min(1,range*1.8)}};
    },
  });
}
