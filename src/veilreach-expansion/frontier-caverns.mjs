import {BLOCK,worldKey} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as rock} from '../environment-ground.mjs';
import {runtimeSectionBounds,runtimeSectionForY,UPPER_SECTION_COUNT} from '../world-height.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {openFrontierArchipelago} from './frontier-archipelago.mjs';
import {supplementalFrontierCaverns} from './frontier-extra-caverns.mjs';
import {steppedFrontierCaverns} from './frontier-stepped-caverns.mjs';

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
    [[8,0],[8,6],[5,6],[5,12],[13,12],[13,6],[8,6],[8,0],[17,0]]),
  cavern('lee-root-gallery','windfold-chain','windfold-headland',8,
    [[17,0]],[[1,-1,10,1,3],[0,-8,2,0,3],[-5,-9,2,-6,4],[6,0,8,5,3]],[[7,3]],3,
    [[9,0],[1,0],[1,-7],[-4,-7],[1,-7],[1,0],[9,0],[18,0]]),
  cavern('skyroot-throat','skyroot-fork','skyroot-north-steps',7,
    [[13,0]],[[0,-1,6,1,3],[-1,-6,2,6,3],[-4,-7,3,-5,4],[-4,5,2,7,4]],[[1,3]],3,
    [[6,0],[0,0],[0,-6],[-3,-6],[0,-6],[0,6],[-3,6],[0,6],[0,0],[14,0]]),
  cavern('breakwater-pyrite-niche','lattice-sound','lattice-breakwater',7,
    [[16,0]],[[8,-5,10,1,3],[3,-6,9,-4,3],[3,-9,5,-5,3],[-1,-9,4,-7,4]],[],4,
    [[9,0],[9,-5],[4,-5],[4,-8],[0,-8],[4,-8],[4,-5],[9,-5],[9,0],[17,0]]),
  cavern('outwash-fork','cradle-run','cradle-outwash',8,
    [[17,0]],[[2,-1,9,1,3],[1,-7,3,8,3],[-5,-8,2,-6,4],[-6,6,2,9,4],[-7,-7,-4,7,3]],[[2,4]],6,
    [[9,0],[2,0],[2,-7],[-5,-7],[-5,7],[0,7],[0,6],[0,7],[-5,7],[-5,-7],[2,-7],[2,0],[9,0],[18,0]]),
  cavern('lantern-three-piers','lantern-confluence','lantern-basin',8,
    [[22,0],[0,20]],[[12,-1,14,8,3],[0,5,13,12,4],[-1,10,2,13,3]],[[8,7],[8,8],[5,9],[2,7],[3,7]],3,
    [[14,0],[14,7],[12,7],[12,11],[0,11],[0,21]]),
  cavern('compass-east-cellars','broken-compass','compass-east-wall',7,
    [[15,0]],[[0,-1,8,1,3],[-1,-7,2,6,3],[0,-8,6,-6,4],[-5,5,1,7,4],[-6,-1,-4,6,3]],[[1,-4]],4,
    [[8,0],[0,0],[0,-7],[5,-7],[0,-7],[0,6],[-5,6],[-5,0],[-5,6],[0,6],[0,0],[16,0]]),
  cavern('pilgrim-shade-vent','terrace-pilgrimage','pilgrim-overlook',8,
    [[18,0],[0,18]],[[6,-1,10,1,3],[5,-6,7,8,3],[0,7,7,10,3],[3,-8,9,-5,4],[-1,9,2,11,3]],[[7,-6]],3,
    [[10,0],[6,0],[6,-7],[3,-7],[6,-7],[6,8],[0,8],[0,19]]),
  cavern('four-gates-cloister','four-gates','gates-south-wall',8,
    [[18,0]],[[8,-1,10,3,3],[0,2,10,4,3],[-1,3,1,11,3],[0,10,11,12,4],[10,3,12,11,3]],[],4,
    [[10,0],[10,3],[0,3],[0,11],[11,11],[11,3],[10,3],[10,0],[19,0]]),
  cavern('keel-bowl-tube','keel-channel','keel-sheltered-stern',8,
    [[18,0]],[[3,-1,10,1,3],[2,0,4,9,3],[3,8,12,10,4],[11,5,13,9,3]],[[8,10]],4,
    [[10,0],[3,0],[3,9],[12,9],[12,5],[12,9],[3,9],[3,0],[19,0]]),
  cavern('sundial-morning-cleft','sundial-reach','sundial-morning-wall',9,
    [[19,0]],[[9,-1,11,1,3],[7,-9,11,9,4],[-3,-9,8,-7,3],[-4,7,8,9,3],[-3,-9,0,-5,4],[-4,4,-2,7,3]],[[8,-4],[9,5]],3,
    [[10,0],[10,-8],[-1,-8],[-1,-6],[-1,-8],[10,-8],[10,8],[-3,8],[-3,5],[-3,8],[10,8],[10,0],[20,0]]),
  cavern('lockwater-interchange','lockwater-courts','locks-second-court',8,
    [[17,0],[0,17]],[[3,-1,9,1,3],[2,0,4,10,3],[0,8,9,10,4],[5,3,9,5,3],[8,-1,10,10,3],[-1,8,1,10,3]],[],4,
    [[9,0],[3,0],[3,9],[9,9],[9,4],[9,9],[0,9],[0,18]]),
  cavern('whiteglass-needle','whiteglass-loom','loom-east-eye',7,
    [[13,0]],[[2,-1,6,1,3],[1,0,3,5,3],[-4,4,2,6,4],[-5,0,-3,5,3]],[[1,4]],4,
    [[6,0],[2,0],[2,5],[-4,5],[-4,0],[-4,5],[2,5],[2,0],[14,0]]),
  ...supplementalFrontierCaverns(cavern),
  ...steppedFrontierCaverns(cavern)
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
