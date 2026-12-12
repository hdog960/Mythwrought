import {BLOCK,worldKey} from '../voxel.mjs';
import {UPPER_SECTION_COUNT,runtimeSectionBounds,runtimeSectionForY} from '../world-height.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {disconnectedTreeCells,planFrontierTrees} from './frontier-trees.mjs';
import {planGleamstepLens} from './gleamstep-lens.mjs';
import {planNeedlewatchRelay} from './needlewatch-relay.mjs';
import {planNeedlewalkVault} from './needlewalk-vault.mjs';
import {openSurveyedCelestialFrontierSource} from './surveyed-source.mjs';

export function openNeedlewatchSource(seed,natural,allowSite){
  return openNeedlewatchTerrain(seed,natural,allowSite,'needlewatch-v1');
}

export function openNeedlewatchForestSource(seed,natural,allowSite){
  return openNeedlewatchTerrain(seed,natural,allowSite,'needlewatch-forest-v1');
}

export function openGleamstepLensSource(seed,natural,allowSite){
  return openNeedlewatchTerrain(seed,natural,allowSite,'gleamstep-lens-v1');
}

function openNeedlewatchTerrain(seed,natural,allowSite,identity){
  const plantTrees=identity!=='needlewatch-v1',cutLens=identity==='gleamstep-lens-v1';
  const generator='mythwrought-upper-veilreach-frontier-'+identity;
  const sourceVersion='celestial-frontier-'+identity;
  const terrain=openSurveyedCelestialFrontierSource(seed,natural,allowSite,{needlewalk:true});
  const relay=planNeedlewatchRelay(terrain);
  const vault=planNeedlewalkVault(terrain);
  const hidden=new Set((vault?.hiddenPanel??[]).map(cell=>worldKey(...cell)));
  const cells=new Map(),touched=new Map(),masks=new Map();

  function put(x,y,z,id){
    const cell=worldKey(x,y,z);
    if(cells.has(cell))throw Error('Needlewatch plans overlap');
    cells.set(cell,id);
    const chunk=Math.floor(x/16)+','+Math.floor(z/16);
    const bit=1<<(runtimeSectionForY(y)-1);
    touched.set(chunk,(touched.get(chunk)??0)|bit);
  }
  for(const cell of relay?.cells??[])put(...cell);
  for(const cell of vault?.air??[])if(!hidden.has(worldKey(...cell)))put(...cell,BLOCK.AIR);

  const get=(x,y,z)=>cells.get(worldKey(x,y,z))??terrain.get(x,y,z);
  const lens=cutLens?planGleamstepLens({...terrain,get}):null;
  for(const cell of lens?.cells??[])put(...cell,BLOCK.AIR);
  const trees=plantTrees?planFrontierTrees({...terrain,get}):null;
  const treeCells=new Map();
  for(const tree of trees??[]){
    treeCells.set(worldKey(...tree.root),tree);
    for(const [x,y,z,id] of tree.cells){
      put(x,y,z,id);
      treeCells.set(worldKey(x,y,z),tree);
    }
  }

  function supportedCells(x,y,z){
    const tree=treeCells.get(worldKey(x,y,z));
    const cells=tree?disconnectedTreeCells(tree,x,y,z):terrain.supportedCells(x,y,z);
    return cells.filter(cell=>get(...cell)!==BLOCK.AIR);
  }
  function sectionMask(cx,cz,cachedOnly=false){
    const key=cx+','+cz;
    if(masks.has(key))return masks.get(key);
    const changed=touched.get(key);
    if(changed&&cachedOnly)return undefined;
    const original=terrain.sectionMask(cx,cz,cachedOnly);
    if(!changed)return original;
    let mask=original&~changed;
    for(let section=1;section<=UPPER_SECTION_COUNT;section++){
      const bit=1<<(section-1);
      if(!(changed&bit))continue;
      const {minY,maxY}=runtimeSectionBounds(section);
      scan: for(let z=cz*16;z<cz*16+16;z++)for(let x=cx*16;x<cx*16+16;x++){
        for(let y=minY;y<=maxY;y++)if(get(x,y,z)!==BLOCK.AIR){
          mask|=bit;
          break scan;
        }
      }
    }
    masks.set(key,mask);
    return mask;
  }

  const registry=createUpperNaturalRegistry();
  registry.register(generator,sourceVersion,profile=>({
    ...profile,get,revision:()=>1,
    occupied(key){
      const [cx,cz,section]=key.slice(4).split(',').map(Number);
      return Boolean(sectionMask(cx,cz)&1<<section);
    }
  }));
  const source=registry.open({kind:'mythwrought-upper-source-profile',version:1,generator,sourceVersion,seed});
  return Object.freeze({...source,gate:terrain.gate,ravine:terrain.ravine,needlewalk:terrain.needlewalk,relay,vault,
    ...(trees?{trees}:{}),...(cutLens?{lens}:{}),supportedCells,sectionMask});
}
