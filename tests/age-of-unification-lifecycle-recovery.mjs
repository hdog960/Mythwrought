// AU2/AU5: ordinary and magical recovery compete for the same health and receipt history.
// Actual owner reducers; controlled host and inventory, never a live acquisition claim.
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createOrdinaryRestPlan} from '../src/age-of-integration/ordinary-rest-settlement.mjs';
import {createMagicalRestorationPlan} from '../src/age-of-integration/magical-restoration-settlement.mjs';
import {createSurvivalState,validSurvivalState} from '../src/age-of-endurance/state.mjs';
import {planRecovery} from '../src/age-of-endurance/actions.mjs';
import {reduceOrdinaryRecovery,reduceMagicalRestoration} from '../src/age-of-endurance/player-health.mjs';
import {MENDERS_SIGIL} from '../src/age-of-arcana/restoration-catalyst.mjs';
import {prepareMendersSigilProposal} from '../src/age-of-arcana/restoration-proposal.mjs';
import {createPlayerHealthLifecyclePlan} from '../src/age-of-integration/player-health-lifecycle.mjs';
let checks=0;const eq=(a,b)=>{checks++;if(!Object.is(a,b))throw Error(JSON.stringify({check:checks,a,b}));};
const scope={worldId:'world',profileId:'profile',generation:'g'},actorId='player',item=MENDERS_SIGIL.id,rest='rest:controlled';
const policy={version:1,revision:'p1',maxRecovery:20,minActiveMs:5000,minFood:1000,minWater:1000};
function fixture(health,max,units){
 let raw,mode='survival',acquisition=true,inCombat=false,partial=false,writes=0,dropClock=false,eventKind='damage',activeMs=1000,amount=10;
 const initial={survival:createSurvivalState('s'),health:{health,healthMax:max,healthRevision:'h0',lastActiveMs:0,cooldownUntilMs:0},units,inventoryRevision:'i0'};
 const read=(bytes,a)=>a===actorId?JSON.parse(bytes):null;
 const context=(q,b)=>({worldId:scope.worldId,profileId:scope.profileId,actorId,sessionId:b.survival.sessionId,attemptId:q.attemptId,sourceId:q.source,sourceRevision:q.sourceRevision,expectedRevision:b.survival.revision,active:true,visible:true,creative:false,environmentKnown:true,cancelled:false,interrupted:false,replayStatus:'unused',ownerDecision:'eligible',activeMs:10000,lastCommitActiveMs:null,cooldownMs:0,...b.health,policyRevision:'p1',maxRecovery:20,completedActiveMs:5000,safeRest:true,inCombat,continuous:true,target:'self',targetActorId:actorId,hostileEngagement:inCombat,magicOwnerDecision:'eligible'});
 const advance=rev=>'health:'+String((Number(rev.split(':').at(-1))||0)+1);
 const ordinary=createOrdinaryRestPlan({scope,readState:read,planRecovery,reduceOrdinaryRecovery,validSurvivalState,
  resolveAttempt(q,bytes){const b=read(bytes,q.actorId);if(!b||q.sourceRevision!==b.health.healthRevision)return null;const c=context(q,b);return {generation:'g',claim:'rest:'+q.attemptId,action:{...c,kind:'rest'},host:c,policy};},
  applyRecovery(bytes,d){writes++;const b=JSON.parse(bytes);return JSON.stringify({...b,health:{...(dropClock?{healthMax:b.health.healthMax}:b.health),health:d.healthAfter,healthRevision:advance(b.health.healthRevision)}});}});
 const magical=createMagicalRestorationPlan({scope,catalyst:MENDERS_SIGIL,readState:read,reduceMagicalRestoration,
  resolveAttempt(q,bytes){const b=read(bytes,q.actorId);if(!b||q.sourceRevision!==b.inventoryRevision||q.evidence!==b.health.healthRevision)return null;const c=context(q,b);return {generation:'g',sourceRevision:q.sourceRevision,inventoryRevision:b.inventoryRevision,availableUnits:b.units,acquisitionApproved:acquisition,claim:'sigil:'+q.attemptId,context:c,proposal:prepareMendersSigilProposal(b.health,c,true)};},
  applyRestoration(bytes,d){writes++;const b=JSON.parse(bytes);return JSON.stringify({...b,units:b.units-(partial?0:d.units),inventoryRevision:advance(b.inventoryRevision),health:{...(dropClock?{healthMax:b.health.healthMax}:b.health),health:d.healthAfter,healthRevision:advance(b.health.healthRevision)}});}});
 const lifecycle=createPlayerHealthLifecyclePlan({scope,resolveEvent:q=>({...scope,actorId,sourceId:q.source,attemptId:q.attemptId,healthRevision:q.sourceRevision,authorized:true,active:true,creative:false,claim:'life:'+q.attemptId,activeMs,kind:eventKind,amount,respawnApproved:true})});
 const host={scope,readContext:()=>({...scope,actorId,mode,active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify(initial),validateState:bytes=>{try{const b=JSON.parse(bytes);return validSurvivalState(b.survival)&&Number.isFinite(b.health.health)&&b.health.health>=0&&b.health.health<=b.health.healthMax&&Number.isSafeInteger(b.units)&&b.units>=0;}catch{return false;}},plan:(q,b)=>q.source===rest?ordinary(q,b):q.source===item?magical(q,b):q.source==='mob:controlled'?lifecycle(q,b):null};
 const run=(kind,extra={})=>{const x=gameplayTransition(raw,{kind,...extra},host);if(Object.hasOwn(x,'next'))raw=x.next;return x.result;};
 eq(run('initialize').ok,true);
 return {act:(q,kind='commit')=>run(kind,{request:q}),page:()=>run('receiptPage',{actorId,afterRevision:0,limit:64}),state:()=>JSON.parse(JSON.parse(raw).state),raw:()=>raw,reload:()=>{raw=String(raw);},writes:()=>writes,setAcquisition:v=>{acquisition=v;},setCombat:v=>{inCombat=v;},setPartial:v=>{partial=v;},setMode:v=>{mode=v;},setDrop:v=>{dropClock=v;},setEvent:(k,t,a)=>{eventKind=k;activeMs=t;amount=a;}};
}
const request=(source,sourceRevision,attemptId,expectedRevision,evidence)=>({actorId,source,sourceRevision,attemptId,expectedRevision,evidence});
const f=fixture(75,100,2),life='mob:controlled';
const hit=request(life,'h0','hit',0,'controlled');
eq(f.act(hit).ok,true);eq(f.state().health.health,65);eq(f.state().health.cooldownUntilMs,1700);
const h=f.state().health.healthRevision,a=request(rest,h,'rest',1,h);let saved=f.raw();
f.setDrop(true);eq(f.act(a).reason,'owner-denied');eq(f.raw(),saved);f.setDrop(false);
eq(f.act(a).ok,true);eq(f.state().health.health,85);eq(f.state().health.lastActiveMs,1000);eq(f.state().health.cooldownUntilMs,1700);
const m=request(item,'i0','magic',2,f.state().health.healthRevision);saved=f.raw();f.setDrop(true);eq(f.act(m).reason,'owner-denied');eq(f.raw(),saved);eq(f.state().units,2);f.setDrop(false);
eq(f.act(m).ok,true);eq(f.state().health.health,100);eq(f.state().units,1);eq(f.state().health.cooldownUntilMs,1700);
const hit2=request(life,f.state().health.healthRevision,'hit2',3,'controlled');f.setEvent('damage',1699,200);eq(f.act(hit2).reason,'owner-denied');f.setEvent('damage',1700,200);eq(f.act(hit2).ok,true);eq(f.state().health.health,0);
eq(f.act(request(rest,f.state().health.healthRevision,'deadrest',4,'x')).reason,'owner-denied');
f.setEvent('revive',1800,0);const revive=request(life,f.state().health.healthRevision,'revive',4,'controlled');eq(f.act(revive).ok,true);eq(f.state().health.health,100);eq(f.state().health.cooldownUntilMs,3800);eq(f.state().units,1);
saved=f.raw();f.reload();for(const q of [hit,a,m,hit2,revive]){eq(f.act(q,'recover').replayed,true);eq(f.raw(),saved);}eq(f.page().receipts.length,5);console.log('AU2 lifecycle plus recovery composition:',checks);
