import {BLOCK,worldKey} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as rock} from '../environment-ground.mjs';
import {trapCatalog} from '../forgotten-depths/traps.mjs';
import {mountArchipelagoCuts,observeFrontierCavern} from './frontier-caverns.mjs';

const stone=new Set([BLOCK.DEEPSTONE,rock.gneiss,rock.slate,rock.scree]);
import {archipelagoDungeons} from './frontier-dungeon-catalog.mjs';
export {archipelagoDungeons} from './frontier-dungeon-catalog.mjs';

function definition(id){
  const spec=archipelagoDungeons.find(item=>item.id===id);
  if(!spec)throw Error('Unknown Frontier dungeon');
  return spec;
}

export function observeMountedFrontierDungeon(world,player,isResident){
  const base=world.base??world,plan=base.celestialFrontierDungeon;
  if(!plan)return null;
  const entry=plan.rooms.find(room=>room.id===plan.entrance);
  const landmark={id:plan.id.slice('veilreach:'.length),point:entry.point,roof:entry.point[1]+entry.height};
  return observeFrontierCavern({cavern:{landmark},get:plan.closedCell},world,player,isResident);
}

export function planArchipelagoDungeon(source,id){
  const spec=definition(id);
  const island=source.archipelago?.id===spec.layout&&source.archipelago.islands.find(node=>node.id===spec.island);
  if(!island)return null;
  const {x,z,floor}=island,bed=floor-spec.depth,stairEnd=spec.mouth-spec.depth,cuts=new Map();
  function clear(dx,dz,support,height,roof){
    const px=x+dx,pz=z+dz;
    if(!stone.has(source.get(px,support,pz))||roof&&!stone.has(source.get(px,support+height+1,pz)))return false;
    for(let y=support+1;y<=support+height;y++){
      const block=source.get(px,y,pz);
      if(block===BLOCK.AIR)continue;
      if(!stone.has(block))return false;
      cuts.set(worldKey(px,y,pz),Object.freeze([px,y,pz]));
    }
    return true;
  }
  for(let step=0;step<=spec.depth;step++)
    for(let dz=-1;dz<=1;dz++)
      if(!clear(spec.mouth-step,dz,floor-step,4,step===spec.depth))return null;
  const onMouthRamp=(dx,dz)=>dx>stairEnd&&dx<=spec.mouth&&Math.abs(dz)<=1;
  for(const row of spec.rooms)
    for(let dx=row.x-row.halfX;dx<=row.x+row.halfX;dx++)
      for(let dz=row.z-row.halfZ;dz<=row.z+row.halfZ;dz++){
        if(onMouthRamp(dx,dz))continue;
        if(!clear(dx,dz,bed+row.level,row.height,true))return null;
      }

  const doors=new Map();
  for(const [a,b,kind] of spec.edges){
    const door=[];
    const first=spec.rooms[a],last=spec.rooms[b],isX=first.z===last.z;
    if(!isX&&first.x!==last.x)return null;
    const axis=isX?'x':'z',width=isX?'halfX':'halfZ';
    const lowRoom=first[axis]<last[axis]?first:last,highRoom=lowRoom===first?last:first;
    const low=lowRoom[axis],high=highRoom[axis],midpoint=Math.floor((low+high)/2);
    const start=low+lowRoom[width],end=high-highRoom[width],rise=highRoom.level-lowRoom.level;
    if(rise&&end-start<Math.abs(rise))return null;
    for(let along=low;along<=high;along++)for(let across=-1;across<=1;across++){
      const dx=isX?along:first.x+across,dz=isX?first.z+across:along;
      if(onMouthRamp(dx,dz))continue;
      const grade=rise?Math.round(rise*Math.max(0,Math.min(1,(along-start)/(end-start)))):0;
      const support=bed+lowRoom.level+grade;
      if(!clear(dx,dz,support,3,true))return null;
      if(kind==='hidden'&&along===midpoint)
        for(let y=support+1;y<=support+3;y++){
          const key=worldKey(x+dx,y,z+dz);
          if(!cuts.has(key))return null;
          door.push(cuts.get(key));
        }
    }
    if(kind==='hidden'){
      if(door.length!==9||last.role!=='secret'||doors.has(last.id))return null;
      doors.set(last.id,Object.freeze(door));
    }
  }
  for(const door of doors.values())for(const cell of door)cuts.delete(worldKey(...cell));
  const point=(dx,dz,support=bed)=>Object.freeze([x+dx,support+1,z+dz]);
  const approach=point(spec.mouth+1,0,floor);
  if(!stone.has(source.get(approach[0],floor,approach[2]))||
     source.get(...approach)!==BLOCK.AIR)return null;

  const rooms=Object.freeze(spec.rooms.map(row=>Object.freeze({
    ...row,x:x+row.x,y:bed+row.level,z:z+row.z,point:point(row.x,row.z,bed+row.level),optional:row.role==='secret'
  })));
  const edges=Object.freeze(spec.edges.map(([a,b,kind='passage'],index)=>Object.freeze({
    id:id+':path-'+index,a:rooms[a].id,b:rooms[b].id,kind
  })));
  const read=(x,y,z)=>cuts.has(worldKey(x,y,z))?BLOCK.AIR:source.get(x,y,z);
  const [trap]=trapCatalog({dungeonId:id,rooms},{gates:[],view:()=>({cell:(...cell)=>read(...cell)===BLOCK.AIR?2:1})});
  const workshop=rooms.find(row=>row.role==='puzzle');
  const stations=Object.freeze([[-3,0],[0,-3],[3,0],[0,3]].map(([dx,dz],index)=>Object.freeze({
    id:'station-'+index,cell:Object.freeze([workshop.x+dx,workshop.y+1,workshop.z+dz])
  })));
  const puzzle=Object.freeze({
    id:'puzzle:'+workshop.id,roomId:workshop.id,kind:spec.kind,target:spec.target,stations,clue:spec.clue
  });
  const secrets=rooms.filter(row=>row.role==='secret');
  if(secrets.length!==spec.secretRoutes.length||secrets.some(row=>!doors.has(row.id)))return null;
  const secretRooms=Object.freeze(secrets.map((row,index)=>Object.freeze({
    id:row.id,door:doors.get(row.id),approach:Object.freeze(spec.secretRoutes[index].map(slot=>rooms[slot].id))
  })));
  const primary=secretRooms[0];
  return Object.freeze({
    id,rooms,edges,keys:Object.freeze([]),entrance:rooms[0].id,secret:primary.id,approach,secretRooms,
    secretApproach:primary.approach,door:primary.door,cuts:Object.freeze([...cuts.values()]),trap,puzzle,
    reward:Object.freeze({room:primary.id,item:spec.reward})
  });
}

