import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrackingSession} from '../src/age-of-the-hunt/tracking-session.mjs';
import {createStealthSession} from '../src/age-of-the-hunt/stealth-session.mjs';
function trackingTests(assert,create){
 const s={worldId:"w",profileId:"p",generationId:"g",playerId:"player",version:1};
 const row=(i)=>({...s,movementId:"m"+i,lifetimeId:"l",speciesId:"deer",provenance:"natural",resident:true,continuous:true,grounded:true,revision:7,startTick:i*2,endTick:i*2+2,start:[i,0,0],end:[i+1,0,0]});
 const make=(patch={},pPatch={},gPatch={},lPatch={})=>create({scope:s,readMovement:id=>({...row(+id.slice(1)),...patch}),readTerrain:(position,tick)=>({...s,tick,revision:7,resident:true,supported:true,traceable:true,reachable:true,visibleToPlayer:true,position,...gPatch}),readPlayer:tick=>({...s,tick,alive:true,active:true,creative:false,resident:true,position:[2,0,0],...pPatch}),readLifetime:(lifetimeId,tick)=>({...s,lifetimeId,tick,speciesId:"deer",provenance:"natural",resident:true,state:"active",...lPatch})});
 const record=(t,i=1,now=4)=>t.record({movementId:"m"+i,now});
 const discover=(t,i=1,now=6)=>t.discover({attemptId:"a",movementId:"m"+i,now});
 for(const patch of [{provenance:"creative"},{provenance:"unknown"},{resident:false},{continuous:false},{grounded:false},{revision:8},{startTick:4},{endTick:5},{end:[1,0,0]},{end:[100,0,0]},{end:[2,257,0]},{worldId:"other"},{movementId:"wrong"},{speciesId:"other"}])assert.equal(record(make(patch)).ok,false);
 for(const patch of [{traceable:false},{supported:false},{reachable:false},{resident:false},{revision:8},{position:[9,0,0]}])assert.equal(record(make({}, {},patch)).ok,false);
 for(const patch of [{state:"removed"},{state:"dormant"},{provenance:"unknown"},{resident:false},{tick:0}])assert.equal(record(make({}, {},{},patch)).ok,false);
 for(const patch of [{position:[30,0,0]},{creative:true},{active:false},{alive:false},{resident:false},{profileId:"other"}]){const t=make({},patch);assert.equal(record(t).ok,true);assert.equal(discover(t).ok,false)}
 const invisible=make({}, {},{visibleToPlayer:false});assert.equal(record(invisible).ok,true);assert.equal(discover(invisible).ok,false);
 const t=make();assert.equal(record(t).ok,true);assert.equal(record(t,2,6).ok,true);const d=discover(t);assert.equal(d.ok,true);assert.equal(d.clue.position[0],2);assert.equal("lifetimeId" in d.clue,false);assert.equal("speciesId" in d.clue,false);assert.equal(t.finish({attemptId:"a",now:6}).ok,false);assert.equal(discover(t).ok,false);assert.equal(discover(t,2).ok,true);const f=t.finish({attemptId:"a",now:6});assert.equal(f.ok,true);assert.equal(f.receipt.kind,"trail-followed");assert.equal(f.receipt.observationIds.length,2);assert.equal(f.receipt.durable,false);assert.equal(t.finish({attemptId:"a",now:6}).ok,false);assert.equal(discover(t).ok,false);
 assert.equal(t.discover({attemptId:'fresh',movementId:'m1',now:6}).ok,false);
 assert.equal(t.discover({attemptId:'fresh',movementId:'m2',now:6}).ok,false);
 const stale=make();assert.equal(record(stale).ok,true);assert.equal(discover(stale,1,95).ok,false);
 const gap=make();assert.equal(record(gap).ok,true);assert.equal(record(gap,3,8).ok,false);
 const invalid=make();assert.equal(record(invalid).ok,true);invalid.invalidate();assert.equal(discover(invalid).ok,false);
 const cancel=make();assert.equal(record(cancel).ok,true);assert.equal(discover(cancel).ok,true);cancel.cancel();assert.equal(discover(cancel).ok,false);
 let pos=[2,0,0],visible=true;
 const remote=create({scope:s,readMovement:id=>row(+id.slice(1)),readTerrain:(position,tick)=>({...s,tick,revision:7,resident:true,supported:true,traceable:true,reachable:true,visibleToPlayer:visible,position}),readPlayer:tick=>({...s,tick,alive:true,active:true,creative:false,resident:true,position:pos}),readLifetime:(lifetimeId,tick)=>({...s,lifetimeId,tick,speciesId:'deer',provenance:'natural',resident:true,state:'active'})});
 assert.equal(record(remote).ok,true);assert.equal(record(remote,2,6).ok,true);assert.equal(discover(remote).ok,true);assert.equal(discover(remote,2).ok,true);pos=[20,0,0];assert.equal(remote.finish({attemptId:'a',now:7}).ok,false);pos=[3,0,0];visible=false;assert.equal(remote.finish({attemptId:'a',now:7}).ok,false);visible=true;assert.equal(remote.finish({attemptId:'a',now:7}).ok,true);
}
function stealthTests(assert,create){
 const s={worldId:"w",profileId:"p",generationId:"g",playerId:"player",version:1};
 const row=i=>({...s,observationId:"s"+i,tick:i,sequence:i,revision:7,lifetimeId:"l",speciesId:"deer",provenance:"natural",resident:true,continuous:true,playerAlive:true,playerActive:true,creative:false,withinChallengeRange:true,state:"active",playerPosition:[i*.3,0,0],visible:i===0,heardPlayer:false,coverVerified:i>0,noiseReducedVerified:false});
 const make=(fn=x=>x)=>create({scope:s,readSensing:id=>fn(row(+id.slice(1)))});
 const begin=t=>t.begin({attemptId:"a",observationId:"s0",tick:0});
 const observe=(t,i)=>t.observe({observationId:"s"+i,tick:i});
 for(const patch of [{visible:false},{provenance:"creative"},{provenance:"unknown"},{resident:false},{continuous:false},{playerAlive:false},{playerActive:false},{creative:true},{withinChallengeRange:false},{state:"dormant"},{playerPosition:[0,257,0]},{profileId:"other"},{observationId:"wrong"},{heardPlayer:null}])assert.equal(begin(make(x=>({...x,...patch}))).ok,false);
 const t=make();assert.equal(begin(t).ok,true);for(let i=1;i<=3;i++)assert.equal(observe(t,i).complete,false);const f=observe(t,4);assert.equal(f.complete,true);assert.equal(f.receipt.kind,"evaded-detection");assert.equal(f.receipt.durable,false);assert.equal(f.receipt.observationIds.length,5);assert.equal(observe(t,5).ok,false);
 for(const patch of [{lifetimeId:"other"},{speciesId:"other"},{revision:8},{sequence:4},{resident:false},{continuous:false},{withinChallengeRange:false},{playerPosition:[20,0,0]},{playerAlive:false}]){const x=make(r=>r.tick===1?{...r,...patch}:r);assert.equal(begin(x).ok,true);assert.equal(observe(x,1).ok,false)}
 for(const fn of [r=>({...r,playerPosition:[0,0,0]}),r=>({...r,coverVerified:false}),r=>({...r,heardPlayer:r.tick>0}),r=>({...r,visible:r.tick%2===0})]){const x=make(fn);assert.equal(begin(x).ok,true);for(let i=1;i<=7;i++)assert.equal(observe(x,i).complete,false)}
 const noise=make(r=>({...r,coverVerified:false,noiseReducedVerified:r.tick>0}));assert.equal(begin(noise).ok,true);for(let i=1;i<=3;i++)assert.equal(observe(noise,i).complete,false);assert.equal(observe(noise,4).complete,true);
 const gap=make();assert.equal(begin(gap).ok,true);assert.equal(observe(gap,2).ok,false);
 const c=make();assert.equal(begin(c).ok,true);c.cancel();assert.equal(observe(c,1).ok,false);assert.equal(begin(c).ok,false);
 const d=make();assert.equal(begin(d).ok,true);d.invalidate();assert.equal(observe(d,1).ok,false);
}
test('WH2 bounded tracking evidence and hidden-target denial',()=>trackingTests(assert,createTrackingSession));
test('WH3 genuine detection transition candidate and idle denial',()=>stealthTests(assert,createStealthSession));
