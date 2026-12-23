import test from 'node:test';import assert from 'node:assert/strict';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
import {findRoute,LocalNavigator} from '../src/mobs/navigation.mjs';

import {getSpecies} from '../src/mobs/species.mjs';
import {moveBody} from '../src/mobs/movement.mjs';
import {BLOCK} from '../src/voxel.mjs';
import {ELDERWOOD_WORKERS} from '../src/world-ascension/aetherwilds-workplace-actors.mjs';
const cow=getSpecies('cow');
function query({rotation=2,open=true,wide=false,resident=()=>true}={}){
 const door={rotation,variant:'folding-livestock',open};
 const reader={get(x,y,z){if(y<=0)return BLOCK.STONE;const along=rotation%2?x:z,lateral=rotation%2?z:x;if(y<3&&along===0)return lateral===0?67:wide&&Math.abs(lateral)<=1?BLOCK.AIR:BLOCK.STONE;return BLOCK.AIR;},getPack2State(x,y,z){return x===0&&z===0&&y>0&&y<3?door:null;}};
 return createWorldQuery(reader,{resident,observe:()=>({biome:'desert',light:1,hazard:false,dayPhase:1,objects:[]})});
}
function traverse(world,species,from,target){
 const mob={id:'actor',species,position:[...from],velocity:[0,0,0],grounded:true,yaw:0};
 const nav=new LocalNavigator(world);
 for(let i=0;i<240;i++){nav.beginTick();const h=nav.steer(mob,target);moveBody(world,mob,h,1/30);assert.equal(world.volume(mob.position,species.body),'clear');assert(mob.grounded);if(Math.hypot(mob.position[0]-target[0],mob.position[2]-target[2])<.13)break;}
 return mob.position;
}
test('exact recorded fractional loading approach real centered stock body route succeeds',()=>{
 const w=query(),from=[.5552325834594,1,1.470018545106],target=[.5,1,-2.5];
 assert.equal(w.volume(from,cow.body),'clear');assert.equal(w.volume([from[0],1,1.35],cow.body),'solid');assert.equal(w.volume([.5,1,1.35],cow.body),'clear');
 assert.equal(w.volume([.5,1,.5],{...cow.body,radius:.49}),'solid');
 const recovered=findRoute(w,cow,from,target);assert.equal(recovered.status,'complete');assert.deepEqual(recovered.nodes[0],[.5,1,1.5]);assert(recovered.work<=72);
 assert(traverse(w,cow,from,target)[2]<-2.35);
});
test('all true folding leaf rotations and both route directions physically clear without geometry changes',()=>{
 for(let rotation=0;rotation<4;rotation++)for(const sign of [-1,1]){
 const w=query({rotation}),lateral=rotation===0||rotation===3?.445:.555;
 const along=sign>0?-0.470018545106:1.470018545106,targetAlong=sign>0?3.5:-2.5;
 const from=rotation%2?[along,1,lateral]:[lateral,1,along],target=rotation%2?[targetAlong,1,.5]:[.5,1,targetAlong];
 assert.equal(findRoute(w,cow,from,target).status,'complete');
 const pos=traverse(w,cow,from,target);assert(Math.abs(pos[rotation%2?0:2]-targetAlong)<.13);
 }
});
test('real closed folding doors and unresident world refuse, no bypass',()=>{
 const from=[.5552325834594,1,1.470018545106],target=[.5,1,-2.5];
 assert.notEqual(findRoute(query({open:false}),cow,from,target).status,'complete');
 assert.notEqual(findRoute(query({resident:()=>false}),cow,from,target).status,'complete');
});
test('actual ordinary worker species direct walk retains previous route and real physical progress',()=>{
 const species=ELDERWOOD_WORKERS[0].species,w=query({wide:true}),from=[1.5,1,2.5],target=[1.5,1,-2.5];
 assert.deepEqual(findRoute(w,species,from,target),{status:'complete',nodes:[target],work:1});
 assert(traverse(w,species,from,target)[2]<-2.35);
});
