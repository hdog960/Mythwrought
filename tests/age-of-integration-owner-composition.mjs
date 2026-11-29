// Run: GI_ENDURANCE_ROOT=<exact owner source dir> node tests/age-of-integration-owner-composition.mjs
// Real owner source; deliberately controlled aggregate/host, never actual acquisition or live health.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createSurvivalItemPlan} from '../src/age-of-integration/survival-consumption.mjs';
import {createOrdinaryRestPlan} from '../src/age-of-integration/ordinary-rest-settlement.mjs';
if(!process.env.GI_ENDURANCE_ROOT)throw Error('Pinned Survival source required');
const load=n=>import(pathToFileURL(resolve(process.env.GI_ENDURANCE_ROOT,n)).href);
const {createSurvivalState,validSurvivalState}=await load('state.mjs');
const {planConsumption,planRecovery}=await load('actions.mjs');
const {starterConsumables,starterDescriptor}=await load('starter-consumables.mjs');
const {reduceOrdinaryRecovery}=await load('player-health.mjs');
// BEGIN DIRECT SUITE
let checks=0;
const eq=(actual,expected)=>{checks++;if(!Object.is(actual,expected))throw Error(JSON.stringify({actual,expected}));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='a';
const q=(source,extra={})=>({actorId,source,sourceRevision:'r1',attemptId:'a1',expectedRevision:0,evidence:'controlled-owner-test',...extra});
const fresh=()=>({...createSurvivalState('s'),revision:7,food:60000,water:60000});
const context=(request,s)=>({worldId:'w',profileId:'p',actorId,sessionId:s.sessionId,attemptId:request.attemptId,sourceId:request.source,
 sourceRevision:request.sourceRevision,expectedRevision:s.revision,active:true,visible:true,creative:false,environmentKnown:true,cancelled:false,
 interrupted:false,replayStatus:'unused',ownerDecision:'eligible',activeMs:10000,lastCommitActiveMs:null,cooldownMs:0});
function session(initial,plan){
 const host={scope,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify(initial),
 validateState:raw=>{try{return validSurvivalState(JSON.parse(raw).survival);}catch{return false;}},plan};
 let raw=gameplayTransition(undefined,{kind:'initialize'},host).next;
 return {raw:()=>raw,state:()=>JSON.parse(JSON.parse(raw).state),act(kind,request){const step=gameplayTransition(raw,{kind,request},host);if(Object.hasOwn(step,'next'))raw=step.next;return step.result;}};
}
function itemFixture(itemId,eligible=true){
 let calls=0;
 const readState=(raw,actor,item)=>actor===actorId&&item===itemId?JSON.parse(raw):null;
 const plan=createSurvivalItemPlan({scope,readState,planConsumption,validSurvivalState,
 resolveAttempt(request,raw){const b=JSON.parse(raw),a=context(request,b.survival),descriptor=starterDescriptor(request.source);return descriptor&&{generation:'g',inventoryRevision:b.inventoryRevision,claim:'test:consume:'+request.attemptId,action:a,descriptor,host:{...a,ownerDecision:eligible?'eligible':'denied',availableUnits:b.units,descriptorRevision:descriptor.revision}};},
 applyItemConsumption(raw,d){calls++;const b=JSON.parse(raw);return JSON.stringify({...b,units:b.units-1,inventoryRevision:'i'+calls,survival:d.nextSurvival});}});
 return {...session({survival:fresh(),units:2,inventoryRevision:'i0'},plan),calls:()=>calls};
}
eq(starterConsumables.length,2);
for(const record of starterConsumables){
 eq(record.authority,'candidate-only');eq(record.acquisition.status,'pending-owner-mapping');
 const f=itemFixture(record.id),request=q(record.id),result=f.act('commit',request),d=record.effect;
 eq(result.ok,true);eq(f.state().survival.food,60000+d.food);eq(f.state().survival.water,60000+d.water);eq(f.state().units,1);
 eq(f.state().survival.revision,8);eq(result.receipt.revision,1);
 const raw=f.raw();eq(f.act('recover',request).replayed,true);eq(f.act('commit',request).replayed,true);eq(f.calls(),1);eq(f.raw(),raw);
 const denied=itemFixture(record.id,false),before=denied.raw();eq(denied.act('commit',request).reason,'owner-denied');eq(denied.calls(),0);eq(denied.raw(),before);
}
eq(starterDescriptor('artifice:consumable:menders-sigil'),null);
function restFixture({health=70,change=()=>{},write='normal'}={}){
 let calls=0;
 const plan=createOrdinaryRestPlan({scope,readState:(raw,actor)=>actor===actorId?JSON.parse(raw):null,planRecovery,reduceOrdinaryRecovery,validSurvivalState,
 resolveAttempt(request,raw){const b=JSON.parse(raw),a={...context(request,b.survival),kind:'rest'},policy={version:1,revision:'policy1',maxRecovery:20,minActiveMs:5000,minFood:1000,minWater:1000};
 const v={generation:'g',claim:'test:rest:'+request.attemptId,action:a,policy,host:{...a,...b.health,policyRevision:policy.revision,maxRecovery:20,
 completedActiveMs:5000,safeRest:true,inCombat:false,continuous:true}};change(v);return v;},
 applyRecovery(raw,d){calls++;const b=JSON.parse(raw);return JSON.stringify({...b,health:{...b.health,health:write==='wrong-health'?d.healthAfter+1:d.healthAfter,
 healthRevision:write==='stale'?'h0':'h'+calls},survival:write==='wrong-survival'?{...b.survival,food:1}:b.survival});}});
 return {...session({survival:fresh(),health:{health,healthMax:100,healthRevision:'h0'}},plan),calls:()=>calls};
}
const rest=q('rest:controlled'),f=restFixture(),result=f.act('commit',rest);
eq(result.ok,true);eq(f.state().health.health,90);eq(f.state().health.healthRevision,'h1');eq(f.state().survival.revision,7);
eq(JSON.parse(result.receipt.outcome).appliedRecovery,20);
const saved=f.raw();eq(f.act('recover',rest).replayed,true);eq(f.act('commit',rest).replayed,true);eq(f.calls(),1);eq(f.raw(),saved);
for(const options of [{health:0},{health:100},{health:70.5},{change:v=>v.host.inCombat=true},{change:v=>v.host.safeRest=false},
 {change:v=>v.host.cancelled=true},{change:v=>v.host.healthRevision='stale'},{change:v=>v.host.sourceRevision='stale'},
 {change:v=>v.action.kind='magical-restoration'},{change:v=>v.generation='wrong'},{change:v=>v.host.completedActiveMs=4999}]){
 const f=restFixture(options),raw=f.raw();eq(f.act('commit',rest).reason,'owner-denied');eq(f.calls(),0);eq(f.raw(),raw);
}
for(const write of ['wrong-health','stale','wrong-survival']){
 const f=restFixture({write}),raw=f.raw();eq(f.act('commit',rest).reason,'owner-denied');eq(f.calls(),1);eq(f.raw(),raw);eq(f.act('recover',rest).reason,'not-committed');
}
console.log('GI2 actual owner composition scoped assertions:',checks);
// END DIRECT SUITE
