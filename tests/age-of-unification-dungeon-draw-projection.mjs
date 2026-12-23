import {createDungeonDrawProjection} from '../src/forgotten-depths/draw-projection.mjs';
import {FD_SPECIES} from '../src/forgotten-depths/encounters.mjs';
import {FD_BOSSES} from '../src/forgotten-depths/bosses.mjs';
let checks=0;const eq=(a,b)=>{checks++;if(!Object.is(a,b))throw Error(JSON.stringify({check:checks,a,b}));};
const scope={dungeonId:'d',layoutDigest:'layout',profile:'p',sourceVersion:'v1',generation:'g'};
const encounterId='encounter:r',memberId=encounterId+':member:0',id='d/layout/'+memberId;
const bossId='encounter:boss',bossActor='d/layout/'+bossId+':boss';
const encounters={rows:[{id:encounterId,members:[{id:memberId,speciesId:FD_SPECIES[0].id}]}]};
const bossPlan={...scope,id:bossId,actorId:bossActor,type:FD_BOSSES[0]};
const actor={id,encounterId,modelId:FD_SPECIES[0].id,revision:'r1',admitted:true,resident:true,position:[1,-100,2],velocity:[0,0,1],yaw:1,state:'active',visual:'attack'};
const boss={...actor,id:bossActor,encounterId:bossId,modelId:FD_BOSSES[0].id,position:[2,-100,3],visual:'prepare-attack'};
const fresh=()=>({...scope,authorized:true,active:true,revision:'r1',actors:[{...actor},{...boss}]});
let frame=fresh(),rev='r1',reads=0,change=false;
const draw=createDungeonDrawProjection({scope,encounters,bossPlan,readOwnerFrame:()=>frame,readRevision:()=>{reads++;return change&&reads%2===0?'r2':rev;}});
let result=draw();eq(result.length,2);eq(result[0].species.id,FD_SPECIES[0].id);eq(result[1].species.id,FD_BOSSES[0].id);
eq(result[0].id,id);eq(result[1].id,bossActor);eq(result[0].position.join(','),'1,-100,2');eq(result[1].visual,'prepare-attack');eq(result[0].juvenile,false);eq(Object.isFrozen(result),true);
eq(Object.isFrozen(result[0].position),true);eq(result[0].position===frame.actors[0].position,false);
frame=fresh();frame.actors[0].state='downed';eq(draw()[0].state,'downed');
frame=fresh();frame.actors[0].state='dormant';eq(draw().length,1);frame.actors[1].state='removed';eq(draw().length,0);
for(const mutate of [f=>f.authorized=false,f=>f.active=false,f=>f.generation='other',f=>f.dungeonId='other',f=>f.layoutDigest='other',f=>f.profile='other',f=>f.sourceVersion='other',f=>f.revision='r0',f=>f.actors.push({...f.actors[0]}),f=>f.actors[0].admitted=false,f=>f.actors[0].id='unknown',f=>f.actors[0].encounterId=bossId,f=>f.actors[0].modelId=FD_SPECIES[1].id,f=>f.actors[1].modelId=FD_SPECIES[0].id,f=>f.actors[0].revision='r0',f=>f.actors[0].resident=false,f=>f.actors[0].position=[0,257,0],f=>f.actors[0].position=[NaN,0,0],f=>f.actors[0].velocity=[1,Infinity,0],f=>f.actors[0].yaw=NaN,f=>f.actors[0].state='defeated',f=>f.actors[0].visual='unknown',f=>f.actors=Array(33).fill(actor)]){
 frame=fresh();mutate(frame);eq(draw().length,0);
}
frame=fresh();rev='r2';eq(draw().length,0);rev='r1';reads=0;change=true;eq(draw().length,0);change=false;eq(draw().length,2);
for(const bad of [{...bossPlan,actorId:'other'},{...bossPlan,profile:'other'}]){
 let denied=false;try{createDungeonDrawProjection({scope,encounters,bossPlan:bad,readOwnerFrame:()=>frame,readRevision:()=>rev});}catch{denied=true;}eq(denied,true);
}
console.log('Dungeon admitted-actor draw projection assertions:',checks);
