import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveSegmentedWorld} from '../src/age-of-integration/exclusive-segmented-world.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE,BATCH_SOURCE} from '../src/age-of-integration/canonical-owned-input.mjs';
import {CompanionManager} from '../src/age-of-integration/continuity-companion.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1800));};
 const scope={worldId:'s94-animal-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='2ad36ed30fcc83a5e610a3db0717c6792a390374',species=['horse','glownewt'];
 const world={revision:()=>1,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:p=>({hazard:false,biome:p[0]>8?'meadow':'cave',light:p[0]>8?.8:.25,dayPhase:'night',objects:[],climbable:false}),medium:()=> 'air'};
 const seed=new MobEngine(world,94),horse=seed.spawn('horse',[10,1,0]),horse2=seed.spawn('horse',[11.6,1,0]),pet=seed.spawn('glownewt',[0,1,0]);
 const manager=new CompanionManager(seed,world,null),player={id:actorId,position:[0,1,0],height:1.72,alive:true};
 eq(manager.befriend(pet,player),true);eq(manager.hurt(pet,1000),true);eq(seed.get(pet).state,'downed');eq(manager.checkpoint().slots[0].rescueDelay,1);
 const roster=serializeRoster({engine:seed,companions:manager,animals:{checkpoint:()=>[]}});seed.dispose();
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,protected:7});
 const policy={maxCheckpoints:16,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};let observed,batch,w,rev=0,seq=0,submissions=0,mode='survival',permit=true,ms=0;
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>roster,verifyLegacy:()=>true,readAttack:()=>null,verifyAttack:()=>false,verifyNatural:()=>false,readInventory:()=>null,replaceInventory:()=>null});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode,active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:()=>true,routes:[{source:'fixture:ordinary',plan:(q,r)=>({claim:'ordinary:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),ordinary:q.attemptId}),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>permit===true,authorizeOwnedBootstrap:()=>true,verifyMount:v=>v.owner===actorId&&v.id===horse,verifyExternalMount:v=>v.owner===actorId&&v.id===horse,readInventory:()=>null,replaceInventory:()=>null,verifyTerminal:()=>false,readBatch:()=>batch,verifyBatch:()=>true});
 };
 const open=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});
 const q=(source,attemptId,evidence='')=>({actorId,source,attemptId,sourceRevision:'initial',expectedRevision:rev,evidence});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 async function commit(request){const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;}
 function request(action,position,args=[],dt=0){observed={scope,actorId,attemptId:'a'+rev+'-'+action,sourceRevision:'initial',sourceCommit,worldRevision:1,sequence:seq+1,position,height:1.72,activeMs:ms,action,args,dt,regions:[]};return q(OWNED_SOURCE,observed.attemptId,JSON.stringify(observed));}
 async function act(action,position,args=[],dt=0){if(dt)ms+=Math.round(dt*1000);const req=request(action,position,args,dt),receipt=await commit(req);seq++;return {req,receipt,out:JSON.parse(receipt.outcome)};}
 async function denied(req,reason){const before=await snap();const r=await w.transactions.commit(req);eq(r.reason,reason);eq((await snap()).raw,before.raw);}
 function restored(s){return restoreOwnedManagers({scope,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>JSON.stringify(sc)===JSON.stringify(scope)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:()=>false});}
 try{
 w=await open();eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy',simulationPolicyEvidence(policy)));
 await denied(request('interact',[0,1,0]),'owner-denied');
 for(let i=0;i<10;i++)await act('frame',[0,1,0],[],.1);
 const downed=await snap();await w.close();w=await open();eq((await snap()).raw,downed.raw);
 const d=restored(state(downed));try{eq(d.engine.get(pet).state,'downed');eq(d.companions.privateCheckpoint().deadlines[0][1],1);}finally{d.engine.dispose();}
 await denied(request('rescue',[20,1,0],[pet]),'owner-denied');
 await act('frame',[0,1,0],[],.1);const rescue=await act('interact',[0,1,0]);eq(rescue.out.result,{id:pet,action:'rescue'});
 const afterRescue=await snap(),dr=restored(state(afterRescue));try{eq(dr.engine.get(pet).state,'idle');eq(dr.engine.get(pet).health,9);eq(dr.companions.slots()[0].mode,'follow');eq(dr.companions.privateCheckpoint().deadlines[0][2]>dr.companions.privateCheckpoint().time,true);}finally{dr.engine.dispose();}
 await denied(request('rescue',[0,1,0],[pet]),'owner-denied');
 // Creative context is denied by original survival-only GI2 host.
 const creativeRequest=request('breed-nearby',[10.8,1,0]);mode='creative';eq((await w.transactions.commit(creativeRequest)).reason,'context');mode='survival';eq((await snap()).raw,afterRescue.raw);
 permit=false;await denied(request('breed-nearby',[10.8,1,0]),'owner-denied');permit=true;
 const bred=await act('breed-nearby',[10.8,1,0]);eq(bred.out.result.action,'breed');eq(new Set(bred.out.result.parents).size,2);const child=bred.out.result.child;
 const final=await snap();await w.close();w=await open();eq((await snap()).raw,final.raw);eq((await w.transactions.recover(bred.req)).receipt,bred.receipt);eq((await w.transactions.recover(rescue.req)).receipt,rescue.receipt);
 const f=state(final),m=restored(f);try{eq(m.engine.get(child).juvenile,true);eq(m.engine.get(child).species.id,'horse');eq(m.animals.privateCheckpoint().parents.length,2);eq(m.animals.privateCheckpoint().parents.every(p=>p[1]===m.animals.privateCheckpoint().time+18),true);eq(m.engine.get(pet).health,9);eq(m.companions.slots()[0].id,pet);}finally{m.engine.dispose();}
 await denied(request('breed-nearby',[10.8,1,0]),'owner-denied');eq((await snap()).raw,final.raw);eq(f.protected,7);
 return {assertions:n,canonicalRevision:rev,sequence:seq,rescueReceipts:1,breedReceipts:1,parentCooldowns:2,juvenile:child,actualReopens:2,creativeSurvivalRouteDenied:true,unauthorizedBreedDenied:true,canonicalBytesUnchanged:true,productionActivation:false};

 }finally{await w?.close();}
}
