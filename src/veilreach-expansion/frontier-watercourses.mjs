import {BLOCK,worldKey} from '../voxel.mjs';

const flowSteps=Object.freeze({east:Object.freeze([1,0]),west:Object.freeze([-1,0]),
  north:Object.freeze([0,-1]),south:Object.freeze([0,1])});
const course=(id,name,layout,island,flow,minDrop,lateral)=>Object.freeze({id,name,layout,island,flow,minDrop,lateral});

export const frontierWatercourses=Object.freeze([
  course('veilreach:watercourse:cloudwell-rim','Cloudwell Rim Fall','cloudwell-ring','cloudwell-crown','south',6,1),
  course('veilreach:watercourse:breakwater-wash','Breakwater Wash','lattice-sound','lattice-breakwater','east',5,-1),
  course('veilreach:watercourse:outwash-twin-bank','Outwash Twin Bank','cradle-run','cradle-outwash','west',5,1),
  course('veilreach:watercourse:eyewall-drain','Eyewall Drain','storm-outworks','storm-eyewall','north',6,-1)
]);

export function planFrontierSpillway(source,id){
  const row=frontierWatercourses.find(spec=>spec.id===id);
  if(!row||source?.archipelago?.id!==row.layout)return null;
  const island=source.archipelago.islands.find(site=>site.id===row.island);
  if(!island)return null;
  const [sx,sz]=flowSteps[row.flow],across=sx!==0?'z':'x';
  const {x,z,floor,radius,radiusZ}=island;
  let best=null;
  for(let dx=-radius+1;dx<radius;dx++)for(let dz=-radiusZ+1;dz<radiusZ;dz++){
    const along=sx*dx+sz*dz,lateral=across==='x'?dx:dz;
    if(along<4||row.lateral*lateral<4||Math.hypot(dx/radius,dz/radiusZ)>.98)continue;
    const px=x+dx,pz=z+dz;
    let y=floor+34;
    while(y>=floor&&source.get(px,y,pz)===BLOCK.AIR)y--;
    if(y<floor||source.get(px,y-1,pz)===BLOCK.AIR||
       source.get(px,y+2,pz)!==BLOCK.AIR||source.get(px+sx,y+2,pz+sz)!==BLOCK.AIR)continue;
    const drop=[];
    let ty=y+1;
    for(;ty>=y-14&&source.get(px+sx,ty,pz+sz)===BLOCK.AIR;ty--)
      drop.push(Object.freeze([px+sx,ty,pz+sz]));
    if(drop.length<row.minDrop)continue;
    // Prefer a high native bed and a bounded drop with a receiving terrace.
    const catcher=source.get(px+sx,ty,pz+sz)!==BLOCK.AIR;
    const score=3*(y-floor)+drop.length+Number(catcher)*12;
    if(best&&best.score>=score)continue;
    best={score,bed:Object.freeze([px,y,pz]),feed:Object.freeze([px,y+1,pz]),drop:Object.freeze(drop),
      receiver:catcher?Object.freeze([px+sx,ty,pz+sz]):null};
  }
  if(!best)return null;
  const {bed,feed,drop,receiver}=best;
  return Object.freeze({id,flow:row.flow,bed,feed,drop,receiver});
}

export function observeFrontierSpillway(source,world,id,isResident){
  const plan=planFrontierSpillway(source,id);
  if(!plan||typeof isResident!=='function')return null;
  for(const cell of [plan.bed,plan.feed,...plan.drop,...(plan.receiver?[plan.receiver]:[])]){
    if(!isResident(...cell)||source.get(...cell)!==world.get(...cell)||world.edits?.has(worldKey(...cell))||
       world.getPack2State?.(...cell)||world.pack3Runtime?.get?.(cell)||world.manual14Layer?.get?.(cell)||
       world.pack5Layer?.cell?.(cell))return null;
  }
  return Object.freeze({id,revision:source.profile.sourceVersion,feed:plan.feed,fall:plan.drop.length});
}
