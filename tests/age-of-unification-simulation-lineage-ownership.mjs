import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {createCanonicalDurableStarterCombat} from '../src/age-of-integration/canonical-durable-starter-combat.mjs';
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {createCanonicalRosterReadView} from '../src/age-of-integration/canonical-roster-read-view.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {serializeRoster,restoreRoster} from '../src/mobs/roster-persistence.mjs';
import {CompanionManager} from '../src/mobs/companion.mjs';
import {getSpecies} from '../src/mobs/species.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const records=new Map(),micro=fn=>Promise.resolve().then(fn);
const indexedDB={open(){const req={};micro(()=>{req.result={close(){},transaction(store,mode){const draft=new Map(records);let pending=0,aborted=false;const tx={durability:'strict',abort(){if(!aborted){aborted=true;micro(()=>tx.onabort());}},objectStore(){const schedule=fn=>{const r={};pending++;micro(()=>{if(aborted)return;r.result=fn();r.onsuccess();if(--pending===0&&!aborted)micro(()=>{if(aborted||pending)return;if(mode==='readwrite'){records.clear();for(const [k,v] of draft)records.set(k,v);}tx.oncomplete();});});return r;};return {get:k=>schedule(()=>draft.get(k)),getAllKeys:(range,count)=>schedule(()=>[...draft.keys()].filter(k=>k>=range.lower&&k<range.upper).sort().slice(0,count)),put(v,k){draft.set(k,v);}};}};return tx;}};req.onsuccess();});return req;}};

