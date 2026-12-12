import {worldKey} from '../voxel.mjs';
import {planArchipelagoFlora} from './frontier-archipelago-flora.mjs';
import {openArchipelagoForest} from './frontier-archipelago-trees.mjs';
import {archipelagoWildlife,findArchipelagoWildlifeSite} from './frontier-archipelago-wildlife.mjs';
import {archipelagoEcosystemFor,archipelagoSiteDistance,frontierEcosystems} from './frontier-ecosystems.mjs';
import {planArchipelagoGroundcover} from './frontier-groundcover.mjs';

const inhabitants=new Map(frontierEcosystems.map(profile=>[
  profile.id,Object.freeze(archipelagoWildlife.filter(row=>row.ecosystem===profile.id))
]));
const within=(site,point)=>archipelagoSiteDistance(site,point[0],point[2])<=1;

export function openFrontierHabitat(seed,natural,id,allowSite){
  const source=openArchipelagoForest(seed,natural,id,allowSite);
  const flora=planArchipelagoFlora(source),groundcover=planArchipelagoGroundcover(source,flora);
  const habitat=[];
  for(const island of source.archipelago?.islands??[]){
    const profile=archipelagoEcosystemFor(island);
    if(!profile)continue;
    habitat.push(Object.freeze({
      island,profile,wildlife:inhabitants.get(profile.id),
      trees:Object.freeze(source.archipelagoTrees.filter(tree=>within(island,tree.root))),
      flora:Object.freeze(flora.filter(patch=>within(island,patch.cell))),
      groundcover:Object.freeze(groundcover.filter(patch=>within(island,patch.cell)))
    }));
  }
  return Object.freeze({...source,habitat:Object.freeze(habitat)});
}

export function findFrontierHabitatPerch(source,islandId,speciesId,query,dayPhase,isOriginalSupport){
  const row=source.habitat?.find(habitat=>habitat.island.id===islandId);
  if(!row?.wildlife.some(animal=>animal.species.id===speciesId)||typeof isOriginalSupport!=='function')return null;
  const reserved=new Set([...row.flora,...row.groundcover].map(patch=>worldKey(...patch.cell)));
  const local={...source,archipelago:{...source.archipelago,islands:[row.island]}};
  const support=(x,y,z)=>!reserved.has(worldKey(x,y+1,z))&&isOriginalSupport(x,y,z)===true;
  return findArchipelagoWildlifeSite(local,speciesId,query,dayPhase,support);
}
