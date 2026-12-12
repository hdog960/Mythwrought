import {WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR} from '../environment-ground.mjs';
import {BLOCK,worldKey} from '../voxel.mjs';
import {model} from '../../mob-preview/models.mjs';
import {archipelagoWildlife,findArchipelagoWildlifeSite} from './frontier-archipelago-wildlife.mjs';

const driftstilt=archipelagoWildlife.find(({species})=>species.id==='frontier-verdant-driftstilt');
const mesh=model(driftstilt.shape);

export function openLatticeWildlife(world){
  const base=world.base??world;
  if(base.generationProfile?.generator!==WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR||
     base.celestialFrontierArchipelago?.id!=='lattice-sound')return null;
  const source={archipelago:base.celestialFrontierArchipelago,profile:base.upperSourceProfile,
    get:(...point)=>base.naturalAndLandmarkBlock(...point)};
  const starter=source.archipelago.islands[0];
  const species=driftstilt.species;
  const originalSupport=(x,y,z)=>{
    const point=[x,y,z],block=source.get(...point);
    return block!==BLOCK.AIR&&world.get(...point)===block&&!world.edits?.has(worldKey(...point))&&
      !world.getPack2State?.(...point)&&!world.pack3Runtime?.get?.(point)&&!world.pack5Layer?.cell?.(point);
  };
  return Object.freeze({species,mesh,
    active:phase=>driftstilt.active.includes(phase),
    observe(query,observer,phase){
      if(observer[1]<starter.floor-4||Math.hypot(observer[0]-starter.x,observer[2]-starter.z)>21)return null;
      const sight=findArchipelagoWildlifeSite(source,species.id,query,phase,originalSupport);
      return sight&&Math.hypot(...observer.map((value,axis)=>value-sight.point[axis]))>=2?sight.point:null;
    },
    directive(mob,query,elapsed){
      const [x,y,z]=mob.position,[ox,,oz]=mob.origin;
      const bearing=Math.sin(elapsed*.8)*Math.PI;
      const dx=Math.hypot(x-ox,z-oz)>2.2?ox-x:Math.sin(bearing);
      const dz=Math.hypot(x-ox,z-oz)>2.2?oz-z:Math.cos(bearing);
      const length=Math.hypot(dx,dz)||1,heading=[dx/length,dz/length];
      const ahead=[x+heading[0]*.45,y,z+heading[1]*.45];
      if(!query.grounded(ahead,species.body))return {state:'forage',heading:[0,0]};
      return {state:'roam',heading};
    },
  });
}
