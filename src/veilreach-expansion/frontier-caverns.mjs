import {BLOCK,worldKey} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as rock} from '../environment-ground.mjs';
import {runtimeSectionBounds,runtimeSectionForY,UPPER_SECTION_COUNT} from '../world-height.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {openFrontierArchipelago} from './frontier-archipelago.mjs';

const nativeRock=new Set([BLOCK.DEEPSTONE,rock.gneiss,rock.slate,rock.scree]);
const cavern=(id,layout,island,depth,mouths,bounds,piers,discoveryIndex,walk)=>Object.freeze({
  id,layout,island,depth,discoveryIndex,mouths:Object.freeze(mouths.map(Object.freeze)),
  bounds:Object.freeze(bounds.map(Object.freeze)),piers:Object.freeze(piers.map(Object.freeze)),
  walk:Object.freeze(walk.map(Object.freeze))
});

export const frontierCaverns=Object.freeze([
  // The lava-shaped tube now drains into two separate collapse mouths.
  cavern('cloudwell-tube','cloudwell-ring','cloudwell-crown',8,
    [[18,0],[0,17]],[[8,-1,11,10,3],[0,8,9,10,3],[7,1,13,8,4]],[[12,5]],1,
    [[10,0],[10,9],[0,9],[0,18]]),
  // A tapering fault opens in two blind galleries with separate inspection faces.
  cavern('steps-fault','obsidian-steps','steps-first-riser',7,
    [[13,0]],[[4,-1,8,1,3],[4,0,6,7,4],[0,5,10,7,3],[0,4,3,8,3]],[],2,
    [[6,0],[5,0],[5,6],[0,6],[10,6],[5,6],[5,0],[14,0]]),
  // A broad stone pier splits the lower weathering chamber into a circuit.
  cavern('harbors-underquay','twin-harbors','harbors-open-road',8,
    [[16,0]],[[7,-1,9,6,3],[5,5,13,12,4]],[[8,8],[8,9],[9,8],[9,9]],4,
    [[8,0],[8,6],[5,6],[5,12],[13,12],[13,6],[8,6],[8,0],[17,0]])
]);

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
      const dx=alongX?mx-step:offset,dz=alongX?offset:mz-step;
      const support=floor-step;
      if(!open(dx,dz,support,4,step===design.depth))return null;
      rampSupports.set(dx+','+dz,support);
    }
  }
  for(const [left,near,right,far,height] of design.bounds)
    for(let dx=left;dx<=right;dx++)for(let dz=near;dz<=far;dz++){
      if(rampSupports.get(dx+','+dz)>bed||design.piers.some(([px,pz])=>px===dx&&pz===dz))continue;
      if(!open(dx,dz,bed,height,true))return null;
    }

  // Refuse an intersecting cut which would remove a surveyed route's support.
  const at=(dx,dz,support)=>Object.freeze([x+dx,support+1,z+dz]);
  const approaches=design.mouths.map(([mx,mz])=>at(mx+(mx!==0),mz+(mz!==0),floor));
  const slice=design.walk.map(([dx,dz],index)=>at(dx,dz,index===design.walk.length-1?floor:bed));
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

export function openFrontierCavern(seed,natural,id,allowSite){
  const design=definition(id);
  const prior=openFrontierArchipelago(seed,natural,design.layout,allowSite);
  const cavern=planFrontierCavern(prior,id);
  const source=mountArchipelagoCuts(prior,'cavern-'+id,cavern?.cuts??[]);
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
