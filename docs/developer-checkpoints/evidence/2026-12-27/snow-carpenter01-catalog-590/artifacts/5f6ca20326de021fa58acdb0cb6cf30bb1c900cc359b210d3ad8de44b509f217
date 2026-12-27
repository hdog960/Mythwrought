import {WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR} from '../environment-ground.mjs';
import {BLOCK,worldKey} from '../voxel.mjs';
import {model} from '../../mob-preview/models.mjs';
import {archipelagoWildlife,findArchipelagoWildlifeSite} from './frontier-archipelago-wildlife.mjs';
import {archipelagoEcosystemFor} from './frontier-ecosystems.mjs';

const driftstilt=archipelagoWildlife.find(({species})=>species.id==='frontier-verdant-driftstilt');
const springhare=archipelagoWildlife.find(({species})=>species.id==='frontier-skyroot-springhare');
const driftstiltMesh=model(driftstilt.shape),springhareMesh=model(springhare.shape);
const springhareTurns=[0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI];
const cardinal=[[1,0],[0,1],[-1,0],[0,-1]];

export function openLatticeWildlife(world){
  const base=world.base??world;
  if(base.generationProfile?.generator!==WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR||
     base.celestialFrontierArchipelago?.id!=='lattice-sound')return null;
  return openWildlife(world,base,base.celestialFrontierArchipelago.islands[0],driftstilt,driftstiltMesh);
}

export function openFrontierBotanicalWildlife(world){
  const base=world.base??world;
  if(!base.celestialFrontierBotany)return null;
  const island=base.celestialFrontierArchipelago?.islands.find(site=>archipelagoEcosystemFor(site)?.id===springhare.ecosystem);
  return island?openWildlife(world,base,island,springhare,springhareMesh):null;
}

function openWildlife(world,base,starter,profile,mesh){
  const archipelago=base.celestialFrontierArchipelago;
  const source={archipelago:profile===springhare?{...archipelago,islands:[starter]}:archipelago,profile:base.upperSourceProfile,
    get:(...point)=>base.naturalAndLandmarkBlock(...point)};
  const species=profile.species;
  const originalSupport=(x,y,z)=>{
    const point=[x,y,z],block=source.get(...point);
    return block!==BLOCK.AIR&&world.get(...point)===block&&!world.edits?.has(worldKey(...point))&&
      !world.getPack2State?.(...point)&&!world.pack3Runtime?.get?.(point)&&
      (profile!==springhare||!world.manual14Layer?.get?.(point))&&!world.pack5Layer?.cell?.(point);
  };
  return Object.freeze({species,mesh,
    active:phase=>profile.active.includes(phase),
    observe(query,observer,phase){
      if(observer[1]<starter.floor-4||Math.hypot(observer[0]-starter.x,observer[2]-starter.z)>21)return null;
      const hasRunway=(x,y,z)=>originalSupport(x,y,z)&&cardinal.filter(([dx,dz])=>
        query.grounded([x+.5+dx*.64,y+1,z+.5+dz*.64],species.body)).length>=2;
      const sight=findArchipelagoWildlifeSite(source,species.id,query,phase,profile===springhare?hasRunway:originalSupport);
      return sight&&Math.hypot(...observer.map((value,axis)=>value-sight.point[axis]))>=2?sight.point:null;
    },
    directive(mob,query,elapsed,observer){
      const [x,y,z]=mob.position,[ox,,oz]=mob.origin;
      const bearing=Math.sin(elapsed*.8)*Math.PI;
      const away=Math.hypot(x-ox,z-oz),startled=profile===springhare&&observer&&
        Math.hypot(x-observer[0],y-observer[1],z-observer[2])<2.4&&away<1.65;
      const dx=away>2.2?ox-x:startled?x-observer[0]:Math.sin(bearing);
      const dz=away>2.2?oz-z:startled?z-observer[2]:Math.cos(bearing);
      const length=Math.hypot(dx,dz)||1,heading=[dx/length,dz/length];
      if(profile===springhare){
        const preferred=Math.atan2(heading[0],heading[1]);
        for(const turn of springhareTurns){
          const angle=preferred+turn,direction=[Math.sin(angle),Math.cos(angle)];
          if(!query.grounded([x+direction[0]*.45,y,z+direction[1]*.45],species.body))continue;
          return startled&&mob.grounded?{state:'flee',heading:{direction,pace:1.15,jump:true}}:
            {state:'roam',heading:direction};
        }
        return {state:'forage',heading:[0,0]};
      }
      const ahead=[x+heading[0]*.45,y,z+heading[1]*.45];
      if(!query.grounded(ahead,species.body))return {state:'forage',heading:[0,0]};
      return {state:'roam',heading};
    },
  });
}
