import {BLOCK,worldKey} from '../voxel.mjs';
import {runtimeSectionForY,PHYSICAL_MAX_Y} from '../world-height.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {veilreachSeedRoll} from '../veilreach/generation.mjs';
import {openFrontierArchipelago} from './frontier-archipelago.mjs';
import {archipelagoEcosystemFor,archipelagoSiteDistance,readArchipelagoEcosystem} from './frontier-ecosystems.mjs';
import {buildFrontierTreeCells,disconnectedTreeCells} from './frontier-trees.mjs';

const stem=height=>Array.from({length:height},(_,i)=>[0,i+1,0]);
function species(slug,name,ecosystem,wood,canopy,renewDays){
  return Object.freeze({
    id:'veilreach:tree:'+slug,name,ecosystem:'veilreach:ecosystem:'+ecosystem,renewDays,
    wood:Object.freeze(wood.map(Object.freeze)),canopy:Object.freeze(canopy.map(Object.freeze))
  });
}

export const archipelagoTrees=Object.freeze([
  species('rain-string-willow','Rain-string Willow','cloudveil-meadows',
    [...stem(4),[-1,3,0],[-2,3,0],[-2,3,1],[1,4,0],[2,4,0],[2,4,-1]],
    [[-3,3,-1,-1,4,2],[-3,1,0,-3,2,2],[1,3,-2,3,4,1],[3,1,-2,3,2,0]],3),
  species('step-birch','Step Birch','cloudveil-meadows',
    [...stem(2),[0,2,1],[0,3,1],[0,4,1],[1,4,1],[1,5,1]],
    [[-1,2,0,1,2,2],[-2,3,1,0,3,2],[0,5,0,2,6,2]],3),
  species('hinge-beech','Hinge Beech','skyroot-highlands',
    [...stem(3),[1,3,0],[2,3,0],[2,4,0],[2,5,0],[2,5,1],[2,6,1]],
    [[1,4,-1,3,5,0],[1,6,0,3,7,2],[2,7,-1,2,7,0]],5),
  species('brace-yew','Brace Yew','skyroot-highlands',
    [...stem(4),[0,2,-1],[0,2,-2],[0,3,-2],[1,3,-2],[-1,4,0],[-2,4,0]],
    [[-3,4,-1,-1,5,1],[-1,3,-3,2,4,-2],[-1,5,-1,1,6,1]],5),
  species('stormflag-spruce','Stormflag Spruce','stormshard-peaks',
    [...stem(5),[1,3,0],[1,4,0],[2,4,0],[3,4,0],[1,5,0]],
    [[0,3,-1,2,3,1],[1,4,-2,3,4,2],[0,5,-1,2,6,1],[0,7,0,0,7,0]],4),
  species('basalt-rootwood','Basalt Rootwood','stormshard-peaks',
    [...stem(2),[-1,1,0],[-2,1,0],[0,2,-1],[0,3,-1],[0,3,-2],[0,4,-2]],
    [[-3,1,-1,-1,2,1],[-1,2,-3,1,2,-2],[-1,4,-3,1,5,-1]],6),
  species('silk-parasol','Silk Parasol','sunspire-savannah',
    [...stem(5),[0,5,-1],[0,5,1],[-1,5,0],[1,5,0],[0,6,0]],
    [[-3,6,-1,3,6,1],[-1,6,-3,1,6,3],[-2,6,-2,2,6,2],[0,7,0,0,7,0]],3),
  species('whistling-thorn','Whistling Thorn','sunspire-savannah',
    [...stem(2),[-1,2,0],[-1,3,0],[-1,3,1],[-1,4,1],[1,2,0],[1,2,-1],[1,3,-1]],
    [[-2,3,0,-1,3,2],[-2,4,1,0,5,1],[1,3,-2,2,3,0]],3),
  species('moonmist-spread-ash','Moonmist Spread Ash','moonmist-forests',
    [...stem(3),[-1,3,0],[-2,3,0],[-2,4,0],[-3,4,0],[1,3,0],[2,3,0],[2,4,0],[3,4,0]],
    [[-4,4,-1,-1,5,1],[1,4,-1,4,5,1],[-2,6,0,2,6,0]],5),
  species('dusk-loopwood','Dusk Loopwood','moonmist-forests',
    [...stem(5),[1,2,0],[2,2,0],[2,3,0],[2,4,0],[1,4,0]],
    [[-2,5,-1,0,6,1],[1,5,-1,3,5,1],[2,2,1,3,4,1]],5),
  species('crystal-veil-alder','Crystal Veil Alder','crystalwind-gardens',
    [...stem(5),[0,3,-1],[0,3,-2],[1,4,0],[1,4,1],[1,5,1],[1,6,1]],
    [[-1,3,-3,1,4,-2],[1,4,1,2,4,2],[-1,6,0,2,7,2],[1,8,1,1,8,1]],5),
  species('ember-pod-gum','Ember Pod Gum','emberdrift-wastes',
    [...stem(3),[1,2,0],[2,2,0],[2,3,0],[3,3,0],[-1,3,0],[-1,4,0],[-1,5,0]],
    [[-2,5,-1,0,6,1],[2,3,-1,4,4,1],[3,1,1,3,2,1]],4),
  species('snowline-table-fir','Snowline Table Fir','frostcrown-isles',
    [...stem(7),[1,3,0],[-1,3,0],[0,5,1],[0,5,-1]],
    [[-3,3,-1,3,3,1],[-1,5,-2,1,5,2],[-1,7,-1,1,7,1],[0,8,0,0,8,0]],6),
  species('runnel-silverpear','Runnel Silverpear','frostcrown-isles',
    [...stem(3),[0,2,1],[0,3,1],[1,3,1],[1,4,1],[1,5,1],[0,3,-1],[0,4,-1]],
    [[-1,3,-2,1,4,0],[0,5,0,2,6,2],[1,4,2,1,4,3]],5),
  species('hollowroot','Hollowroot','hollowstone-expanse',
    [...stem(2),[-1,1,0],[-2,1,0],[1,1,0],[2,1,0],[0,2,1],[0,3,1],[0,3,2]],
    [[-3,1,-1,-2,2,0],[2,1,0,3,2,1],[-1,3,1,1,4,3]],5),
  species('pressed-spruce','Pressed Spruce','hollowstone-expanse',
    [...stem(4),[0,3,1],[0,3,2],[0,3,3],[1,4,0],[1,5,0]],
    [[-2,3,1,2,3,4],[-1,4,2,1,4,3],[0,5,-1,2,6,1]],5),
  species('crown-gallery-oak','Crown Gallery Oak','ancient-crownlands',
    [...stem(4),[-1,2,0],[-2,2,0],[-2,3,0],[-2,4,0],[1,2,0],[2,2,0],[2,3,0],[2,4,0]],
    [[-3,4,-2,-1,5,2],[1,4,-2,3,5,2],[-2,6,-1,2,6,1]],7),
  species('driptrail-cypress','Driptrail Cypress','verdant-cascades',
    [...stem(6),[0,5,1],[0,6,1],[0,7,1],[0,8,1]],
    [[-1,3,-1,1,4,0],[-1,5,0,1,7,2],[0,8,0,0,9,2]],5),
  species('seep-willow','Seep Willow','verdant-cascades',
    [...stem(3),[1,3,0],[1,3,1],[2,3,1],[2,3,2],[3,3,2]],
    [[-1,3,-1,1,4,1],[1,3,1,4,4,3],[4,1,2,4,3,3],[3,2,3,4,2,3]],3),
  species('orbit-laurel','Orbit Laurel','astral-bloom-sanctuaries',
    [...stem(4),[-1,4,0],[-1,4,1],[0,4,1],[1,4,1],[1,4,0],[1,4,-1],[0,4,-1]],
    [[-2,4,0,-2,5,2],[-2,5,2,2,5,2],[2,4,-2,2,5,2],[-1,5,-2,2,5,-2]],5),
  species('basin-crown-magnolia','Basin Crown Magnolia','astral-bloom-sanctuaries',
    [...stem(3),[-1,3,0],[-1,4,0],[1,3,0],[1,4,0],[0,3,1],[0,4,1],[0,5,1]],
    [[-2,4,-1,-1,5,1],[1,4,-1,2,5,1],[-1,5,1,1,6,2],[0,7,1,0,7,1]],6)
]);

