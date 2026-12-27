import {BLOCK} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as rock} from '../environment-ground.mjs';

function ecosystem(slug,name,reliefs,exposure,rootMaterials,treeBand){
  return Object.freeze({
    id:'veilreach:ecosystem:'+slug,name,exposure,
    reliefs:Object.freeze(reliefs),rootMaterials:Object.freeze(rootMaterials),treeBand:Object.freeze(treeBand)
  });
}

export const frontierEcosystems=Object.freeze([
  ecosystem('cloudveil-meadows','Cloudveil Meadows',['meadow','long-shelf'],'open',
    [BLOCK.GRASS,rock.scree],[.34,.77]),
  ecosystem('skyroot-highlands','Skyroot Highlands',['twin-ridge','braided-ridge'],'ridge',
    [rock.scree],[.36,.76]),
  ecosystem('stormshard-peaks','Stormshard Peaks',['cliff','bastion'],'windward',
    [rock.scree],[.47,.82]),
  ecosystem('sunspire-savannah','Sunspire Savannah',['scree-fan'],'sunward',
    [rock.scree],[.42,.77]),
  ecosystem('moonmist-forests','Moonmist Forests',['hook'],'lee',
    [rock.scree],[.35,.79]),
  ecosystem('crystalwind-gardens','Crystalwind Gardens',['pinnacle','cloven-spire'],'ridge',
    [rock.scree],[.40,.73]),
  ecosystem('emberdrift-wastes','Emberdrift Wastes',['talus-ramp'],'sunward',
    [rock.scree],[.46,.76]),
  ecosystem('frostcrown-isles','Frostcrown Isles',['stair'],'windward',
    [rock.scree],[.42,.79]),
  ecosystem('hollowstone-expanse','Hollowstone Expanse',['slot-canyon','vaulted-rib'],'lee',
    [rock.scree],[.38,.76]),
  ecosystem('ancient-crownlands','Ancient Crownlands',['split-plateau'],'open',
    [rock.scree],[.39,.80]),
  ecosystem('verdant-cascades','Verdant Cascades',['overhang'],'lee',
    [rock.scree],[.36,.73]),
  ecosystem('astral-bloom-sanctuaries','Astral Bloom Sanctuaries',['caldera','karst-bowl'],'basin',
    [rock.scree],[.34,.78])
]);

const byRelief=new Map(frontierEcosystems.flatMap(profile=>profile.reliefs.map(relief=>[relief,profile])));

export const archipelagoEcosystemFor=island=>byRelief.get(island.relief)??null;
export const archipelagoSiteDistance=(island,x,z)=>Math.hypot((x-island.x)/island.radius,(z-island.z)/island.radiusZ);

export function readArchipelagoEcosystem(source,x,feet,z){
  if(![x,feet,z].every(Number.isSafeInteger))return null;
  const island=source.archipelago?.islands.find(site=>archipelagoSiteDistance(site,x,z)<=1);
  if(!island||feet<island.floor+1||feet>island.floor+35)return null;
  const profile=archipelagoEcosystemFor(island);
  if(!profile?.rootMaterials.includes(source.get(x,feet-1,z))||
     source.get(x,feet,z)!==BLOCK.AIR||source.get(x,feet+1,z)!==BLOCK.AIR)return null;
  return profile;
}
