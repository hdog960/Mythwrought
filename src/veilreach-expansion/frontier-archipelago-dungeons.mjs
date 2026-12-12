import {BLOCK,worldKey} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as rock} from '../environment-ground.mjs';
import {trapCatalog} from '../forgotten-depths/traps.mjs';
import {mountArchipelagoCuts} from './frontier-caverns.mjs';
import {openFrontierArchipelago} from './frontier-archipelago.mjs';
import {supplementalArchipelagoDungeons} from './frontier-extra-dungeons.mjs';
import {lateArchipelagoDungeons} from './frontier-late-dungeons.mjs';

const stone=new Set([BLOCK.DEEPSTONE,rock.gneiss,rock.slate,rock.scree]);
const room=(id,role,x,z,halfX=2,halfZ=2,height=3,level=0)=>Object.freeze({id,role,x,z,halfX,halfZ,height,level});
function dungeon(slug,layout,island,mouth,depth,rooms,edges,secretRoute,kind,target,solution,relic,clue,extraSecretRoutes=[]){
  return Object.freeze({
    id:'veilreach:'+slug,layout,island,mouth,depth,rooms:Object.freeze(rooms),
    edges:Object.freeze(edges.map(Object.freeze)),
    secretRoutes:Object.freeze([secretRoute,...extraSecretRoutes].map(Object.freeze)),
    kind,target:Object.freeze(target),solution:Object.freeze(solution),
    reward:'veilreach:artifact:'+relic,clue
  });
}

export const archipelagoDungeons=Object.freeze([
  dungeon('cloudwell-sounding-vault','cloudwell-ring','cloudwell-crown',23,8,[
    room('rim-entry','entrance',15,0,2,2,4),
    room('return-bench','gallery',6,0,2,3),
    room('rib-workshop','workshop',6,8,2,2,4),
    room('resonance-table','puzzle',-3,8,3,3,4),
    room('echo-lane','trap',-3,0,3,3,4),
    room('fifth-sounding','secret',-12,0,2,2,3)
  ],[[0,1],[1,2],[2,3],[3,4],[4,1,'loop'],[4,5,'hidden']],[1,4],
  'rune-sequence',[2,0,3,1],[2,0,3,1],'cloudwell-resonator',
  'Follow the rib marks in the order ridge, lower rim, basin, sheltered mouth.'),
  dungeon('lantern-basin-archive','lantern-confluence','lantern-basin',21,9,[
    room('archive-entry','entrance',12,0,2,2,4),
    room('lamp-tally','puzzle',5,0,3,3,4),
    room('stock-ledger','gallery',-3,0,2,2,4),
    room('silt-lock','trap',-3,9,3,3,4),
    room('keeper-bench','sanctuary',-11,0,2,3),
    room('second-ledger-niche','secret',-11,-8,2,2,4)
  ],[[0,1],[1,2],[2,3],[2,4],[4,5,'hidden']],[1,2,4],
  'paired-switches',[1,0,1,0],[0,1],'lantern-basin-keeper-seal',
  'Keep a lit mark on the opposing storage doors. Adjacent lamps share a lever.'),
  dungeon('cradle-refuge','cradle-run','cradle-outwash',19,7,[
    room('outwash-entry','entrance',12,0,2,2,3),
    room('outwash-bridge','trap',4,0,3,3,4),
    room('refuge-bench','sanctuary',4,-8,2,3,3),
    room('runnel-register','puzzle',4,8,3,3,4),
    room('safe-line-storage','workshop',-4,8,2,3,4),
    room('spare-rung-cell','secret',-4,0,2,2,3)
  ],[[0,1],[1,2],[1,3],[3,4],[4,5,'hidden']],[1,3,4],
  'dial-alignment',[3,1,0,2],[0,0,0,1,3,3],'cradle-runnel-plummet',
  'The chalk marks keep the high end at three, the inlet at one, the quiet sill at zero, and the outlet at two.'),
  dungeon('keel-ballast-vault','keel-channel','keel-sheltered-stern',20,8,[
    room('ballast-entry','entrance',12,0,2,2,4),
    room('shipping-table','gallery',12,-8,2,2,3),
    room('trim-turn','junction',4,-8,2,2,4),
    room('ballast-passage','trap',4,0,3,3,4),
    room('balance-room','puzzle',-4,0,3,3,4),
    room('sunken-measure','secret',-4,8,2,3,4)
  ],[[0,1],[1,2],[2,3],[3,0,'loop'],[3,4],[4,5,'hidden']],[3,4],
  'weighted-pedestals',[1,3,0,2],[],'keel-ballast-measure',
  'Set weights on the two long-axis seals. The crosswise marks indicate empty pans.'),
  ...supplementalArchipelagoDungeons(dungeon,room),
  ...lateArchipelagoDungeons(dungeon,room)
]);

function definition(id){
  const spec=archipelagoDungeons.find(item=>item.id===id);
  if(!spec)throw Error('Unknown Frontier dungeon');
  return spec;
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

export function openArchipelagoDungeon(seed,natural,id,allowSite){
  const spec=definition(id);
  const prior=openFrontierArchipelago(seed,natural,spec.layout,allowSite);
  const dungeon=planArchipelagoDungeon(prior,id);
  const edition='dungeon-'+id.slice('veilreach:'.length);
  const source=mountArchipelagoCuts(prior,edition,dungeon?.cuts??[]);
  return Object.freeze({...source,dungeon});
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
