import test from 'node:test';import assert from 'node:assert/strict';import {PopulationManager} from '../src/mobs/ecology.mjs';import {createLiveMobSession} from '../src/mobs/live-game.mjs';import{createCitizenWorkday,routePosition}from'../src/civilization/workplace-citizen.mjs';import{ELDERWOOD_WORKERS}from'../src/world-ascension/aetherwilds-workplace-actors.mjs';import{BLOCK}from'../src/voxel.mjs';
test('the ecology wildlife radius cannot put a current resident authored worker to sleep; all other actors and nonresident workers stay bounded',()=>{
 let resident=true,current=true;const entities=[{id:'clerk',position:[22,10,0],state:'active'},{id:'wildlife',position:[22,10,0],state:'active'}];
 const engine={all:()=>entities,transition(id,state){entities.find(e=>e.id===id).state=state;return true;}};
 const ecology=new PopulationManager(engine,{residentAt:()=>resident},{isProtected:e=>e.id==='clerk',keepResidentActive:e=>e.id==='clerk'&&current});
 ecology.advance(.5,[0,10,0],[]);assert.equal(entities[0].state,'active');assert.equal(entities[1].state,'dormant');
 current=false;ecology.advance(.5,[0,10,0],[]);assert.equal(entities[0].state,'dormant');
 current=true;ecology.advance(.5,[0,10,0],[]);assert.equal(entities[0].state,'idle');
 resident=false;ecology.advance(.5,[0,10,0],[]);assert.equal(entities[0].state,'dormant');
});
test('a source-authorized ordinary resident uses physical movement from beyond the 18-block wildlife radius to reach its customer',()=>{
 const id='exact-long-store-clerk',route=Array.from({length:25},(_,i)=>[i+.5,11,8.5]),home=route[0],shifts=[route.slice(1),route.toReversed().slice(1)],intents={travel:['walk-to-sales-counter','return-to-stockroom'],rest:['staff-sales-counter','restock-original-shelves']},saved=new Map();
 const owner={id,ordinaryResidentClock:true,species:{...ELDERWOOD_WORKERS[0].species,id},isCurrent:()=>true,createWorkday:()=>createCitizenWorkday(shifts,home,intents,saved.get(id),saved.get(id)?.completedCycles??0),saveWorkday(s){assert(routePosition(s,home,shifts));saved.set(id,s);return true},readCompletedCycles:()=>saved.get(id)?.completedCycles??0};
 const store=new Map(),world={seed:179,get:(x,y,z)=>y===10?BLOCK.STONE:BLOCK.AIR},mob=createLiveMobSession({seed:179,world,storage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},protectedCitizens:[owner],playerAt:()=>[24.5,11,8.5],resident:(x,z,section)=>section===0&&x>=0&&x<=1&&z===0,biomeAt:()=>null,skyAt:()=>null,caveAt:()=>({underground:false})});
 try{let state;for(let i=0;i<1600;i++){mob.advance(.05);state=mob.citizenStatus(id);if(state?.intent==='staff-sales-counter')break;}assert.equal(state.intent,'staff-sales-counter');assert(state.actor.grounded&&Math.abs(state.actor.position[0]-24.5)<.18);}finally{mob.dispose();}
});