const speciesByEcosystem=new Map();
for(const spec of archipelagoTrees){
  if(!speciesByEcosystem.has(spec.ecosystem))speciesByEcosystem.set(spec.ecosystem,[]);
  speciesByEcosystem.get(spec.ecosystem).push(spec);
}

export function planArchipelagoTrees(source){
  const result=[],occupied=new Set();
  for(const island of source.archipelago?.islands??[]){
    const profile=archipelagoEcosystemFor(island);
    const species=speciesByEcosystem.get(profile?.id);
    if(!species)continue;
    const [near,far]=profile.treeBand;
    const anchors=[];
    for(let dx=-Math.floor(island.radius*far);dx<=island.radius*far;dx++)
      for(let dz=-Math.floor(island.radiusZ*far);dz<=island.radiusZ*far;dz++){
        // Leave the two traversable island axes clear of roots and overhanging crowns.
        if(Math.min(Math.abs(dx),Math.abs(dz))<5)continue;
        const x=island.x+dx,z=island.z+dz,distance=archipelagoSiteDistance(island,x,z);
        if(distance<near||distance>far)continue;
        anchors.push([x,z,veilreachSeedRoll(source.profile.seed,x,z,771)]);
      }
    anchors.sort((a,b)=>a[2]-b[2]);
    for(const spec of species)
      for(const [x,z] of anchors){
        let y=island.floor+34;
        while(y>=island.floor&&source.get(x,y,z)===BLOCK.AIR)y--;
        if(readArchipelagoEcosystem(source,x,y+1,z)!==profile||
           source.get(x,y-1,z)===BLOCK.AIR)continue;
        const cells=buildFrontierTreeCells(spec,x,y,z);
        if(cells.some(([px,py,pz])=>py>PHYSICAL_MAX_Y||source.get(px,py,pz)!==BLOCK.AIR||
           occupied.has(worldKey(px,py,pz))))continue;
        for(const [px,py,pz] of cells)occupied.add(worldKey(px,py,pz));
        result.push(Object.freeze({id:spec.id,ecosystem:spec.ecosystem,root:Object.freeze([x,y,z]),
          cells:Object.freeze(cells),renewDays:spec.renewDays}));
        break;
      }
  }
  return Object.freeze(result);
}

