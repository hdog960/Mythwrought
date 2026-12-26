// Native negative control only. A real worker on a flat collision fixture.
// No paid transactions, report, injected cycles, clock overrides or game files.
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=p=>import(pathToFileURL(resolve(p+'.mjs')));
const {arena}=await load('tests/mobs/fixture');
const {createMobHostView}=await load('src/mobs/host-view');
const {MobEngine}=await load('src/mobs/engine');
const {ELDERWOOD_WORKERS}=await load('src/world-ascension/aetherwilds-workplace-actors');
const {createCitizenWorkday,routePosition}=await load('src/civilization/workplace-citizen');
const {runtimeMeshKey,physicalRegionAt,runtimeSectionForY}=await load('src/world-height');
const {villageBakeries}=await load('src/civilization/original-village-bakeries');
const {dutyMonitor}=await load('tools/civilization/bakery-duty-watch');
const seed=27051,origin=[-433,13,237],scope={seed,site:'civ:surface-v1:27051:-1:0'};
const row=villageBakeries.find(r=>r.key==='slatecrust'), id=scope.site+':slatecrust:baker';
const {intents,publicShift}=row,at=p=>p.map((v,i)=>v+origin[i]);
const route=row.route.map(p=>at(p).map((v,i)=>v+(i===1?0:.5))),tile=at(row.publicCourse.at(-2));
const shifts=[route.slice(1),route.slice(0,-1).reverse()];
const species={...ELDERWOOD_WORKERS.find(w=>w.id===row.appearance).species,id};
const world=arena({seed,floor:14,bounds:[-427,-389,249,269]});
let withheld=null;
const query=createMobHostView(world,{sectionAt:runtimeSectionForY,resident:(x,z,s)=>runtimeMeshKey(x,z,s)!==withheld});
const engine=new MobEngine(query,seed,{resolveSpecies:key=>key===id?species:null});
const day=createCitizenWorkday(shifts,route[0],intents,null,0);
const actorId=engine.spawn(id,day.start);
assert(actorId);
const sample=()=>({id,registrationRevision:1,placementRevision:1,completedCycles:day.completedCycles,
  intent:day.intent,actor:engine.get(actorId)});
const check=dutyMonitor({scope,id,route,intents,publicShift,cycle:2,phase:'route-loss-control',tile,actorId});
const states=[],start=performance.now();
let last=start,refusal,firstDormant;
while(performance.now()-start<170000){
  await delay(16);
  const now=performance.now(),ms=Math.round(now-start);
  engine.advance((now-last)/1000,(mob,dt)=>day.command(mob,dt,p=>physicalRegionAt(...p.map(Math.floor)).key!==withheld));
  last=now;
  const worker=sample(),{state,position,grounded}=worker.actor;
  const {intent,completedCycles}=worker;
  // Controlled residency loss near the reported location on the SECOND
  // return. The engine itself must put this actor to sleep.
  if(!withheld&&completedCycles===1&&intent===intents.travel[1]&&position[0]>=-409.725)
    withheld=physicalRegionAt(...position.map(Math.floor)).key;
  if(state==='dormant')firstDormant??=ms;
  // Only the worker stream is measured. Static player, identity and lease
  // inputs isolate the worker branch. No commerce can be credited here.
  const result=check({worker,lease:true,health:100,tradeAvailable:false,
    customer:{seed,creative:false,onGround:true,x:tile[0]+.5,feet:tile[1],z:tile[2]+.5}},ms);
  assert(!result.done);
  if(states.at(-1)?.intent!==intent||states.at(-1)?.state!==state||result.reason){
    const valid=routePosition(day.snapshot(position),route[0],shifts);
    states.push({ms,intent,completedCycles,state,position,grounded,valid,withheld});
    console.error(JSON.stringify(states.at(-1)));
  }
  if(result.reason){refusal={...result,ms};break;}
}
assert.equal(refusal?.reason,'worker-dormant');
assert.equal(day.completedCycles,1);
assert(refusal.ms-firstDormant>=15000);
assert(states.some(s=>s.intent===intents.rest[1]&&s.completedCycles===0));
assert(states.some(s=>s.intent===intents.rest[0]&&s.completedCycles===1));
console.log(JSON.stringify({kind:'stock MobEngine, stock Slatecrust route and workday on test arena, controlled loss of residency',
  installedProof:false,seed,origin,actorId,canonicalId:row.canonicalId,states,firstDormant,refusal},null,2));
