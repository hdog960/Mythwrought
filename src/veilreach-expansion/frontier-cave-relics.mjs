import {BLOCK,raycast} from '../voxel.mjs';
import {worldGeneratorForFrontierCavern} from './frontier-cavern-catalog.mjs';
import {observeFrontierCavern} from './frontier-caverns.mjs';

function caveRelic(slug,name,cavern,placement,use){
  return Object.freeze({id:'veilreach:artifact:'+slug,name,cavern,placement,use});
}
export const frontierCaveRelics=Object.freeze([
  caveRelic('cloudwell-tube-gauge','Cloudwell Tube Gauge','cloudwell-tube','Covered ceiling beside the converging tube',
    'Compares the rise of either mouth against the protected reference in the tube.'),
  caveRelic('steps-fault-marker-pin','Steps Fault Marker Pin','steps-fault','Upper lip of the first blind gallery',
    'Distinguishes the inspection end from the much shorter original descent.'),
  caveRelic('underquay-pier-sounding','Underquay Pier Sounding','harbors-underquay','Stone above the retained pier lane',
    'Reports the sheltered route as a loop with an original pier rather than a through cave.'),
  caveRelic('lee-root-drain-tab','Lee-root Drain Tab','lee-root-gallery','Roof joint above the original return turn',
    'Establishes the roof-to-turn reference for the surviving low gallery plan.'),
  caveRelic('keel-tube-bend-rule','Keel Tube Bend Rule','keel-bowl-tube','Retained rib at the blind tube bend',
    'Marks the water-worn returning bend on a field sketch.'),
  caveRelic('lockwater-spur-stop','Lockwater Spur Stop','lockwater-interchange','Ceiling notch of the connected secondary channel',
    'Identifies which of the two channel openings lines up with the basin landmark.')
]);

export function planFrontierCaveRelic(source){
  const landmark=source.cavern?.landmark;
  const relic=frontierCaveRelics.find(row=>row.cavern===landmark?.id);
  if(!relic)return null;
  const [x,feet,z]=landmark.point;
  const target=[x,landmark.roof,z];
  const hit=raycast(source,[x+.5,feet+1.4,z+.5],[0,1,0],5);
  if(!hit?.hit?.every((value,axis)=>value===target[axis])||source.get(...target)===BLOCK.AIR)return null;
  return Object.freeze({...relic,cell:Object.freeze(target)});
}

export function observeFrontierCaveRelic({source,world,player,isResident,mode,verifyInspection}){
  if(mode!=='survival'||typeof verifyInspection!=='function')return null;
  const plan=planFrontierCaveRelic(source);
  if(!plan||observeFrontierCavern(source,world,player,isResident)?.id!==plan.cavern||
     verifyInspection({id:plan.id,profile:source.profile,cell:plan.cell})!==true)return null;
  return Object.freeze({id:plan.id,cavern:plan.cavern,cell:plan.cell});
}

export function mountedFrontierCaveRelic(world) {
  const base = world.base ?? world;
  const cavern = base.celestialFrontierCavern, profile = base.upperSourceProfile;
  if (!profile || base.generationProfile?.generator !== worldGeneratorForFrontierCavern(cavern?.id)) return null;
  const source = { cavern, profile, get: (...cell) => base.naturalAndLandmarkBlock(...cell) };
  const plan = planFrontierCaveRelic(source);
  return plan ? { ...plan, source } : null;
}

export function inspectMountedFrontierCaveRelic(relic, world, player, isResident, sight) {
  if (!relic || !sight) return null;
  return observeFrontierCaveRelic({ source: relic.source, world, player, isResident,
    mode: 'survival', verifyInspection: ({ cell }) => {
      const hit = raycast(world, sight.eye, sight.direction, 5);
      return hit?.hit?.every((coordinate, axis) => coordinate === cell[axis]) === true;
    } });
}
