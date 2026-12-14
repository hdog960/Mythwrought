import {gleamstepVent,observeFrontierUpdraft} from './windcut-lift.mjs';
import {observeGleamstepRavine} from './gleamstep-ravine.mjs';

const launches=['gleamstep-north-updraft','gleamstep-south-updraft'];
const routes=['gleamstep-north-to-south','gleamstep-south-to-north'];
const near=(point,site,tolerance)=>Math.hypot(point.x-site.x,point.z-site.z)<=tolerance;
const unchanged=(a,b)=>a.x===b.x&&a.feet===b.feet&&a.z===b.z;

export function createGleamstepCrossingWitness(world,resident,options){
  const site=(world.base??world).celestialFrontierRavine;
  if(!site||!site.launches?.every(Number.isSafeInteger))return null;
  const vents=[-1,1].map((side,index)=>({...gleamstepVent(site,side),lower:site.launches[index]}));
  const point=vent=>[Math.floor(vent.x),vent.lower,Math.floor(vent.z)];
  const expected=vents.map((from,index)=>Object.freeze({id:routes[index],
    from:Object.freeze(point(from)),to:Object.freeze(point(vents[1-index]))}));
  let trip=null,last=null;

  function sample(before,after,result){
    if(last&&!unchanged(last,before))trip=null;
    last={x:after.x,feet:after.feet,z:after.z};
    if(result.windStart?.direction===1){
      const launch=observeFrontierUpdraft(world,before,resident);
      const side=launches.indexOf(launch?.id);
      if(side>=0)trip={side,phase:'ascending',midpoint:false};
    }
    if(!trip)return null;
    const from=vents[trip.side],to=vents[1-trip.side];
    const ascentSide=trip.side===0?1:-1;
    if(trip.phase==='ascending'){
      if(!near(after,from,.36)||after.feet<from.lower-.03){trip=null;return null;}
      if(Math.abs(after.feet-from.upper)<.031)trip.phase='crossing';
      return null;
    }
    if(trip.phase==='crossing'){
      if(result.windStart?.direction===-1&&trip.midpoint&&near(before,to,.32)&&
         Math.abs(before.feet-to.upper)<.4){
        trip.phase='descending';
        return null;
      }
      if(Math.abs(after.x-from.x)>1.35||
         ascentSide*(after.z-from.z)<-.45||ascentSide*(after.z-to.z)>.45||
         after.feet<site.floor+.68||after.feet>site.floor+2.4){trip=null;return null;}
      if(ascentSide*(before.z-site.z)<0&&ascentSide*(after.z-site.z)>=0&&
         observeGleamstepRavine(world,after,resident,options))trip.midpoint=true;
      return null;
    }
    if(!near(after,to,.36)||after.feet>to.upper+.4){trip=null;return null;}
    const arrival=observeFrontierUpdraft(world,after,resident);
    if(arrival?.id!==launches[1-trip.side])return null;
    const proof=expected[trip.side];
    trip=null;
    return proof;
  }

  return Object.freeze({sample,expected:Object.freeze(expected),reset(){trip=null;last=null;}});
}
