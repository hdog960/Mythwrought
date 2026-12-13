import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {mountClosedV41Entrance} from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import {traverseRetainedDescent} from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import {FourRegionWorld,fourRegionProfile} from '../../src/manual-biomes/profile-world.mjs';
import {createM7MobCollisionReader} from '../../src/mobs/ecosystem-world-geometry.mjs';
import {createWorldQuery} from '../../src/mobs/world-query.mjs';
import {Pack2LiveWorld} from '../../src/pack2-world.mjs';
import {stepPlayer} from '../../src/physics.mjs';
import {runtimeSectionForY as sectionAt} from '../../src/world-height.mjs';
import {collides} from '../../src/voxel.mjs';

const [output,fixture,observed]=process.argv.slice(2);
const plan=JSON.parse(await readFile(fixture,'utf8'));
const evidence=JSON.parse(await readFile(observed,'utf8'));
const {start}=evidence.thirdHatch.originalHollowBeast;
const target=start.actor.position.map((value,axis)=>axis===1?value+start.actor.height*.58:value);
const {seed,generator,dungeon}=plan;
const live=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
const terrain=JSON.stringify(live.save()),pack2=JSON.stringify(live.pack2Snapshot());
const world=mountClosedV41Entrance(live,{getItem:()=>null,setItem:()=>{throw Error('Native geometry scope is read only');}});
assert.deepEqual(world.forgottenDepthsSource,dungeon);
const {roomAt,projectOpenDoors}=world.forgottenDepthsLayout;
projectOpenDoors([plan.key.gateId,plan.secondHatch.key.gateId]);
const query=createWorldQuery(createM7MobCollisionReader(world),{resident:()=>true,sectionAt});
const passage=plan.thirdHatch.course.find(({edge})=>edge==='e75');
const center=(p)=>[p[0]+.5,p[1],p[2]+.5];
const placement=([x,feet,z])=>({x,feet,z});
const source=passage.route.find(([x])=>x===875);
const other=room=>room!==null&&room!==undefined&&room.id!=='r2.6';
const usable=p=>!other(roomAt({...placement(center(p)),onGround:true}))&&
  !collides(world,...center(p))&&collides(world,p[0]+.5,p[1]-.002,p[2]+.5);
const line=p=>{
  const eye=center(p);eye[1]+=1.55;
  return {range:Math.hypot(...eye.map((value,index)=>value-target[index])),visible:query.lineOfSight(eye,target)};
};
const queue=[{p:source,route:[source]}],visited=new Set([source.join(',')]);
let qualified;
for(const {p,route} of queue){
  const witness=line(p);
  if(witness.range<2.10&&witness.visible){
    const native=route.map(placement);
    const forward=traverseRetainedDescent(world,native,{collides,stepPlayer});
    const back=traverseRetainedDescent(world,native.toReversed(),{collides,stepPlayer});
    if(forward.ok&&back.ok){qualified={route,forward,back,witness};break;}
  }
  for(const [dx,dz] of [[0,-1],[-1,0],[1,0],[0,1]]){
    const p1=[p[0]+dx,p[1],p[2]+dz],key=p1.join(',');
    if(visited.has(key)||!usable(p1)||Math.hypot(p1[0]-source[0],p1[2]-source[2])>8)continue;
    visited.add(key);
    queue.push({p:p1,route:[...route,p1]});
  }
}
projectOpenDoors([]);
assert.equal(JSON.stringify(live.save()),terrain);
assert.equal(JSON.stringify(live.pack2Snapshot()),pack2);
const report={scope:'Exact original e75 room geometry and actual prior installed actor target with projected original first two hatches',seed,generator,source,priorObservedActor:start.actor.position,target,visited:visited.size,qualified:qualified??null,terrainExact:true};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));
