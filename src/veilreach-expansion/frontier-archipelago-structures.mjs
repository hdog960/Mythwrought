import {BLOCK,collides,raycast,worldKey} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as rock} from '../environment-ground.mjs';
import {runtimeSectionForY,PHYSICAL_MAX_Y} from '../world-height.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {archipelagoStructures} from './frontier-structure-catalog.mjs';
export {archipelagoStructures} from './frontier-structure-catalog.mjs';

const bedrock=new Set([BLOCK.GRASS,BLOCK.DEEPSTONE,rock.gneiss,rock.slate,rock.scree]);
const footings=Object.freeze({'#':2,P:3,U:5,'!':1,'1':1,'2':2,'3':3,w:1});
const rise=kind=>kind==='1'||kind==='w'?1:kind==='2'?2:kind==='3'?3:0;
const marker=(kind,x,z)=>kind==='E'?'E':kind==='W'||kind==='w'?'W':x+','+z;


function specFor(id){
  const spec=archipelagoStructures.find(row=>row.id===id);
  if(!spec)throw Error('Unknown Frontier structure');
  return spec;
}

function supportedMasonry(source,cells){
  const supported=[],pending=new Map(cells);
  for(const [key,[x,y,z]] of cells)
    if(bedrock.has(source.get(x,y-1,z))){
      pending.delete(key);
      supported.push([x,y,z]);
    }
  for(const [x,y,z] of supported)
    for(const [dx,dy,dz] of [[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]]){
      const key=worldKey(x+dx,y+dy,z+dz);
      if(pending.has(key)){
        supported.push(pending.get(key));
        pending.delete(key);
      }
    }
  return pending.size===0;
}

function fitStructure(source,spec,worldAt,deck,entryRow){
  const footprint=new Map(),cells=new Map();
  function put(x,y,z,block){
    if(y>PHYSICAL_MAX_Y||source.get(x,y,z)!==BLOCK.AIR)return false;
    cells.set(worldKey(x,y,z),Object.freeze([x,y,z,block]));
    return true;
  }
  let signature=null;
  for(const [dz,row] of spec.rows.entries())for(let dx=0;dx<row.length;dx++){
    const kind=row[dx];
    if(kind===' ')continue;
    const [x,z]=worldAt(dx,dz);
    let footing=deck;
    while(footing>deck-2&&source.get(x,footing,z)===BLOCK.AIR)footing--;
    if(!bedrock.has(source.get(x,footing,z))||!bedrock.has(source.get(x,footing-1,z))||
       source.get(x,deck+1,z)!==BLOCK.AIR||source.get(x,deck+2,z)!==BLOCK.AIR)return null;
    for(let y=footing+1;y<=deck;y++)if(!put(x,y,z,rock.slate))return null;
    for(let y=1;y<=(footings[kind]??0);y++)
      if(!put(x,deck+y,z,y===1?rock.gneiss:rock.slate))return null;
    if(kind==='b'&&!put(x,deck+3,z,rock.gneiss))return null;
    if(!signature&&(kind==='U'||kind==='P')){
      signature=Object.freeze([x,deck+footings[kind],z]);
    }
    footprint.set(marker(kind,dx,dz),Object.freeze([x,deck+1+rise(kind),z]));
  }
  if(!signature||!supportedMasonry(source,cells))return null;
  const [,entryY]=footprint.get('E'),[entryX,entryZ]=worldAt(-1,entryRow);
  const approach=Object.freeze([entryX,entryY,entryZ]);
  if(!bedrock.has(source.get(entryX,entryY-1,entryZ))||
     source.get(entryX,entryY,entryZ)!==BLOCK.AIR||
     source.get(entryX,entryY+1,entryZ)!==BLOCK.AIR)return null;
  const get=(x,y,z)=>cells.get(worldKey(x,y,z))?.[3]??source.get(x,y,z);
  const walk=spec.walk.map(([dx,dz])=>{
    const kind=spec.rows[dz][dx];
    return footprint.get(marker(kind,dx,dz));
  });
  for(const [x,feet,z] of walk)
    if(get(x,feet-1,z)===BLOCK.AIR||get(x,feet,z)!==BLOCK.AIR||get(x,feet+1,z)!==BLOCK.AIR)return null;
  walk.push(approach);
  return Object.freeze({
    id:spec.id,classification:spec.classification,inscription:spec.inscription,
    point:footprint.get('W'),approach,walk:Object.freeze(walk),signature,cells:Object.freeze([...cells.values()])
  });
}

