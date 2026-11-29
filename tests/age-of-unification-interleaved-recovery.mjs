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
let checks=0;const eq=(a,b)=>{checks++;if(!Object.is(a,b))throw Error(JSON.stringify({check:checks,a,b}));};
const scope={worldId:'world',profileId:'profile',generation:'g'},actorId='player',item=MENDERS_SIGIL.id,rest='rest:controlled';
const policy={version:1,revision:'p1',maxRecovery:20,minActiveMs:5000,minFood:1000,minWater:1000};
function fixture(health,max,units){
 let raw,mode='survival',acquisition=true,inCombat=false,partial=false,writes=0;
 const initial={survival:createSurvivalState('s'),health:{health,healthMax:max,healthRevision:'h0'},units,inventoryRevision:'i0'};
 const read=(bytes,a)=>a===actorId?JSON.parse(bytes):null;
 const context=(q,b)=>({worldId:scope.worldId,profileId:scope.profileId,actorId,sessionId:b.survival.sessionId,attemptId:q.attemptId,sourceId:q.source,sourceRevision:q.sourceRevision,expectedRevision:b.survival.revision,active:true,visible:true,creative:false,environmentKnown:true,cancelled:false,interrupted:false,replayStatus:'unused',ownerDecision:'eligible',activeMs:10000,lastCommitActiveMs:null,cooldownMs:0,...b.health,policyRevision:'p1',maxRecovery:20,completedActiveMs:5000,safeRest:true,inCombat,continuous:true,target:'self',targetActorId:actorId,hostileEngagement:inCombat,magicOwnerDecision:'eligible'});
 const advance=rev=>rev[0]+(Number(rev.slice(1))+1);
 const ordinary=createOrdinaryRestPlan({scope,readState:read,planRecovery,reduceOrdinaryRecovery,validSurvivalState,
  resolveAttempt(q,bytes){const b=read(bytes,q.actorId);if(!b||q.sourceRevision!==b.health.healthRevision)return null;const c=context(q,b);return {generation:'g',claim:'rest:'+q.attemptId,action:{...c,kind:'rest'},host:c,policy};},
  applyRecovery(bytes,d){writes++;const b=JSON.parse(bytes);return JSON.stringify({...b,health:{...b.health,health:d.healthAfter,healthRevision:advance(b.health.healthRevision)}});}});
 const magical=createMagicalRestorationPlan({scope,catalyst:MENDERS_SIGIL,readState:read,reduceMagicalRestoration,
  resolveAttempt(q,bytes){const b=read(bytes,q.actorId);if(!b||q.sourceRevision!==b.inventoryRevision||q.evidence!==b.health.healthRevision)return null;const c=context(q,b);return {generation:'g',sourceRevision:q.sourceRevision,inventoryRevision:b.inventoryRevision,availableUnits:b.units,acquisitionApproved:acquisition,claim:'sigil:'+q.attemptId,context:c,proposal:prepareMendersSigilProposal(b.health,c,true)};},
  applyRestoration(bytes,d){writes++;const b=JSON.parse(bytes);return JSON.stringify({...b,units:b.units-(partial?0:d.units),inventoryRevision:advance(b.inventoryRevision),health:{...b.health,health:d.healthAfter,healthRevision:advance(b.health.healthRevision)}});}});
 const host={scope,readContext:()=>({...scope,actorId,mode,active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify(initial),validateState:bytes=>{try{const b=JSON.parse(bytes);return validSurvivalState(b.survival)&&Number.isFinite(b.health.health)&&b.health.health>=0&&b.health.health<=b.health.healthMax&&Number.isSafeInteger(b.units)&&b.units>=0;}catch{return false;}},plan:(q,b)=>q.source===rest?ordinary(q,b):q.source===item?magical(q,b):null};
 const run=(kind,extra={})=>{const x=gameplayTransition(raw,{kind,...extra},host);if(Object.hasOwn(x,'next'))raw=x.next;return x.result;};
 eq(run('initialize').ok,true);
 return {act:(q,kind='commit')=>run(kind,{request:q}),page:()=>run('receiptPage',{actorId,afterRevision:0,limit:64}),state:()=>JSON.parse(JSON.parse(raw).state),raw:()=>raw,reload:()=>{raw=String(raw);},writes:()=>writes,setAcquisition:v=>{acquisition=v;},setCombat:v=>{inCombat=v;},setPartial:v=>{partial=v;},setMode:v=>{mode=v;}};
}
const request=(source,sourceRevision,attemptId,expectedRevision,evidence)=>({actorId,source,sourceRevision,attemptId,expectedRevision,evidence});
for(const [hp,max] of [[48.5,100],[98.25,150]]){
 const f=fixture(hp,max,2),a=request(rest,'h0','ordinary',0,'h0'),b=request(item,'i0','magic',1,'h1'),c=request(rest,'h2','finish',2,'h2');
 const stale=request(item,'i0','stale-health',1,'h0');
 eq(f.act(a).ok,true);eq(f.state().health.health,hp+20);eq(f.state().units,2);eq(f.state().health.healthRevision,'h1');
 let saved=f.raw();eq(f.act(stale).reason,'owner-denied');eq(f.raw(),saved);eq(f.writes(),1);
 f.setAcquisition(false);eq(f.act(b).reason,'owner-denied');eq(f.raw(),saved);f.setAcquisition(true);
 f.setCombat(true);eq(f.act(b).reason,'owner-denied');eq(f.raw(),saved);f.setCombat(false);
 f.setPartial(true);eq(f.act(b).reason,'owner-denied');eq(f.raw(),saved);eq(f.act(b,'recover').reason,'not-committed');f.setPartial(false);
 eq(f.act(b).ok,true);eq(f.state().health.health,hp+40);eq(f.state().units,1);eq(f.state().inventoryRevision,'i1');eq(f.state().health.healthRevision,'h2');
 eq(f.act(c).ok,true);eq(f.state().health.health,max);eq(f.state().health.healthRevision,'h3');eq(f.state().units,1);eq(f.state().inventoryRevision,'i1');eq(f.state().survival.revision,0);
 saved=f.raw();f.reload();for(const q of [a,b,c]){eq(f.act(q,'recover').replayed,true);eq(f.act(q).replayed,true);eq(f.raw(),saved);}
 eq(f.act(request(item,'i1','full',3,'h3')).reason,'owner-denied');eq(f.raw(),saved);eq(f.writes(),4);
 const page=f.page();eq(page.receipts.length,3);eq(page.receipts.map(r=>JSON.parse(r.outcome).kind).join(','),'ordinary-rest,magical-restoration,ordinary-rest');
 f.setMode('creative');eq(f.act(b,'recover').reason,'context');eq(f.raw(),saved);
}
const dead=fixture(0,100,1);const before=dead.raw();eq(dead.act(request(item,'i0','dead',0,'h0')).reason,'owner-denied');eq(dead.act(request(rest,'h0','dead-rest',0,'h0')).reason,'owner-denied');eq(dead.raw(),before);eq(dead.writes(),0);
console.log('AU3 interleaved ordinary/magical restoration assertions:',checks);
