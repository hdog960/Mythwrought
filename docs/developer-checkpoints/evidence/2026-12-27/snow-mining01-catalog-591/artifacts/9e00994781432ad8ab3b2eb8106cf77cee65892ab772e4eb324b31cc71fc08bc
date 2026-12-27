import {BLOCK,worldKey} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as rock} from '../environment-ground.mjs';
import {runtimeSectionBounds,runtimeSectionForY,UPPER_SECTION_COUNT} from '../world-height.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {frontierCaverns} from './frontier-cavern-catalog.mjs';
export {frontierCaverns} from './frontier-cavern-catalog.mjs';

const nativeRock=new Set([BLOCK.DEEPSTONE,rock.gneiss,rock.slate,rock.scree]);
function definition(id){
  const row=frontierCaverns.find(cave=>cave.id===id);
  if(!row)throw Error('Unknown Frontier cavern');
  return row;
}

export function planFrontierCavern(source,id){
  const design=definition(id);
  const island=source.archipelago?.id===design.layout&&source.archipelago.islands.find(row=>row.id===design.island);
  if(!island)return null;
  const {x,z,floor}=island,bed=floor-design.depth;
  const cuts=new Map(),rampSupports=new Map();
  function open(dx,dz,support,height,roof){
    const px=x+dx,pz=z+dz;
    if(!nativeRock.has(source.get(px,support,pz))||
       roof&&!nativeRock.has(source.get(px,support+height+1,pz)))return false;
    for(let y=support+1;y<=support+height;y++){
      const material=source.get(px,y,pz);
      if(material===BLOCK.AIR)continue;
      if(!nativeRock.has(material))return false;
      cuts.set(worldKey(px,y,pz),Object.freeze([px,y,pz]));
    }
    return true;
  }
  for(const [mx,mz] of design.mouths){
    const alongX=mx!==0;
    for(let step=0;step<=design.depth;step++)for(let offset=-1;offset<=1;offset++){
      const dx=alongX?mx-Math.sign(mx)*step:offset,dz=alongX?offset:mz-Math.sign(mz)*step;
      const support=floor-step;
      if(!open(dx,dz,support,4,step===design.depth))return null;
      rampSupports.set(dx+','+dz,support);
    }
  }
  for(const [left,near,right,far,height,level=0] of design.bounds)
    for(let dx=left;dx<=right;dx++)for(let dz=near;dz<=far;dz++){
      if(rampSupports.get(dx+','+dz)>bed||design.piers.some(([px,pz])=>px===dx&&pz===dz))continue;
      if(!open(dx,dz,bed+level,height,true))return null;
    }

  // Refuse an intersecting cut which would remove a surveyed route's support.
  const at=(dx,dz,support)=>Object.freeze([x+dx,support+1,z+dz]);
  const approaches=design.mouths.map(([mx,mz])=>at(mx+Math.sign(mx),mz+Math.sign(mz),floor));
  const slice=design.walk.map(([dx,dz,level=0],index)=>at(dx,dz,index===design.walk.length-1?floor:bed+level));
  for(const [px,feet,pz] of [...approaches,...slice])
    if(!nativeRock.has(source.get(px,feet-1,pz))||cuts.has(worldKey(px,feet-1,pz)))return null;
  const point=slice[design.discoveryIndex];
  const [px,feet,pz]=point;
  let roof=feet+2;
  while(roof<=feet+5&&(cuts.has(worldKey(px,roof,pz))||source.get(px,roof,pz)===BLOCK.AIR))roof++;
  if(roof>feet+5||!nativeRock.has(source.get(px,roof,pz)))return null;
  const landmark=Object.freeze({id,point,roof});
  return Object.freeze({id,landmark,approaches:Object.freeze(approaches),walk:Object.freeze(slice),
    cuts:Object.freeze([...cuts.values()])});
}

export function mountFrontierCavern(prior,id){
  const cavern=planFrontierCavern(prior,id);
  if(!cavern)return null;
  const source=mountArchipelagoCuts(prior,'cavern-'+id,cavern.cuts);
  return Object.freeze({...source,cavern});
}

export function mountArchipelagoCuts(prior,edition,cutCells){
  const cuts=new Set(),changed=new Map(),masks=new Map();
  for(const [x,y,z] of cutCells){
    cuts.add(worldKey(x,y,z));
    const chunk=Math.floor(x/16)+','+Math.floor(z/16);
    changed.set(chunk,(changed.get(chunk)??0)|1<<(runtimeSectionForY(y)-1));
  }
  const get=(x,y,z)=>cuts.has(worldKey(x,y,z))?BLOCK.AIR:prior.get(x,y,z);
  function sectionMask(cx,cz,cachedOnly=false){
    const chunk=cx+','+cz,touched=changed.get(chunk);
    if(!touched)return prior.sectionMask(cx,cz,cachedOnly);
    if(masks.has(chunk))return masks.get(chunk);
    if(cachedOnly)return undefined;
    let mask=prior.sectionMask(cx,cz)&~touched;
    for(let section=1;section<=UPPER_SECTION_COUNT;section++){
      const bit=1<<(section-1);
      if(!(touched&bit))continue;
      const {minY,maxY}=runtimeSectionBounds(section);
      scan: for(let z=cz*16;z<cz*16+16;z++)for(let x=cx*16;x<cx*16+16;x++)
        for(let y=minY;y<=maxY;y++)if(get(x,y,z)!==BLOCK.AIR){
          mask|=bit;
          break scan;
        }
    }
    masks.set(chunk,mask);
    return mask;
  }

  const generator='mythwrought-upper-veilreach-frontier-'+edition+'-v1';
  const sourceVersion='celestial-frontier-'+edition+'-v1';
  const registry=createUpperNaturalRegistry();
  registry.register(generator,sourceVersion,profile=>({
    ...profile,get,revision:()=>1,occupied(key){
      const [cx,cz,section]=key.slice(4).split(',').map(Number);
      return Boolean(sectionMask(cx,cz)&1<<section);
    }
  }));
  const source=registry.open({kind:'mythwrought-upper-source-profile',version:1,generator,sourceVersion,seed:prior.profile.seed});
  return Object.freeze({...prior,...source,sectionMask});
}

export function observeFrontierCavern(source,world,player,isResident){
  const landmark=source.cavern?.landmark;
  if(!landmark||!player?.onGround)return null;
  const [x,feet,z]=landmark.point;
  if(Math.floor(player.x)!==x||Math.floor(player.z)!==z||Math.abs(player.feet-feet)>.025)return null;
  for(const y of [feet-1,feet,feet+1,landmark.roof]){
    const point=[x,y,z],key=worldKey(...point),id=source.get(...point);
    if((id===BLOCK.AIR)!==(y===feet||y===feet+1)||
       !isResident(...point)||world.get(...point)!==id||world.edits?.has(key)||
       world.getPack2State?.(...point)||world.pack3Runtime?.get?.(point)||
       world.manual14Layer?.get?.(point)||world.pack5Layer?.cell?.(point))return null;
  }
  return {id:landmark.id,point:[...landmark.point]};
}

export function observeMountedFrontierCavern(world,player,isResident){
  const base=world.base??world,cavern=base.celestialFrontierCavern??base.celestialFrontierNeedlewalkVault;
  return cavern?observeFrontierCavern({cavern,get:(...cell)=>base.naturalAndLandmarkBlock(...cell)},world,player,isResident):null;
}
