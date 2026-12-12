import {BLOCK,chunkCoord,worldKey} from '../voxel.mjs';
import {runtimeSectionForY} from '../world-height.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {planNeedlewatchRelay} from './needlewatch-relay.mjs';

const generator='mythwrought-upper-veilreach-frontier-needlewatch-relay-v1';
const sourceVersion='celestial-frontier-needlewatch-relay-v1';

export function openNeedlewatchRelaySource(terrain){
  const plan=planNeedlewatchRelay(terrain);
  if(!plan)return null;
  const cells=new Map(),touched=new Map();
  for(const [x,y,z,id] of plan.cells){
    const key=worldKey(x,y,z);
    if(cells.has(key)||terrain.get(x,y,z)!==BLOCK.AIR)return null;
    cells.set(key,id);
    const chunk=chunkCoord(x)+','+chunkCoord(z);
    touched.set(chunk,(touched.get(chunk)??0)|1<<(runtimeSectionForY(y)-1));
  }

  const get=(x,y,z)=>cells.get(worldKey(x,y,z))??terrain.get(x,y,z);
  const sectionMask=(cx,cz,cachedOnly=false)=>{
    const inherited=terrain.sectionMask(cx,cz,cachedOnly);
    return inherited===undefined?undefined:inherited|(touched.get(cx+','+cz)??0);
  };
  const [x,y,z]=plan.sightingLine;
  const support=get(x,y-1,z),wall=get(x,y,z-1);
  if(support===BLOCK.AIR||wall===BLOCK.AIR||!cells.has(worldKey(x,y,z-1)))return null;
  const relay=Object.freeze({...plan,support,wall});
  const registry=createUpperNaturalRegistry();
  registry.register(generator,sourceVersion,profile=>({
    ...profile,get,revision:()=>1,
    occupied(key){
      const [cx,cz,section]=key.slice(4).split(',').map(Number);
      return Boolean(sectionMask(cx,cz)&1<<section);
    }
  }));
  const source=registry.open({kind:'mythwrought-upper-source-profile',version:1,generator,sourceVersion,seed:terrain.profile.seed});
  return Object.freeze({...source,gate:terrain.gate,ravine:terrain.ravine,needlewalk:terrain.needlewalk,relay,
    supportedCells:terrain.supportedCells,sectionMask});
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
