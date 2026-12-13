import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { compileLiveDungeonEncounters } from '../../src/forgotten-depths/encounters.mjs';
import { verifyDungeonCourse } from './dungeon-course.mjs';
import { collides } from '../../src/voxel.mjs';

const [input,output]=process.argv.slice(2);
const fixture=JSON.parse(await readFile(input,'utf8'));
const {seed,generator,dungeon,thirdHatch}=fixture;
const live=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
const untouched=[JSON.stringify(live.save()),JSON.stringify(live.pack2Snapshot())];
const world=mountClosedV41Entrance(live,{getItem:()=>null,setItem(){throw new Error('Read-only original ground');}});
assert.deepEqual(world.forgottenDepthsSource,dungeon);
const {geometry,roomAt,routeAt,projectOpenDoors}=world.forgottenDepthsLayout;
projectOpenDoors(thirdHatch.key.prior);
const encounters=compileLiveDungeonEncounters(world.forgottenDepthsLayout).rows.filter(row=>!row.deceptionId);
const thirdRoom=geometry.rooms.find(room=>room.id==='r2.6');
const plane=thirdRoom.y+1;
const posed=([x,feet,z])=>({x:x+.5,feet,z:z+.5,onGround:true});
const inside=(bounds,[x,,z])=>x>=bounds.x0&&x<=bounds.x1&&z>=bounds.z0&&z<=bounds.z1;
const supports=([x,y,z])=>!collides(world,x+.5,y,z+.5)&&collides(world,x+.5,y-.002,z+.5);
const key=point=>point.join(',');
const roomSockets=room=>encounters.filter(row=>row.roomId===room).flatMap(row=>
  row.members.flatMap(member=>member.sockets.map(socket=>({species:member.speciesId,center:socket.center}))));
const sockets=roomSockets(thirdRoom.id);
assert.equal(new Set(sockets.map(socket=>socket.species)).size,3);
const range=([x,,z])=>Math.min(...sockets.map(({center})=>Math.hypot(x+.5-center[0],z+.5-center[2])));
const anchors=[];
for(let x=thirdRoom.inner.x0+1;x<thirdRoom.inner.x1;x++) {
  for(let z=thirdRoom.inner.z0+1;z<thirdRoom.inner.z1;z++) {
    const point=[x,plane,z];
    if(supports(point)&&roomAt(posed(point))?.id===thirdRoom.id)anchors.push({point,range:range(point)});
  }
}
const preferred=anchors.toSorted((left,right)=>right.range-left.range).slice(0,18);
function safest(from,to,id,start,end){
  const corridor=geometry.corridors.find(row=>row.id===id);
  const rooms=[from,to].map(room=>geometry.rooms.find(row=>row.id===room));
  const boxes=[...rooms.map(room=>room.inner),corridor.inner];
  const queue=[{point:start,prior:null,cost:0}],best=new Map([[key(start),0]]);
  while(queue.length){
    queue.sort((a,b)=>b.cost-a.cost);
    const row=queue.pop(),[x,y,z]=row.point;
    if(best.get(key(row.point))!==row.cost)continue;
    if(key(row.point)===key(end)){
      const result=[];
      for(let node=row;node;node=node.prior)result.push(node.point);
      return result.reverse();
    }
    for(const [dx,dz] of [[0,1],[-1,0],[1,0],[0,-1]]){
      const point=[x+dx,y,z+dz];
      if(!boxes.some(box=>inside(box,point))||!supports(point))continue;
      const clearance=roomAt(posed(point))?.id===thirdRoom.id?range(point):10;
      const cost=row.cost+1+Math.max(0,5-clearance);
      const waypoint=key(point);
      if((best.get(waypoint)??Infinity)<=cost)continue;
      best.set(waypoint,cost);
      queue.push({point,prior:row,cost});
    }
  }
  return null;
}
const plans=[];
for(const anchor of preferred){
  const amended=[];
  for(const original of thirdHatch.course){
    if(![original.from,original.to].includes(thirdRoom.id)){amended.push(original);continue;}
    const start=original.from===thirdRoom.id?anchor.point:original.route[0];
    const end=original.to===thirdRoom.id?anchor.point:original.route.at(-1);
    const route=safest(original.from,original.to,original.edge,start,end);
    if(!route||!route.some(point=>routeAt(posed(point),original.from)?.id===original.edge))break;
    amended.push({...original,...verifyDungeonCourse(world,route)});
  }
  if(amended.length!==thirdHatch.course.length)continue;
  const routeCells=amended.flatMap(row=>row.route.filter(point=>roomAt(posed(point))?.id===thirdRoom.id));
  const shortest=Math.min(...routeCells.map(range));
  const danger=routeCells.reduce((sum,point)=>sum+Math.max(0,5-range(point)),0);
  plans.push({anchor,course:amended,total:amended.reduce((sum,row)=>sum+row.route.length,0),shortest,danger});
}
projectOpenDoors([]);
assert.deepEqual([JSON.stringify(live.save()),JSON.stringify(live.pack2Snapshot())],untouched);
const found=plans.toSorted((a,b)=>a.danger-b.danger||a.total-b.total)[0];
assert.ok(found,'No scoped original grounded flank');
const report={seed,generator,dungeon,scope:'Original e75, e65 and e61 approaches with grounded supported detours around the original r2.6 encounter sockets',sockets,
  testedAnchors:preferred.length,connected:plans.length,found,terrainAndPack2Exact:true};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({seed,anchor:found.anchor,total:found.total,shortest:found.shortest,danger:found.danger,
  steps:found.course.map(row=>[row.edge,row.route.length,row.forward.ok,row.reverse.ok])}));
