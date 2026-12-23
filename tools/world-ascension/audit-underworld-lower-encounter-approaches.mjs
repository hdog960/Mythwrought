import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createForgottenDepthsLiveEncounter} from '../../src/age-of-integration/forgotten-depths-live-encounter.mjs';
import {mountClosedV41Entrance} from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import {compileLiveDungeonEncounters} from '../../src/forgotten-depths/encounters.mjs';
import {traverseRetainedDescent} from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import {FourRegionWorld,fourRegionProfile} from '../../src/manual-biomes/profile-world.mjs';
import {createM7MobCollisionReader} from '../../src/mobs/ecosystem-world-geometry.mjs';
import {createWorldQuery} from '../../src/mobs/world-query.mjs';
import {Pack2LiveWorld} from '../../src/pack2-world.mjs';
import {runtimeSectionForY as sectionAt} from '../../src/world-height.mjs';
import {BODY_RADIUS,collides} from '../../src/voxel.mjs';

const [output,input,mode]=process.argv.slice(2);
assert.ok(output&&input,'Pass a fresh encounter report path and the original course fixture');
assert.ok(mode===undefined||mode==='--upper-course','Choose the default lower course or --upper-course');
const upperCourse=mode==='--upper-course';
const fixture=JSON.parse(await readFile(input,'utf8'));
const {seed,generator,dungeon}=fixture;
const live=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
const terrain=JSON.stringify(live.save()),pack2=JSON.stringify(live.pack2Snapshot());
const world=mountClosedV41Entrance(live,{getItem:()=>null,setItem:()=>{throw Error('Read only');}});
assert.deepEqual(world.forgottenDepthsSource,dungeon);
const {roomAt,projectOpenDoors}=world.forgottenDepthsLayout;
const compiled=compileLiveDungeonEncounters(world.forgottenDepthsLayout);
const inactive=()=>null;
const liveEncounter=createForgottenDepthsLiveEncounter({world,
  owner:{read:inactive,isEncounterTerminal:()=>false},readPlayer:inactive,readSession:inactive,
  resident:()=>true,isCurrent:()=>false});
assert.ok(liveEncounter);
const query=createWorldQuery(createM7MobCollisionReader(world),{resident:()=>true,sectionAt});
const course=upperCourse?[...fixture.prelude,fixture.approach,fixture.stair,...fixture.secondHatch.course]:
  [...fixture.thirdHatch.course,...fixture.remainingHatches[0].course];
const watched=upperCourse?['r0.4','r0.10','r0.12','r1.2']:['r2.6','r2.10','r3.6','r3.5'];
const key=cell=>cell.join(',');
const center=([x,y,z])=>[x+.5,y,z+.5];
const pose=([x,feet,z])=>({x,feet,z});
const roomOf=cell=>roomAt({...pose(center(cell)),onGround:true})?.id;
const sameRoom=(cell,id)=>roomOf(cell)===id;
const distance=(a,b)=>Math.hypot(...a.map((value,axis)=>value-b[axis]));
const supported=point=>!collides(world,...point)&&collides(world,point[0],point[1]-.002,point[2]);
function nativeApproach(room,start,target,actorRadius){
  const visited=new Set([key(start)]),open=[{point:start,route:[start]}];
  for(const {point:[x,y,z],route} of open){
    const eye=[x+.5,y+1.55,z+.5];
    const range=distance(eye,target);
    const sharesBody=Math.abs(eye[0]-target[0])<BODY_RADIUS+actorRadius&&
      Math.abs(eye[2]-target[2])<BODY_RADIUS+actorRadius;
    if(!sharesBody&&range<2.3&&query.lineOfSight(eye,target)){
      const mapped=route.map(pose);
      const forward=traverseRetainedDescent(world,mapped),back=traverseRetainedDescent(world,mapped.toReversed());
      if(forward.ok&&back.ok)return {route,range,forward,back};
    }
    for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]){
      const cell=[x+dx,y,z+dz],id=key(cell);
      if(visited.has(id)||!sameRoom(cell,room)||!supported(center(cell)))continue;
      visited.add(id);
      open.push({point:cell,route:[...route,cell]});
    }
  }
  return null;
}
const rooms=[];
for(const id of watched){
  const floor=Number(id.split('.')[0].slice(1));
  const prior=[fixture.key,fixture.secondHatch.key,fixture.thirdHatch.key].slice(0,floor).map(({gateId})=>gateId);
  projectOpenDoors(prior);
  const approach=[...new Map(course.flatMap(({route})=>route).filter(cell=>sameRoom(cell,id)).map(cell=>[key(cell),cell])).values()];
  assert.ok(approach.length,id);
  const original=compiled.rows.find(row=>row.roomId===id);
  assert.ok(original?.members.length,id);
  const members=original.members.map(member=>{
    const profile=liveEncounter.candidate([dungeon.id,dungeon.graph,member.id].join('/'))?.profile;
    assert.ok(profile,member.id);
    const sockets=member.sockets.map(({center:point})=>{
      const eye=[point[0],point[1]+profile.body.height*.58,point[2]];
      const nearest=approach.toSorted((a,b)=>distance(center(a),point)-distance(center(b),point));
      let approved=null;
      for(const start of nearest.slice(0,4)){
        approved=nativeApproach(id,start,eye,profile.body.radius);
        if(approved)break;
      }
      return {point,approved};
    });
    return {id:member.id,species:member.speciesId,health:profile.combat.health,reach:profile.combat.reach,sockets};
  });
  rooms.push({room:id,prior,members});
}
projectOpenDoors([]);
assert.equal(JSON.stringify(live.save()),terrain);
assert.equal(JSON.stringify(live.pack2Snapshot()),pack2);
const scope='Original authored '+(upperCourse?'upper':'lower')+
  ' encounter sockets and stock supported player approaches under the original gate projection';
const report={scope,seed,generator,dungeon,rooms,terrainAndPack2Exact:true};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(rooms.map(({room,members})=>({room,members:members.map(({id,sockets})=>[id,sockets.map(socket=>socket.approved?.route.length??0)])}))));
