import {BLOCK,chunkCoord,worldKey} from '../voxel.mjs';
import {UPPER_SECTION_COUNT,runtimeSectionBounds,runtimeSectionForY} from '../world-height.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {observeGleamstepLens,planGleamstepLens} from './gleamstep-lens.mjs';
import {planNeedlewatchRelay} from './needlewatch-relay.mjs';
import {planNeedlewalkVault} from './needlewalk-vault.mjs';

const relayGenerator='mythwrought-upper-veilreach-frontier-needlewatch-relay-v1';
const relayVersion='celestial-frontier-needlewatch-relay-v1';
const lensGenerator='mythwrought-upper-veilreach-frontier-gleamstep-lens-v1';
const lensVersion='celestial-frontier-gleamstep-lens-v1';
const vaultGenerator='mythwrought-upper-veilreach-frontier-needlewalk-survey-vault-v1';
export const NEEDLEWALK_VAULT_SOURCE_VERSION='celestial-frontier-needlewalk-survey-vault-v1';

function openFrontierOverlay(terrain,generator,sourceVersion,changes,features){
  const cells=new Map(),touched=new Map(),carved=new Map(),masks=new Map();
  for(const [x,y,z,id] of changes){
    const key=worldKey(x,y,z);
    if(cells.has(key))return null;
    cells.set(key,id);
    const chunk=chunkCoord(x)+','+chunkCoord(z);
    const bit=1<<(runtimeSectionForY(y)-1);
    touched.set(chunk,(touched.get(chunk)??0)|bit);
    if(id===BLOCK.AIR)carved.set(chunk,(carved.get(chunk)??0)|bit);
  }
  const get=(x,y,z)=>cells.get(worldKey(x,y,z))??terrain.get(x,y,z);
  function sectionMask(cx,cz,cachedOnly=false){
    const key=cx+','+cz;
    if(masks.has(key))return masks.get(key);
    const original=terrain.sectionMask(cx,cz,cachedOnly);
    if(original===undefined)return undefined;
    const removed=carved.get(key)??0;
    let mask=(original|(touched.get(key)??0))&~removed;
    if(!removed)return mask;
    if(cachedOnly)return undefined;
    for(let section=1;section<=UPPER_SECTION_COUNT;section++){
      const bit=1<<(section-1);
      if(!(removed&bit))continue;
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
  const source=registry.open({kind:'mythwrought-upper-source-profile',version:1,generator,sourceVersion,seed:terrain.profile.seed});
  const supportedCells=carved.size?(x,y,z)=>terrain.supportedCells(x,y,z).filter(cell=>get(...cell)!==BLOCK.AIR):
    terrain.supportedCells;
  return Object.freeze({...source,gate:terrain.gate,ravine:terrain.ravine,needlewalk:terrain.needlewalk,
    ...features,supportedCells,sectionMask});
}

export function openNeedlewatchRelaySource(terrain){
  const plan=planNeedlewatchRelay(terrain);
  if(!plan||plan.cells.some(([x,y,z])=>terrain.get(x,y,z)!==BLOCK.AIR))return null;
  const [x,y,z]=plan.sightingLine;
  const support=plan.cells.find(([px,py,pz])=>px===x&&py===y-1&&pz===z)?.[3]??terrain.get(x,y-1,z);
  const wall=plan.cells.find(([px,py,pz])=>px===x&&py===y&&pz===z-1)?.[3];
  if(support===BLOCK.AIR||!wall)return null;
  const relay=Object.freeze({...plan,support,wall});
  return openFrontierOverlay(terrain,relayGenerator,relayVersion,plan.cells,{relay});
}

export function openMountedGleamstepLensSource(terrain){
  const lens=planGleamstepLens(terrain);
  return lens?openFrontierOverlay(terrain,lensGenerator,lensVersion,lens.cells.map(cell=>[...cell,BLOCK.AIR]),
    {relay:terrain.relay,lens}):null;
}

export function observeMountedGleamstepLens(world,player,isResident){
  const base=world.base??world,lens=base.celestialFrontierLens;
  return lens?observeGleamstepLens({lens,get:(...cell)=>base.naturalAndLandmarkBlock(...cell)},world,player,isResident):null;
}

export function openMountedNeedlewalkVaultSource(terrain,{preserveTerrain=false}={}){
  const plan=planNeedlewalkVault(terrain);
  if(!plan)return null;
  const sealed=new Set(plan.hiddenPanel.map(cell=>worldKey(...cell)));
  if(plan.hiddenPanel.some(cell=>terrain.get(...cell)===BLOCK.AIR))return null;
  const {x,z,floor}=terrain.needlewalk,feet=floor-4;
  const landmark=Object.freeze({id:'needlewalk-survey-vault',point:Object.freeze([x,feet,z+7]),roof:feet+4});
  let doorOpen=false;
  const vault=Object.freeze({...plan,landmark,
    protectsCell:cell=>Boolean(cell&&sealed.has(worldKey(...cell))),
    projectOpenDoor(){
      if(doorOpen)return [];
      doorOpen=true;
      return plan.hiddenPanel;
    },
  });
  const excavation=plan.air.filter(cell=>!vault.protectsCell(cell)).map(cell=>[...cell,BLOCK.AIR]);
  const source=openFrontierOverlay(terrain,vaultGenerator,NEEDLEWALK_VAULT_SOURCE_VERSION,excavation,
    {relay:terrain.relay,vault});
  if(!source)return null;
  return Object.freeze({...(preserveTerrain?terrain:{}),...source,
    get:(x,y,z)=>doorOpen&&sealed.has(worldKey(x,y,z))?BLOCK.AIR:source.get(x,y,z),
    revision:()=>doorOpen?2:1,
  });
}

export function observeNeedlewatchRelay(world,player,isResident){
  const base=world.base??world,relay=base.celestialFrontierNeedlewatchRelay;
  if(!relay||!player.onGround)return null;
  const [x,y,z]=relay.sightingLine;
  if(Math.floor(player.x)!==x||Math.floor(player.z)!==z||Math.abs(player.feet-y)>.025)return null;
  for(const [cell,native] of [[[x,y-1,z],relay.support],[[x,y,z-1],relay.wall],
    [[x,y,z],BLOCK.AIR],[[x,y+1,z],BLOCK.AIR]]){
    const key=worldKey(...cell);
    if(!isResident(...cell)||base.naturalAndLandmarkBlock(...cell)!==native||world.get(...cell)!==native||
      world.edits?.has(key)||world.pack2Cells?.has(key)||world.pack3Runtime?.get?.(cell)||
      world.manual14Layer?.get?.(cell)||world.pack5Layer?.cell?.(cell))return null;
  }
  return {id:'needlewatch-relay',point:relay.sightingLine};
}
