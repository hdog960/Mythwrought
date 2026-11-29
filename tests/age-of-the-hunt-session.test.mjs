import test from 'node:test';
import assert from 'node:assert/strict';
import {createHuntSession} from '../src/age-of-the-hunt/hunt-session.mjs';
function scenarios(assert,create){
 const scope={worldId:"w",profileId:"p",generationId:"g",playerId:"player"};
 const obs={...scope,version:1,observationId:"o",lifetimeId:"life",speciesId:"deer",tick:10,provenance:"natural",resident:true,reachable:true,playerAlive:true,state:"active",position:[0,0,0]};
 const out={...scope,version:1,outcomeId:"r",attemptId:"a",lifetimeId:"life",speciesId:"deer",provenance:"natural",playerParticipated:true,authoritativeTerminal:true,committed:true,recoveryVerified:true,kind:"defeated",tick:12};
 const make=(o=obs,r=out)=>create({scope,readObservation:()=>o,readOutcome:()=>r});
 const begin=s=>s.begin({attemptId:"a",observationId:"o",tick:10});
 const finish=s=>s.complete({outcomeId:"r",tick:12});
 for(const patch of [{provenance:"creative"},{provenance:"unknown"},{resident:false},{reachable:false},{playerAlive:false},{state:"dormant"},{state:"downed"},{tick:11},{tick:-1},{worldId:"other"},{profileId:"other"},{generationId:"other"},{playerId:"other"},{position:[0,257,0]},{lifetimeId:""},{observationId:"wrong"}])assert.equal(begin(make({...obs,...patch})).ok,false);
 for(const patch of [{kind:"downed"},{kind:"removed"},{playerParticipated:false},{authoritativeTerminal:false},{committed:false},{recoveryVerified:false},{lifetimeId:"other"},{attemptId:"other"},{speciesId:"other"},{provenance:"creative"},{tick:9},{tick:13},{worldId:"other"},{playerId:"other"}]){const s=make(obs,{...out,...patch});assert.equal(begin(s).ok,true);assert.equal(finish(s).ok,false)}
 const s=make();assert.equal(begin(s).ok,true);assert.equal(begin(s).ok,false);const receipt=finish(s);assert.equal(receipt.ok,true);assert.equal(receipt.receipt.reviewOnly,true);assert.equal(receipt.receipt.durable,false);assert.equal(finish(s).ok,false);assert.equal(s.begin({attemptId:"b",observationId:"o",tick:13}).ok,false);
 const c=make();assert.equal(begin(c).ok,true);c.cancel();assert.equal(finish(c).ok,false);assert.equal(c.begin({attemptId:"a",observationId:"o",tick:13}).ok,false);
 const d=make();assert.equal(begin(d).ok,true);d.invalidate();assert.equal(finish(d).ok,false);assert.equal(d.begin({attemptId:"b",observationId:"o",tick:13}).ok,false);
 assert.equal(make().begin({attemptId:"a",observationId:"o",tick:41}).ok,false);
 const t=make();assert.equal(begin(t).ok,true);assert.equal(t.complete({outcomeId:"r",tick:9}).ok,false);
 const cap=make(obs,{...out,kind:"captured"});assert.equal(begin(cap).ok,true);assert.equal(finish(cap).receipt.kind,"captured");
 const thrown=create({scope,readObservation(){throw Error("unavailable")},readOutcome:()=>out});assert.equal(begin(thrown).ok,false);
}
test('WH0/WH1 detached hunt success, denial, replay and cancellation',()=>scenarios(assert,createHuntSession));