export function planArchipelagoStructure(source,id){
  const spec=specFor(id);
  const site=source.archipelago?.id===spec.layout&&source.archipelago.islands.find(item=>item.id===spec.island);
  if(!site)return null;
  const entryRow=spec.rows.findIndex(row=>row.startsWith('E'));
  for(const offset of [5,4,3,2,1]){
    const worldAt=(dx,dz)=>{
      const along=offset+dx,across=dz-entryRow;
      if(spec.side==='north')return [site.x+across,site.z-along];
      if(spec.side==='south')return [site.x-across,site.z+along];
      if(spec.side==='west')return [site.x-along,site.z-across];
      return [site.x+along,site.z+across];
    };
    const plan=fitStructure(source,spec,worldAt,site.floor,entryRow);
    if(plan)return plan;
  }
  return null;
}

export function mountArchipelagoStructure(prior,id){
  const seed=prior.profile.seed,structure=planArchipelagoStructure(prior,id);
  if(!structure)return null;
  const cells=new Map(),touched=new Map();
  for(const [x,y,z,block] of structure.cells){
    const chunk=Math.floor(x/16)+','+Math.floor(z/16);
    cells.set(worldKey(x,y,z),block);
    touched.set(chunk,(touched.get(chunk)??0)|1<<(runtimeSectionForY(y)-1));
  }
  const get=(x,y,z)=>cells.get(worldKey(x,y,z))??prior.get(x,y,z);
  function sectionMask(cx,cz,cachedOnly=false){
    const mask=prior.sectionMask(cx,cz,cachedOnly);
    return mask===undefined?undefined:mask|(touched.get(cx+','+cz)??0);
  }
  const generator='mythwrought-upper-veilreach-frontier-structure-'+id+'-v1';
  const sourceVersion='celestial-frontier-structure-'+id+'-v1';
  const registry=createUpperNaturalRegistry();
  registry.register(generator,sourceVersion,profile=>({
    ...profile,get,revision:()=>1,occupied(key){
      const [cx,cz,section]=key.slice(4).split(',').map(Number);
      return Boolean(sectionMask(cx,cz)&1<<section);
    }
  }));
  const source=registry.open({kind:'mythwrought-upper-source-profile',version:1,generator,sourceVersion,seed});
  return Object.freeze({...prior,...source,structure,sectionMask});
}

export function observeArchipelagoStructure(source,world,player,isResident){
  const structure=source.structure;
  if(!structure||!player?.onGround)return null;
  const [x,feet,z]=structure.point;
  if(Math.floor(player.x)!==x||Math.floor(player.z)!==z||Math.abs(player.feet-feet)>.025)return null;
  for(const point of [[x,feet-1,z],[x,feet,z],structure.signature]){
    const key=worldKey(...point);
    if(!isResident(...point)||world.get(...point)!==source.get(...point)||world.edits?.has(key)||
       world.getPack2State?.(...point)||world.pack3Runtime?.get?.(point)||
       world.manual14Layer?.get?.(point)||world.pack5Layer?.cell?.(point))return null;
  }
  return {id:structure.id,point:[...structure.point]};
}

export function mountedArchipelagoStructure(world){
  const base=world.base??world,structure=base.celestialFrontierStructure;
  return structure?{structure,get:(...cell)=>base.naturalAndLandmarkBlock(...cell)}:null;
}

export function readMountedArchipelagoInscription(world,player,isResident){
  const source=mountedArchipelagoStructure(world);
  return source&&observeArchipelagoStructure(source,world,player,isResident)?source.structure.inscription:null;
}

// The Cairns inscription uses the original W stance and retained signature.
// A centered look at the signature is occluded by the original lower pillar.
export function observeMountedHalflightBrushFace(world, player, isResident, sight) {
  const source=mountedArchipelagoStructure(world),structure=source?.structure;
  if(structure?.id!=='halflight-cairns'||!sight||
     !observeArchipelagoStructure(source,world,player,isResident))return null;
  const {x,feet,z}=player;
  if(![x,feet,z].every(Number.isFinite)||collides(world,x,feet,z)||!collides(world,x,feet-.025,z))return null;
  const eye=[x,feet+1.55,z];
  if(!Array.isArray(sight.eye)||sight.eye.length!==3||!eye.every((value,axis)=>value===sight.eye[axis]))return null;
  const hit=raycast(world,eye,sight.direction,5);
  if(!hit?.adjacent||!hit.hit.every((value,axis)=>value===structure.signature[axis]))return null;
  const overlay=world.pack5Layer?.raycast?.(eye,sight.direction,5);
  if(overlay&&overlay.distance<=hit.distance)return null;
  return [...hit.adjacent];
}
