// AU2: cross-action composition using the actual recovered owner implementations.
// Controlled aggregate/host, not production acquisition or player-health mounting.
import { gameplayTransition } from '../src/age-of-integration/gameplay-transactions.mjs';
import { createSurvivalItemPlan } from '../src/age-of-integration/survival-consumption.mjs';
import { createOrdinaryRestPlan } from '../src/age-of-integration/ordinary-rest-settlement.mjs';
import { createSurvivalState, validSurvivalState } from '../src/age-of-endurance/state.mjs';
import { planConsumption, planRecovery } from '../src/age-of-endurance/actions.mjs';
import { reduceOrdinaryRecovery } from '../src/age-of-endurance/player-health.mjs';
import { starterDescriptor } from '../src/age-of-endurance/starter-consumables.mjs';
let checks=0;
function eq(a,b){checks++;if(!Object.is(a,b))throw Error(JSON.stringify({check:checks,a,b}));}
const scope={worldId:'world',profileId:'profile',generation:'gen'},actorId='player';
const ration='artifice:consumable:trail-ration',flask='artifice:consumable:sealed-water-flask',rest='rest:controlled';
const initial={survival:{...createSurvivalState('session'),food:100,water:100},health:{health:65.5,healthMax:100,healthRevision:'h0'},inventory:{[ration]:2,[flask]:1},inventoryRevision:'i0'};
let raw,mode='survival',writes=0;
const policy={version:1,revision:'p1',maxRecovery:20,minActiveMs:5000,minFood:1000,minWater:1000};
const read=(bytes,a,item)=>{if(a!==actorId)return null;const b=JSON.parse(bytes);return {...b,units:b.inventory[item]??0};};
const context=(q,b)=>({worldId:scope.worldId,profileId:scope.profileId,actorId,sessionId:b.survival.sessionId,attemptId:q.attemptId,sourceId:q.source,sourceRevision:q.sourceRevision,
expectedRevision:b.survival.revision,active:true,visible:true,creative:false,environmentKnown:true,cancelled:false,interrupted:false,replayStatus:'unused',ownerDecision:'eligible',activeMs:10000,lastCommitActiveMs:null,cooldownMs:0});
const itemPlan=createSurvivalItemPlan({scope,readState:read,planConsumption,validSurvivalState,
 resolveAttempt(q,bytes){const b=read(bytes,q.actorId,q.source),descriptor=starterDescriptor(q.source);if(!b||!descriptor||q.sourceRevision!==b.inventoryRevision)return null;const c=context(q,b);return {generation:scope.generation,inventoryRevision:b.inventoryRevision,claim:'item:'+q.attemptId,action:{...c,kind:'consume'},host:{...c,availableUnits:b.units,descriptorRevision:descriptor.revision},descriptor};},
 applyItemConsumption(bytes,d){writes++;const b=JSON.parse(bytes);return JSON.stringify({...b,inventory:{...b.inventory,[d.itemId]:b.inventory[d.itemId]-d.units},inventoryRevision:'i'+(Number(b.inventoryRevision.slice(1))+1),survival:d.nextSurvival});}});
const restPlan=createOrdinaryRestPlan({scope,readState:read,planRecovery,reduceOrdinaryRecovery,validSurvivalState,
 resolveAttempt(q,bytes){const b=read(bytes,q.actorId);if(!b||q.source!==rest||q.sourceRevision!==b.health.healthRevision)return null;const c={...context(q,b),...b.health,policyRevision:policy.revision,maxRecovery:policy.maxRecovery,completedActiveMs:5000,safeRest:true,inCombat:false,continuous:true};return {generation:scope.generation,claim:'rest:'+q.attemptId,action:{...c,kind:'rest'},host:c,policy};},
 applyRecovery(bytes,d){writes++;const b=JSON.parse(bytes);return JSON.stringify({...b,health:{...b.health,health:d.healthAfter,healthRevision:'h'+(Number(b.health.healthRevision.slice(1))+1)}});}});
const host={scope,readContext:()=>({...scope,actorId,mode,active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify(initial),
 validateState(bytes){try{const b=JSON.parse(bytes);return validSurvivalState(b.survival)&&Number.isFinite(b.health.health)&&b.health.health>=0&&b.health.health<=b.health.healthMax&&[ration,flask].every(i=>Number.isSafeInteger(b.inventory[i])&&b.inventory[i]>=0);}catch{return false;}},
 plan:(q,bytes)=>q.source===rest?restPlan(q,bytes):starterDescriptor(q.source)?itemPlan(q,bytes):null};
const run=(kind,extra={})=>{const x=gameplayTransition(raw,{kind,...extra},host);if(Object.hasOwn(x,'next'))raw=x.next;return x.result;};
const act=(q,kind='commit')=>run(kind,{request:q});
const req=(source,sourceRevision,attemptId,expectedRevision)=>({actorId,source,sourceRevision,attemptId,expectedRevision,evidence:'controlled-AU2'});
const state=()=>JSON.parse(JSON.parse(raw).state);
eq(run('initialize').ok,true);
const r0=req(rest,'h0','rest-too-hungry',0),a=req(ration,'i0','eat',0),b=req(flask,'i1','drink',1),c=req(rest,'h0','recover',2),d=req(rest,'h1','recover-again',3);
let saved=raw;eq(act(r0).reason,'owner-denied');eq(raw,saved);eq(writes,0);
eq(act(a).ok,true);eq(state().survival.food,25100);eq(state().survival.water,100);eq(state().inventory[ration],1);eq(state().health.health,65.5);eq(state().survival.revision,1);
saved=raw;eq(act(req(flask,'i0','stale-source',1)).reason,'owner-denied');eq(raw,saved);eq(act(req(flask,'i1','stale-aggregate',0)).reason,'stale-revision');eq(raw,saved);
eq(act(b).ok,true);eq(state().survival.water,25100);eq(state().inventory[flask],0);eq(state().survival.revision,2);
eq(act(c).ok,true);eq(state().health.health,85.5);eq(state().survival.revision,2);eq(state().inventory[ration],1);eq(state().inventoryRevision,'i2');
eq(act(d).ok,true);eq(state().health.health,100);eq(state().health.healthRevision,'h2');eq(state().inventoryRevision,'i2');eq(writes,4);
saved=raw;raw=String(raw);for(const q of [a,b,c,d]){eq(act(q,'recover').replayed,true);eq(act(q).replayed,true);eq(raw,saved);}eq(writes,4);
eq(act(req(rest,'h2','full-health',4)).reason,'owner-denied');eq(act(req(flask,'i2','empty-flask',4)).reason,'owner-denied');eq(raw,saved);
eq(act({...a,evidence:'changed'}).reason,'attempt-conflict');eq(raw,saved);
const page=run('receiptPage',{actorId,afterRevision:0,limit:64});eq(page.ok,true);eq(page.receipts.length,4);eq(page.highWater,4);eq(page.receipts.map(r=>JSON.parse(r.outcome).kind).join(','),'survival-item-consumption,survival-item-consumption,ordinary-rest,ordinary-rest');
mode='creative';eq(act(c,'recover').reason,'context');eq(raw,saved);eq(writes,4);
console.log('AU2 mixed owner settlement assertions:',checks);