export function openArchipelagoForest(seed,natural,id,allowSite){
  const prior=openFrontierArchipelago(seed,natural,id,allowSite);
  const forest=planArchipelagoTrees(prior);
  const cells=new Map(),owners=new Map(),touched=new Map();
  for(const tree of forest){
    owners.set(worldKey(...tree.root),tree);
    for(const [x,y,z,block] of tree.cells){
      const key=worldKey(x,y,z),chunk=Math.floor(x/16)+','+Math.floor(z/16);
      cells.set(key,block);
      owners.set(key,tree);
      touched.set(chunk,(touched.get(chunk)??0)|1<<(runtimeSectionForY(y)-1));
    }
  }
  const get=(x,y,z)=>cells.get(worldKey(x,y,z))??prior.get(x,y,z);
  function sectionMask(cx,cz,cachedOnly=false){
    const mask=prior.sectionMask(cx,cz,cachedOnly);
    return mask===undefined?undefined:mask|(touched.get(cx+','+cz)??0);
  }
  function supportedCells(x,y,z){
    const tree=owners.get(worldKey(x,y,z));
    return tree?disconnectedTreeCells(tree,x,y,z):prior.supportedCells(x,y,z);
  }

  const generator='mythwrought-upper-veilreach-frontier-forest-'+id+'-v1';
  const sourceVersion='celestial-frontier-forest-'+id+'-v1';
  const registry=createUpperNaturalRegistry();
  registry.register(generator,sourceVersion,profile=>({
    ...profile,get,revision:()=>1,occupied(key){
      const [cx,cz,section]=key.slice(4).split(',').map(Number);
      return Boolean(sectionMask(cx,cz)&1<<section);
    }
  }));
  const source=registry.open({kind:'mythwrought-upper-source-profile',version:1,generator,sourceVersion,seed});
  return Object.freeze({...prior,...source,trees:Object.freeze([...prior.trees,...forest]),
    archipelagoTrees:forest,sectionMask,supportedCells});
}
