import {pack2BodyIntersects} from '../../src/pack2-integration.mjs';
import {BODY_HEIGHT,BODY_RADIUS} from '../../src/voxel.mjs';

const key=p=>p.join(','),cell=p=>p.map(Math.floor);
const turnNames=['north','east','south','west'];
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const handMargin=.034;

/** Fit exact saved double-height timber leaves, never simulate an open state.
 * Lead-in/leaf/exit stay in their authored cells. The game still owns
 * surrounding collision, grounded movement and the actual hinge controls. */
export function fitPinnedOpenLeafCourse(points,doors,pack2Rows){
  if(!Array.isArray(points)||points.length<3||!points.every(finite)||!Array.isArray(doors)||!Array.isArray(pack2Rows))
    return {ok:false,reason:'invalid-course-input'};
  const rows=new Map(pack2Rows.map(row=>[key(row.slice(0,3)),row]));
  const next=points.map(p=>[...p]),tight=new Set(),receipts=[];
  for(const door of doors){
    if(!finite(door?.at)||door.plannedClosure!=='pack2:020')return {ok:false,reason:'wrong-authored-leaf'};
    const indices=points.flatMap((p,i)=>key(cell(p))===key(door.at)?[i]:[]);
    if(!indices.length)continue;
    for(const index of indices){
    const rotation=turnNames.indexOf(door.facing);
    const upper=[door.at[0],door.at[1]+1,door.at[2]];
    const halves=[door.at,upper].map(p=>rows.get(key(p)));
    if(rotation<0||halves.some(row=>row?.[3]!==67||row[4]?.id!==67||row[4]?.rotation!==rotation||row[4]?.variant!=='standard'))
      return {ok:false,reason:'actual-leaf-mismatch',at:door.at};
    if(halves.some(row=>row[4].open!==true))return {ok:false,reason:'normal-actuation-required',at:door.at};
    const axis=rotation%2===1?0:2,lateral=axis===0?2:0;
    const range=[index-1,index,index+1],prior=points[index-1],following=points[index+1];
    if(!prior||!following||Math.abs(cell(prior)[axis]-cell(following)[axis])!==2||
       range.some(i=>Math.floor(points[i][lateral])!==door.at[lateral]||tight.has(i)))
      return {ok:false,reason:'unsupported-door-crossing-turn',at:door.at};
    const canCross=(position,lateralMargin=0)=>{
      for(const shift of [-lateralMargin,0,lateralMargin])for(let i=-16;i<=16;i++){
        const p=points[index].slice();
        p[axis]=door.at[axis]+.5+i/16;
        p[lateral]=door.at[lateral]+position+shift;
        if(halves.some(row=>pack2BodyIntersects(67,row[4],row.slice(0,3),{x:p[0],z:p[2],feet:p[1],radius:BODY_RADIUS,height:BODY_HEIGHT})))
          return false;
      }
      return true;
    };
    const offsets=Array.from({length:39},(_,i)=>(i+31)/100)
      .filter(u=>canCross(u,handMargin))
      .sort((a,b)=>Math.abs(a-.5)-Math.abs(b-.5)||a-b);
    if(!offsets.length)return {ok:false,reason:'no-body-wide-open-leaf-lane',at:door.at};
    const picked=offsets[0];
    for(const i of range){next[i][lateral]=door.at[lateral]+picked;tight.add(i);}
    receipts.push({at:door.at,rotation,open:true,stockCenteredClear:canCross(.5),lateralAxis:lateral,lateralOffset:picked});
    }
  }
  return {ok:true,points:next,tight:[...tight],receipts};
}