export function mountArchipelagoDungeon(prior,id){
  const dungeon=planArchipelagoDungeon(prior,id);
  if(!dungeon)return null;
  const edition='dungeon-'+id.slice('veilreach:'.length);
  const closed=mountArchipelagoCuts(prior,edition,dungeon.cuts);
  let active=closed,revision=1;
  const opened=new Set();
  function projectDoors(ids){
    const additional=dungeon.secretRooms.filter(row=>ids.includes(row.id)&&!opened.has(row.id));
    if(!additional.length)return [];
    const released=dungeon.secretRooms.filter(row=>ids.includes(row.id)||opened.has(row.id)).flatMap(row=>row.door);
    active=mountArchipelagoCuts(prior,edition,[...dungeon.cuts,...released]);
    for(const row of additional)opened.add(row.id);
    revision++;
    return additional.flatMap(row=>row.door);
  }
  return Object.freeze({...closed,get:(...cell)=>active.get(...cell),occupied:key=>active.occupied(key),
    sectionMask:(...args)=>active.sectionMask(...args),revision:()=>revision,
    dungeon:Object.freeze({...dungeon,closedCell:closed.get,projectDoors})});
}

export function observeArchipelagoDungeonReward({source,world,player,isResident,verifyPuzzleSettlement}){
  const plan=source.dungeon;
  if(!plan||!player?.onGround)return null;
  const [x,feet,z]=plan.rooms.find(row=>row.id===plan.secret).point;
  if(Math.floor(player.x)!==x||Math.floor(player.z)!==z||Math.abs(player.feet-feet)>.025)return null;
  for(const point of [[x,feet-1,z],[x,feet,z],[x,feet+1,z]])
    if(!isResident(...point)||world.get(...point)!==source.get(...point)||
       world.edits?.has(worldKey(...point))||world.getPack2State?.(...point)||
       world.pack3Runtime?.get?.(point)||world.manual14Layer?.get?.(point)||world.pack5Layer?.cell?.(point))return null;
  if(plan.door.some(point=>!isResident(...point)||world.get(...point)!==BLOCK.AIR)||
     !verifyPuzzleSettlement({dungeon:plan.id,puzzle:plan.puzzle.id,profile:source.profile}))return null;
  return Object.freeze({dungeon:plan.id,room:plan.secret,item:plan.reward.item});
}