const held=new Set(),locks={async request(name,o,fn){if(held.has(name))return fn(null);held.add(name);try{return await fn({name,mode:'exclusive'});}finally{held.delete(name);}}};
const scope=g=>({worldId:'w',profileId:'p',generation:g}),actorId='player';
let active='a',writers=true,observation,revTerrain=1,authorized=true;
const terrain={volume:p=>p[1]<1?'solid':'clear',grounded:()=>true,residentAt:()=>true,revision:()=>revTerrain,lineOfSight:()=>true,environment:()=>({hazard:false})};
const engine=new MobEngine(terrain,1),g=engine.spawn('goblin',[1,1,1],{dormant:true}),z=engine.spawn('zombie',[25,1,1]),pet=engine.spawn('wolf',[2,1,1]),creative=engine.spawn('goblin',[3,1,1]);
eq(getSpecies('wolf').bonding.eligible,true);
const companions=new CompanionManager(engine,terrain,null);eq(companions.befriend(pet,{id:actorId,position:[2,1,1],alive:true,height:1.72}),true);
const legacy=serializeRoster({engine,companions,animals:{checkpoint:()=>[]},creativeSpawnIds:[creative]});engine.dispose();
const policy={maxCheckpoints:2,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};
async function open(generation,config=policy){
 const s=scope(generation);
 const ports={base:{scope:s,initialState:JSON.stringify({roster:null,protected:7}),readContext:()=>({...s,actorId,mode:'survival',active:active===generation,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>active===generation,verifyAllWriters:()=>writers,routes:[{source:'other:write',plan(q,r){return {claim:'other:'+q.attemptId,state:r,outcome:'{}'}}}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}},lineage:{keyRange:{bound:(lower,upper)=>({lower,upper})},authorize:()=>authorized&&active===generation}};
 const capture=createCanonicalDurableStarterCombat({ports,actorId,readInput:()=>null,verifyInput:()=>false,makeBookkeeping:()=>null,authorizeReserve:()=>false,authorizeCancel:()=>false,combat:{world:terrain,readLegacy:()=>legacy,verifyLegacy:()=>true,verifyNatural:()=>true,readInventory:()=>null,replaceInventory:()=>null}});
 const composed=composeDurableSimulationPolicy({ports:capture.ports,world:terrain,readResidency:()=>observation,verifyResidency:()=>true,policy:config,authorizePolicy:()=>authorized});
 const w=await openExclusiveGameplayWorld({locks,indexedDB,ports:composed});capture.attach(w);
 return {w,view:createCanonicalRosterReadView({world:w,terrain,scope:s,actorId,verifyRetiredWriters:()=>writers})};
}
const a=await open('a'),at=a.w.transactions;eq((await at.activateLineage({expectedRevision:0})).ok,true);eq((await at.initialize()).ok,true);
eq(await a.view.read(),null);
const req=(source,i,revision,evidence='')=>({actorId,source,sourceRevision:'r'+i,attemptId:'a'+i,expectedRevision:revision,evidence});
eq((await at.commit(req('mob:adopt-legacy-roster',0,0))).ok,true);
const admitted=req('mob:simulation-policy',1,1,simulationPolicyEvidence(policy));eq((await at.commit(admitted)).ok,true);
const initial=await a.view.read();eq(initial.entities.map(e=>e.state),['dormant','idle','idle','idle']);eq(initial.companions.slots[0].id,pet);eq(initial.companions.slots[0].owner,actorId);eq(initial.creativeSpawnIds,[creative]);eq(Object.isFrozen(initial.entities[0].position),true);
async function frame(session,generation,i,observer){
 const s=await session.w.transactions.snapshot(),state=JSON.parse(JSON.parse(s.raw).state);
 observation={...scope(generation),actorId,attemptId:'a'+i,sourceRevision:'r'+i,mode:'survival',frameId:'f'+i,rosterChecksum:JSON.parse(state.roster).checksum,worldRevision:revTerrain,observer};
 return req('mob:residency-checkpoint',i,s.revision,JSON.stringify(observation));
}
const first=await frame(a,'a',2,[0,1,1]);eq((await at.commit(first)).ok,true);
const viewA=await a.view.read();eq(viewA.entities.map(e=>e.state),['idle','dormant','idle','idle']);eq(viewA.entities[2],initial.entities[2]);eq(viewA.entities[3],initial.entities[3]);eq(viewA.companions,initial.companions);
const protectedAttempt=await frame(a,'a',3,[25,1,1]);eq((await at.commit(protectedAttempt)).ok,false);eq(await a.view.read(),viewA);
const before=await at.snapshot();await a.w.close();eq(await a.view.read(),null);active='b';
let b=await open('b',{...policy,maxCheckpoints:3}),bt=b.w.transactions;
authorized=false;eq((await bt.activateLineage({previousGeneration:'a',expectedRevision:before.revision})).reason,'lineage-denied');authorized=true;
eq((await bt.activateLineage({previousGeneration:'a',expectedRevision:before.revision})).ok,true);const carried=await bt.snapshot();eq(JSON.parse(carried.raw).state,JSON.parse(before.raw).state);eq(JSON.parse(carried.raw).receipts,JSON.parse(before.raw).receipts);eq(records.get(JSON.stringify(['w','p','a'])),before.raw);
eq((await bt.commit(first)).replayed,true);eq((await bt.commit(admitted)).replayed,true);
eq((await bt.commit(await frame(b,'b',4,[8,1,1]))).reason,'commit-guard-denied');
eq((await bt.commit(req('other:write',5,carried.revision))).ok,true);
await b.w.close();b=await open('b');bt=b.w.transactions;
eq((await bt.commit(await frame(b,'b',6,[8,1,1]))).ok,true);const viewB=await b.view.read();eq(viewB.entities.map(e=>e.state),['idle','idle','idle','idle']);eq(viewB.companions,viewA.companions);eq(viewB.creativeSpawnIds,[creative]);
eq((await bt.commit(await frame(b,'b',7,[0,1,1]))).reason,'commit-guard-denied');eq(await b.view.read(),viewB);
writers=false;eq(await b.view.read(),null);await b.w.close();eq(held.size,0);
console.log('S50 simulation lineage ownership assertions',n);
