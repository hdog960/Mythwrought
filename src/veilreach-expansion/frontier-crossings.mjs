import {waterImmersion} from '../physics.mjs';
import {observeGleamstepRavine} from './gleamstep-ravine.mjs';
import {gleamstepVent,observeFrontierUpdraft} from './windcut-lift.mjs';

const landingIds=Object.freeze(['gleamstep-north-updraft','gleamstep-south-updraft']);
const directions=Object.freeze(['gleamstep-north-to-south','gleamstep-south-to-north']);
const near=(pose,vent)=>Math.hypot(pose.x-vent.x,pose.z-vent.z)<=.32;
const validPose=pose=>pose?.mode==='survival'&&Number.isSafeInteger(pose.tick)&&pose.tick>=0&&
  [pose.x,pose.feet,pose.z].every(Number.isFinite);

// The receiving movement owner verifies each contiguous committed pose against
// its current Survival run. The returned observation goes to the journal owner.
export function qualifyGleamstepCrossing(world,trace,isResident,verifyPose){
  const ravine=(world.base??world).celestialFrontierRavine;
  if(!ravine||!Array.isArray(trace)||trace.length<30||trace.length>9000||
     typeof isResident!=='function'||typeof verifyPose!=='function')return null;

  const first=trace[0],last=trace.at(-1);
  if(!validPose(first)||!validPose(last))return null;
  const departure=observeFrontierUpdraft(world,first,isResident);
  const arrival=observeFrontierUpdraft(world,last,isResident);
  const side=landingIds.indexOf(departure?.id);
  if(side===-1||arrival?.id!==landingIds[1-side]||
     waterImmersion(world,first)!==0||waterImmersion(world,last)!==0)return null;
  const from=gleamstepVent(ravine,side===0?-1:1);
  const to=gleamstepVent(ravine,side===0?1:-1);
  let previous,ascended=false,crossed=false,enteredReturn=false;
  for(const pose of trace){
    if(!validPose(pose)||verifyPose(pose)!==true)return null;
    if(previous&&(pose.tick!==previous.tick+1||
       Math.hypot(pose.x-previous.x,pose.feet-previous.feet,pose.z-previous.z)>1))return null;
    previous=pose;
    if(!ascended)ascended=near(pose,from)&&pose.feet>=from.upper-.015;
    else if(!crossed)crossed=Boolean(observeGleamstepRavine(world,pose,isResident));
    else if(!enteredReturn)enteredReturn=near(pose,to)&&pose.feet>=ravine.floor+.75;
  }
  if(!enteredReturn)return null;
  return Object.freeze({
    kind:'frontier-crossing-completed',sourceRef:directions[side],quantity:1,
    from:Object.freeze(departure.point),to:Object.freeze(arrival.point),beginTick:first.tick,endTick:last.tick
  });
}
