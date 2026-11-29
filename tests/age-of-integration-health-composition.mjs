// GI_ENDURANCE_ROOT and GI_ARCANA_ROOT must point to exact owner checkouts.
// Native standalone harness: controlled host/aggregate, no actual acquisition.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createOrdinaryRestPlan} from '../src/age-of-integration/ordinary-rest-settlement.mjs';
import {createMagicalRestorationPlan} from '../src/age-of-integration/magical-restoration-settlement.mjs';
const load=(root,n)=>{if(!process.env[root])throw Error('Pinned owner root required');return import(pathToFileURL(resolve(process.env[root],n)).href);};
const {createSurvivalState,validSurvivalState}=await load('GI_ENDURANCE_ROOT','state.mjs');
const {planRecovery}=await load('GI_ENDURANCE_ROOT','actions.mjs');
const {reduceOrdinaryRecovery,reduceMagicalRestoration}=await load('GI_ENDURANCE_ROOT','player-health.mjs');
const {MENDERS_SIGIL}=await load('GI_ARCANA_ROOT','restoration-catalyst.mjs');
// BEGIN DIRECT SUITE
let checks=0;
const eq=(a,b)=>{checks++;if(!Object.is(a,b))throw Error(JSON.stringify({a,b}));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='a',itemId=MENDERS_SIGIL.id;
const request=(source=itemId,extra={})=>({actorId,source,sourceRevision:'r1',attemptId:'a1',expectedRevision:0,evidence:'controlled-owner-test',...extra});
function session(initial,plan){
 const host={scope,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify(initial),
 validateState:raw=>{try{const x=JSON.parse(raw);return Number.isFinite(x.health.health)&&validSurvivalState(x.survival);}catch{return false;}},plan};
 let raw=gameplayTransition(undefined,{kind:'initialize'},host).next;
 return {raw:()=>raw,state:()=>JSON.parse(JSON.parse(raw).state),act(kind,q){const x=gameplayTransition(raw,{kind,request:q},host);if(Object.hasOwn(x,'next'))raw=x.next;return x.result;}};
}
const fresh=health=>({health:{health,healthMax:100,healthRevision:'h0'},survival:createSurvivalState('s'),units:2,inventoryRevision:'i0'});
const context=(q,b)=>({worldId:'w',profileId:'p',actorId,sessionId:b.survival.sessionId,attemptId:q.attemptId,sourceId:q.source,sourceRevision:q.sourceRevision,
 expectedRevision:b.survival.revision,active:true,visible:true,creative:false,environmentKnown:true,cancelled:false,interrupted:false,
 replayStatus:'unused',ownerDecision:'eligible',activeMs:10000,lastCommitActiveMs:null,cooldownMs:0,...b.health,policyRevision:'p1',maxRecovery:20,
 completedActiveMs:5000,safeRest:true,inCombat:false,continuous:true,target:'self',targetActorId:actorId,hostileEngagement:false,magicOwnerDecision:'eligible'});
function magic({health=92.5,change=()=>{},write='normal',units=2}={}){
 let calls=0;
 const plan=createMagicalRestorationPlan({scope,catalyst:MENDERS_SIGIL,reduceMagicalRestoration,readState:(raw,a,item)=>a===actorId&&item===itemId?JSON.parse(raw):null,
 resolveAttempt(q,raw){const b=JSON.parse(raw),c=context(q,b),v={generation:'g',sourceRevision:q.sourceRevision,inventoryRevision:b.inventoryRevision,availableUnits:b.units,
 acquisitionApproved:true,claim:'test:magic:'+q.attemptId,context:c,proposal:{ok:true,reviewOnly:true,committed:false,kind:'magical-restoration',target:'self',
 scope:{worldId:'w',profileId:'p',actorId,sessionId:'s',attemptId:q.attemptId,sourceId:itemId},healthRevision:b.health.healthRevision,policyRevision:'p1',
 requestedRecovery:Math.min(20,100-b.health.health)}};change(v);return v;},
 applyRestoration(raw,d){calls++;const b=JSON.parse(raw);return JSON.stringify({...b,units:b.units-(write==='no-debit'?0:write==='double'?2:1),
 inventoryRevision:write==='stale-inventory'?'i0':'i'+calls,health:{...b.health,health:write==='no-heal'?b.health.health:d.healthAfter,healthRevision:write==='stale-health'?'h0':'h'+calls}});}});
 return {...session({...fresh(health),units},plan),calls:()=>calls};
}
eq(MENDERS_SIGIL.authority,'candidate-only');eq(MENDERS_SIGIL.acquisition.status,'pending-owner-mapping');
for(const health of [0.25,70.5,92.5,99.75]){
 const f=magic({health}),q=request(),r=f.act('commit',q);eq(r.ok,true);eq(f.state().health.health,Math.min(100,health+20));eq(f.state().units,1);
 eq(JSON.parse(r.receipt.outcome).appliedRecovery,Math.min(20,100-health));eq(f.state().health.healthRevision,'h1');
 const saved=f.raw();eq(f.act('recover',q).replayed,true);eq(f.act('commit',q).replayed,true);eq(f.raw(),saved);eq(f.calls(),1);
}
for(const opt of [{health:0},{health:100},{health:101},{units:0},{change:v=>v.acquisitionApproved=false},{change:v=>v.availableUnits=3},
 {change:v=>v.inventoryRevision='old'},{change:v=>v.context.targetActorId='other'},{change:v=>v.context.inCombat=true},{change:v=>v.context.hostileEngagement=true},
 {change:v=>v.context.interrupted=true},{change:v=>v.context.cancelled=true},{change:v=>v.context.magicOwnerDecision='denied'},
 {change:v=>v.context.healthRevision='old'},{change:v=>v.proposal.kind='ordinary-rest'},{change:v=>v.proposal.requestedRecovery=21},{change:v=>v.context.maxRecovery=21},
 {change:v=>v.context.sourceRevision='old'},{change:v=>v.proposal.scope.attemptId='other'},{change:v=>v.generation='other'}]){
 const f=magic(opt),raw=f.raw();eq(f.act('commit',request()).reason,'owner-denied');eq(f.raw(),raw);eq(f.calls(),0);
}
for(const write of ['no-debit','double','no-heal','stale-inventory','stale-health']){
 const f=magic({write}),raw=f.raw();eq(f.act('commit',request()).reason,'owner-denied');eq(f.raw(),raw);eq(f.calls(),1);eq(f.act('recover',request()).reason,'not-committed');
}
for(const health of [0.25,70.5,92.5,99.75]){
 let calls=0;
 const plan=createOrdinaryRestPlan({scope,validSurvivalState,planRecovery,reduceOrdinaryRecovery,readState:raw=>JSON.parse(raw),
 resolveAttempt(q,raw){const b=JSON.parse(raw),h=context(q,b);return {generation:'g',claim:'test:rest:'+q.attemptId,action:{...h,kind:'rest'},host:h,
 policy:{version:1,revision:'p1',maxRecovery:20,minActiveMs:5000,minFood:1000,minWater:1000}};},
 applyRecovery(raw,d){calls++;const b=JSON.parse(raw);return JSON.stringify({...b,health:{...b.health,health:d.healthAfter,healthRevision:'h1'}});}});
 const f=session(fresh(health),plan),q=request('rest:controlled'),r=f.act('commit',q);eq(r.ok,true);eq(f.state().health.health,Math.min(100,health+20));eq(f.state().units,2);
 const raw=f.raw();eq(f.act('commit',q).replayed,true);eq(f.raw(),raw);eq(calls,1);
}
console.log('GI2 changed owner health composition:',checks);
// END DIRECT SUITE
