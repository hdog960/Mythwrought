import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {createCanonicalDurableStarterCombat} from '../src/age-of-integration/canonical-durable-starter-combat.mjs';
import {createGuardedGameplayHost} from '../src/age-of-integration/guarded-gameplay-host.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {serializeRoster,restoreRoster} from '../src/mobs/roster-persistence.mjs';
import {AnimalInteractions} from '../src/mobs/animal-interactions.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='player';
let active=true,allowed=true,revision=1,observation,raw;
const world={volume:p=>p[1]<1?'solid':'clear',grounded:()=>true,residentAt:()=>true,revision:()=>revision,lineOfSight:()=>true,environment:()=>({hazard:false})};
const engine=new MobEngine(world,1),g=engine.spawn('goblin',[1,1,1],{dormant:true}),z=engine.spawn('zombie',[25,1,1]),h=engine.spawn('horse',[2,1,1]);
const animals=new AnimalInteractions(engine,world);eq(animals.tame(h,{id:actorId,position:[2,1,1],alive:true,height:1.72}),true);
const legacy=serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals});engine.dispose();
const policy={maxCheckpoints:3,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};
const base={scope,initialState:JSON.stringify({roster:null,protected:7}),readContext:()=>({...scope,actorId,mode:'survival',writable:true,active:true}),canInitialize:()=>true,validateState:s=>JSON.parse(s).protected===7};
const ports={base,lease:()=>active,verifyAllWriters:()=>true,routes:[{source:'other:write',plan(q,s){return {claim:'other:'+q.attemptId,state:s,outcome:'{}'}}},{source:'other:forge',plan(q,s){return {claim:'forge:'+q.attemptId,state:JSON.stringify({...JSON.parse(s),simulationPolicy:null}),outcome:'{}'}}}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
const capture=createCanonicalDurableStarterCombat({ports,actorId,readInput:()=>null,verifyInput:()=>false,makeBookkeeping:()=>null,authorizeReserve:()=>false,authorizeCancel:()=>false,combat:{world,readLegacy:()=>legacy,verifyLegacy:()=>true,verifyNatural:()=>true,readInventory:()=>null,replaceInventory:()=>null}});
function mount(p=policy){const composed=composeDurableSimulationPolicy({ports:capture.ports,world,readResidency:()=>observation,verifyResidency:()=>true,policy:p,authorizePolicy:()=>allowed}),owner=composed.makeRosterOwner({scope,lease:composed.lease,verifyAllWriters:composed.verifyAllWriters}),routes=composed.makeRosterRoutes(owner);return createGuardedGameplayHost({...composed,rosterOwner:owner,rosterRoutes:routes.map(r=>r.source),routes:[...composed.routes,...routes]}).host;}
let host=mount();raw=gameplayTransition(undefined,{kind:'initialize'},host).next;
const apply=q=>{const t=gameplayTransition(raw,{kind:'commit',request:q},host);if(t.next)raw=t.next;return t.result;};
const state=()=>JSON.parse(JSON.parse(raw).state),rev=()=>JSON.parse(raw).revision;
function read(){const x=restoreRoster(state().roster,world);try{return {engine:x.engine.checkpoint(),tamed:x.animals.isTamed(h,{id:actorId})};}finally{x.engine.dispose();}}
const req=(source,i,evidence='')=>({actorId,source,sourceRevision:'r'+i,attemptId:'a'+i,expectedRevision:rev(),evidence});
eq(apply(req('mob:adopt-legacy-roster',0)).ok,true);
const initial=read();eq(initial.tamed,true);eq(initial.engine.entities.map(e=>e.state),['dormant','idle','idle']);
function frame(i,observer){observation={...scope,actorId,attemptId:'a'+i,sourceRevision:'r'+i,mode:'survival',frameId:'f'+i,rosterChecksum:JSON.parse(state().roster).checksum,worldRevision:revision,observer};return req('mob:residency-checkpoint',i,JSON.stringify(observation));}
eq(apply(frame(1,[0,1,1])).reason,'commit-guard-denied');eq(read(),initial);
allowed=false;eq(apply(req('mob:simulation-policy',2,simulationPolicyEvidence(policy))).ok,false);allowed=true;
const admitted=req('mob:simulation-policy',3,simulationPolicyEvidence(policy));eq(apply(admitted).ok,true);eq(state().simulationPolicy,{version:1,limits:policy});eq(apply(admitted).replayed,true);
eq(apply(req('mob:simulation-policy',4,simulationPolicyEvidence(policy))).ok,false);
const wake=frame(5,[0,1,1]);eq(apply(wake).ok,true);const first=read();eq(first.engine.entities.map(e=>e.state),['idle','dormant','idle']);eq(first.tamed,true);eq(first.engine.entities[2],initial.engine.entities[2]);eq(first.engine.entities.map(e=>e.health),initial.engine.entities.map(e=>e.health));eq(first.engine.next,initial.engine.next);
const prior=raw;eq(apply(frame(6,[25,1,1])).ok,false);eq(raw,prior);eq(read(),first); // horse would sleep; entire proposal rejected
host=mount({...policy,maxCheckpoints:4});eq(apply(frame(7,[8,1,1])).reason,'commit-guard-denied');eq(raw,prior);
eq(apply(req('other:write',8)).ok,true);const beforeForge=raw;eq(apply(req('other:forge',9)).reason,'commit-guard-denied');eq(raw,beforeForge);
host=mount();eq(apply(frame(10,[8,1,1])).ok,true);eq(read().engine.entities.map(e=>e.state),['idle','idle','idle']);eq(read().tamed,true);
eq(apply(frame(11,[0,1,1])).ok,true);eq(read().engine.entities.map(e=>e.state),['idle','dormant','idle']);
host=mount();const capped=raw;eq(apply(frame(12,[8,1,1])).reason,'commit-guard-denied');eq(raw,capped);eq(read().tamed,true);
eq(state().simulationPolicy,{version:1,limits:policy});eq(state().protected,7);
console.log('S49 durable simulation policy assertions',n);
