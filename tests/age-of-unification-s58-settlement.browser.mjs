import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreCommittedContinuity,SIMULATION_SOURCE} from '../src/age-of-integration/canonical-private-continuity.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
export async function run(){
 if(!['localhost','127.0.0.1'].includes(location.hostname)||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable loopback required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1000));};
 const scope={worldId:'s58-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='0acc5156e6ae6f4fd0cbf740708b4e6d57cfdbf8',species=['goblin'];
 let revision=1,allWriters=true,frame=null,allow=true,bootstrap=true,breakAfterPlan=false;
 const world={revision:()=>revision,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:()=>({hazard:false,biome:'forest',light:.5,dayPhase:'day'}),medium:()=> 'air'};
 const seed=new MobEngine(world,179);seed.spawn('goblin',[1,1,1]);const legacy=serializeRoster({engine:seed,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});seed.dispose();
 const policy={maxCheckpoints:8,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,protected:7,health:{healthRevision:'initial'},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,counter:0});
 const createPorts=()=>{
  const starter=createStarterCombatPorts({world,readLegacy:()=>legacy,verifyLegacy:()=>true,readAttack:()=>null,verifyAttack:()=>false,verifyNatural:()=>false,readInventory:()=>null,replaceInventory:()=>null});
  const ports={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',writable:true,active:true}),canInitialize:()=>true,validateState:raw=>JSON.parse(raw).protected===7},lease:()=>true,verifyAllWriters:()=>allWriters,
   routes:[{source:'fixture:increment',plan:(q,raw)=>({claim:'increment:'+q.attemptId,state:JSON.stringify({...JSON.parse(raw),counter:JSON.parse(raw).counter+1}),outcome:'{}'})},{source:'fixture:forge',plan:(q,raw)=>({claim:'forge:'+q.attemptId,state:JSON.stringify({...JSON.parse(raw),simulationContinuity:null}),outcome:'{}'})}],
   health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
  const governed=composeDurableSimulationPolicy({ports,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true});
  return composeCanonicalPrivateContinuity({ports:governed,world,sourceCommit,species,readFrame:()=>frame,verifyFrame:(f,q,raw)=>{if(breakAfterPlan&&raw&&q.source===SIMULATION_SOURCE){breakAfterPlan=false;return false;}return allow;},authorizeBootstrap:()=>bootstrap});
 };
 const open=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:createPorts()});
 let a=null,b=null;const q=(source,attemptId,expectedRevision,evidence='')=>({actorId,source,attemptId,sourceRevision:'r'+attemptId,expectedRevision,evidence});
 const setFrame=(seq,rev,attemptId)=>{frame={scope,actorId,attemptId,sourceRevision:'r'+attemptId,sourceCommit,worldRevision:revision,sequence:seq,observer:[0,1,0],regions:[{cx:0,cz:0,section:0,feet:1}],seconds:.5,aiSeconds:.011};return q(SIMULATION_SOURCE,attemptId,rev,JSON.stringify(frame));};
 const read=async w=>{const s=await w.transactions.snapshot();eq(s.ok,true);return s;};
 const state=s=>JSON.parse(JSON.parse(s.raw).state);
 const restores=(s)=>{const x=state(s),z=restoreCommittedContinuity({scope,sourceCommit,world,roster:x.roster,entry:x.simulationContinuity,species,verifyCommitted:(sc,r,e)=>JSON.stringify(sc)===JSON.stringify(scope)&&r===x.roster&&JSON.stringify(e)===JSON.stringify(x.simulationContinuity)});try{return {engine:z.engine.privateCheckpoint(),eco:z.ecology.checkpoint(),ai:z.behavior.checkpoint()};}finally{z.engine.dispose();}};
 try{
  a=await open();eq(a.isCurrent(),true);let denied=false;try{const rival=await open();await rival.close();}catch{denied=true;}eq(denied,true);
  eq((await a.transactions.initialize()).ok,true);
  eq((await a.transactions.commit(q('mob:adopt-legacy-roster','adopt',0))).ok,true);
  const beforePolicy=await read(a);eq((await a.transactions.commit(setFrame(1,1,'no-policy'))).ok,false);eq((await read(a)).raw,beforePolicy.raw);
  eq((await a.transactions.commit(q('mob:simulation-policy','policy',1,simulationPolicyEvidence(policy)))).ok,true);
  const initial=await read(a);bootstrap=false;eq((await a.transactions.commit(setFrame(1,2,'no-bootstrap'))).ok,false);eq((await read(a)).raw,initial.raw);bootstrap=true;
  const first=setFrame(1,2,'first');const reply=await a.transactions.commit(first);eq(reply.ok,true);eq(reply.replayed,false);
  const committed=await read(a),x=state(committed),p=restores(committed);eq(committed.revision,3);eq(p.engine.fraction,.011);eq(p.eco.time,.5);eq(p.eco.engine,p.engine.engine);eq(x.simulationContinuity[1].slice(0,3),[scope.worldId,scope.profileId,scope.generation]);
  eq(JSON.stringify(x.simulationContinuity).includes('"entities"'),false);eq(x.protected,7);
  eq((await a.transactions.commit(first)).replayed,true);eq((await read(a)).raw,committed.raw);
  eq((await a.transactions.commit(q('fixture:forge','forge',3))).ok,false);eq((await read(a)).raw,committed.raw);
  allow=false;eq((await a.transactions.commit(setFrame(2,3,'denied'))).ok,false);allow=true;eq((await read(a)).raw,committed.raw);
  // Force a genuine strict IndexedDB transaction abort at the storage layer:
  // intercept one put on this disposable profile, then abort its transaction.
  const nativePut=IDBObjectStore.prototype.put;let aborted=0;
  IDBObjectStore.prototype.put=function(...args){const request=nativePut.apply(this,args);if(this.name==='profiles'){aborted++;this.transaction.abort();}return request;};
  const abortedRequest=setFrame(2,3,'aborted');let failed=false;try{await a.transactions.commit(abortedRequest);}catch{failed=true;}finally{IDBObjectStore.prototype.put=nativePut;}
  eq(failed,true);eq(aborted,1);eq((await read(a)).raw,committed.raw);eq((await a.transactions.recover(abortedRequest)).ok,false);
  await a.close();eq(a.isCurrent(),false);a=null;
  b=await open();eq((await read(b)).raw,committed.raw);eq(restores(await read(b)),p);eq((await b.transactions.recover(first)).replayed,true);
  eq((await b.transactions.commit(q('fixture:increment','independent',3))).ok,true);const afterIndependent=await read(b);eq(state(afterIndependent).counter,1);eq(state(afterIndependent).simulationContinuity,x.simulationContinuity);
  eq((await b.transactions.commit(setFrame(3,4,'skipped'))).ok,false);eq((await read(b)).raw,afterIndependent.raw);
  const second=setFrame(2,4,'second');eq((await b.transactions.commit(second)).ok,true);const final=await read(b),z=restores(final);eq(z.eco.time,1);eq(z.engine.fraction,.022);eq(z.eco.engine,z.engine.engine);eq(state(final).counter,1);eq(final.revision,5);
  eq((await b.transactions.receiptPage(actorId,0,64)).receipts.length,5);
  let invalid=false;try{restoreCommittedContinuity({scope:{...scope,generation:'wrong'},sourceCommit,world,roster:state(final).roster,entry:state(final).simulationContinuity,species,verifyCommitted:()=>true});}catch{invalid=true;}eq(invalid,true);
  allWriters=false;eq((await b.transactions.commit(setFrame(3,5,'revoked'))).ok,false);await b.close();b=null;allWriters=true;
  return {assertions:n,committedSimulation:2,rollback:aborted,restored:2,finalRevision:final.revision,sidecarBytes:JSON.stringify(state(final).simulationContinuity).length,rosterBytes:state(final).roster.length,scope:'controlled browser owner; original strict IndexedDB and Web Locks'};
 }finally{await Promise.allSettled([a?.close(),b?.close()]);}
}
