import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {VoxelWorld,collides} from '../src/voxel.mjs';
import {stepPlayer} from '../src/physics.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function pitExercise(p,reader,place,stepPlayer,collides){
 const {x,y,z}=p;let frames=0;
 const start=(u,v,feet)=>({x:x+u,z:z+v,feet:y+feet,yaw:0,pitch:0,vX:0,vZ:0,vY:0,onGround:true,coyote:.09,jumpBuffer:0});
 function step(a,axis,sign){stepPlayer(reader,a,{strafe:axis==="x"?sign:0,forward:axis==="z"?sign:0,jump:false},1/60);frames++;check(!collides(reader,a.x,a.feet,a.z),"pit clipping");}
 function walk(a,axis,target,sign,max=300){check(!collides(reader,a.x,a.feet,a.z),"pit start collision");for(let i=0;i<max;i++){step(a,axis,sign);if((a[axis]-target)*sign>=0)return;}throw Error("pit route failed "+JSON.stringify(a));}
 function settle(a,n=80){for(let i=0;i<n;i++)step(a,"x",0);}
 const fall=start(3.5,5.5,4);walk(fall,"x",x+6.1,1);settle(fall);check(Math.abs(fall.feet-(y+1))<.08,"actual pit drop "+fall.feet);
 const recovery=start(4.5,6.5,1);walk(recovery,"z",z+7.45,1);walk(recovery,"x",x+8.45,1);check(Math.abs(recovery.feet-(y+4))<.08,"escape stair");
 for(const a of p.bridge)place(...a,4);
 const bridge=start(1.5,5.5,2);walk(bridge,"x",x+8.45,1);check(Math.abs(bridge.feet-(y+4))<.08,"bridge ascent and crossing");
 const back=start(8.5,5.5,4);walk(back,"x",x+1.7,-1);settle(back,60);check(back.x>=x+1&&back.x<x+2&&Math.abs(back.feet-(y+2))<.08,"settled bridge return "+JSON.stringify(back));
 for(const a of p.bridge)place(...a,0);
 const reopened=start(3.5,5.5,4);walk(reopened,"x",x+6.1,1);settle(reopened);check(Math.abs(reopened.feet-(y+1))<.08,"removed bridge restores drop");return frames;
}
test('raised physical pits retain protected floor and ordinary bridge construction and recovery via original controller',()=>{const seen=new Set();for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c||seen.has(c.floors))continue;const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b);if(!f.pits.length)continue;seen.add(c.floors);const v=f.view(),w=new VoxelWorld(c.seed),natural=w.naturalAndLandmarkBlock.bind(w);w.naturalAndLandmarkBlock=(...p)=>v.materialAt(...p)??natural(...p);const before=JSON.stringify(w.save());for(const p of f.pits.slice(0,3)){assert.equal(v.edit(p.x+5,p.y,p.z+5,'mine'),'deny');for(const a of p.bridge)assert.equal(v.edit(...a,'place'),'delegate');assert.ok(pitExercise(p,w,(...a)=>assert.ok(w.set(...a)),stepPlayer,collides)>0);}assert.equal(JSON.stringify(w.save()),before);}assert.equal(seen.size,5);});
