import {openCanonicalRosterRuntime} from '../src/age-of-integration/canonical-roster-runtime.mjs';
import {createCanonicalDurableStarterCombat} from '../src/age-of-integration/canonical-durable-starter-combat.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const records=new Map(),micro=fn=>Promise.resolve().then(fn);
const indexedDB={open(){const req={};micro(()=>{req.result={close(){},transaction(store,mode){const draft=new Map(records);let pending=0,aborted=false;const tx={durability:'strict',abort(){if(!aborted){aborted=true;micro(()=>tx.onabort());}},objectStore(){const schedule=fn=>{const r={};pending++;micro(()=>{if(aborted)return;r.result=fn();r.onsuccess();if(--pending===0&&!aborted)micro(()=>{if(aborted||pending)return;if(mode==='readwrite'){records.clear();for(const [k,v] of draft)records.set(k,v);}tx.oncomplete();});});return r;};return {get:k=>schedule(()=>draft.get(k)),getAllKeys:(range,count)=>schedule(()=>[...draft.keys()].filter(k=>k>=range.lower&&k<range.upper).sort().slice(0,count)),put(v,k){draft.set(k,v);}};}};return tx;}};req.onsuccess();});return req;}};

const held=new Set(),locks={async request(name,o,fn){if(held.has(name))return fn(null);held.add(name);try{return await fn({name,mode:'exclusive'});}finally{held.delete(name);}}};



let scope={worldId:'w',profileId:'p',generation:'a'};const actorId='player';
let writers=true,observation,worldRevision=1,lost=false,failDraw=false,clock=0,authorized=true;
const terrain={volume:p=>p[1]<1?'solid':'clear',grounded:()=>true,residentAt:()=>true,revision:()=>worldRevision,lineOfSight:()=>true,environment:()=>({hazard:false})};
const engine=new MobEngine(terrain,1),g=engine.spawn('goblin',[1,1,1]),z=engine.spawn('zombie',[25,1,1],{dormant:true});
const legacy=serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});engine.dispose();
const policy={maxCheckpoints:3,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};
function config(generation,profileId='p',gap=10){
 scope={worldId:'w',profileId,generation};const s=scope;
 const ports={base:{scope:s,initialState:JSON.stringify({roster:null,protected:7}),readContext:()=>({...s,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>writers,verifyAllWriters:()=>writers,routes:[{source:'other:write',plan(q,r){return {claim:'other:'+q.attemptId,state:r,outcome:'{}'}}}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,headroom:()=>true,route:()=>null},divinity:{authorize:()=>true,headroom:()=>true,owner:{}},lineage:{keyRange:{bound:(lower,upper)=>({lower,upper})},authorize:()=>authorized}};
 return {locks,indexedDB,gl,ports,actorId,combat:{world:terrain,readLegacy:()=>legacy,verifyLegacy:()=>true,verifyNatural:()=>true,readInventory:()=>null,replaceInventory:()=>null},attack:{readInput:()=>null,verifyInput:()=>false,makeBookkeeping:()=>null,authorizeReserve:()=>false,authorizeCancel:()=>false},motion:{read:()=>observation,verify:()=>true},residency:{read:()=>observation,verify:()=>true},policy,authorizePolicy:()=>true,minTickGap:gap,verifyClock:c=>c.tick===clock};
}
const camera={eye:[0,1,0],forward:[1,0,0],right:[0,0,1],up:[0,1,0],aspect:2,light:[1,1,1],fog:[.3,.3,.3],time:0,restoreProgram:{external:true}};
let serial=0,draws=[],uploads=[],deleted=[],programs=[],instances=[];
const alloc=()=>({serial:++serial});
const gl={VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,STATIC_DRAW:6,DYNAMIC_DRAW:7,FLOAT:8,TRIANGLES:9,isContextLost:()=>lost,createShader:alloc,shaderSource(){},compileShader(){},getShaderParameter:()=>true,deleteShader(){},createProgram:alloc,attachShader(){},linkProgram(){},getProgramParameter:()=>true,deleteProgram:p=>deleted.push(p),getUniformLocation:(p,n)=>n,createVertexArray:alloc,createBuffer:alloc,bindVertexArray(){},bindBuffer(){},bufferData:(target,data,usage)=>uploads.push({data,usage}),enableVertexAttribArray(){},vertexAttribPointer(){},vertexAttribDivisor(){},deleteVertexArray:p=>deleted.push(p),deleteBuffer:p=>deleted.push(p),useProgram:p=>programs.push(p),uniform3fv(){},uniform1f(){},bufferSubData:(t,o,data,start,count)=>instances.push([...data.slice(start,start+count)]),drawArraysInstanced:(mode,start,count,n)=>{if(failDraw)throw Error('test draw failure');draws.push({count,n});}};


const req=(source,i,revision,evidence='')=>({actorId,source,sourceRevision:'r'+i,attemptId:'a'+i,expectedRevision:revision,evidence});
async function frame(runtime,i,tick,observer,gap=10){const s=await runtime.inspect();observation={...scope,actorId,sourceRevision:'r'+i,attemptId:'a'+i,mode:'survival',frameId:'f'+i,rosterChecksum:JSON.parse(JSON.parse(JSON.parse(s.raw).state).roster).checksum,worldRevision,observer,...(tick===null?{}:{cadence:{tick,minTickGap:gap}})};return req('mob:residency-checkpoint',i,s.revision,JSON.stringify(observation));}
async function init(runtime){eq((await runtime.activateLineage({expectedRevision:0})).ok,true);eq((await runtime.initialize()).ok,true);eq((await runtime.commit(req('mob:adopt-legacy-roster',0,0))).ok,true);eq((await runtime.commit(req('mob:simulation-policy',1,1,simulationPolicyEvidence(policy)))).ok,true);}
let a=await openCanonicalRosterRuntime(config('a'));await init(a);
clock=100;const first=await frame(a,2,100,[25,1,1]);eq((await a.commit(first)).ok,true);
const prior=await a.inspect();await a.close();eq(held.size,0);
let b=await openCanonicalRosterRuntime(config('b'));authorized=false;eq((await b.activateLineage({previousGeneration:'a',expectedRevision:prior.revision})).reason,'lineage-denied');authorized=true;
eq((await b.activateLineage({previousGeneration:'a',expectedRevision:prior.revision})).ok,true);
const carried=await b.inspect();eq(JSON.parse(carried.raw).receipts,JSON.parse(prior.raw).receipts);eq(JSON.parse(carried.raw).state,JSON.parse(prior.raw).state);eq(records.get(JSON.stringify(['w','p','a'])),prior.raw);
clock=109;eq((await b.commit(await frame(b,3,109,[0,1,1]))).reason,'commit-guard-denied');
clock=110;eq((await b.commit(await frame(b,4,110,[0,1,1]))).ok,true);
eq((await b.commit(first)).replayed,true);const settled=await b.inspect();
eq(await b.refresh(),true);failDraw=true;eq(b.render(camera).actors,0);eq(b.isCurrent(),false);eq((await b.close()).ok,true);eq(held.size,0);failDraw=false;
b=await openCanonicalRosterRuntime(config('b'));eq((await b.inspect()).raw,settled.raw);eq(await b.refresh(),true);lost=true;eq(b.render(camera).actors,0);eq(b.isCurrent(),false);await b.close();eq(held.size,0);lost=false;
b=await openCanonicalRosterRuntime(config('b'));clock=120;const pending=await frame(b,5,120,[25,1,1]);const op=b.commit(pending),close=b.close();eq(b.render(camera).actors,0);eq((await op).ok,false);eq((await close).ok,true);eq(held.size,0);eq(records.get(JSON.stringify(['w','p','b'])),settled.raw);
// Construct a real clockless predecessor through the unchanged S49 policy and GI2.
const c=config('a','clockless');const capture=createCanonicalDurableStarterCombat({ports:c.ports,actorId,combat:c.combat,...c.attack});
const oldPorts=composeDurableSimulationPolicy({ports:capture.ports,world:terrain,readResidency:c.residency.read,verifyResidency:c.residency.verify,policy,authorizePolicy:()=>true});
const old=await openExclusiveGameplayWorld({locks,indexedDB,ports:oldPorts});capture.attach(old);
const tx=old.transactions;const shim={activateLineage:d=>tx.activateLineage(d),initialize:()=>tx.initialize(),commit:q=>tx.commit(q),inspect:()=>tx.snapshot()};
await init(shim);const historic=await frame(shim,6,null,[25,1,1]);eq((await tx.commit(historic)).ok,true);const frozen=await tx.snapshot();await old.close();
let next=await openCanonicalRosterRuntime(config('b','clockless'));eq((await next.activateLineage({previousGeneration:'a',expectedRevision:frozen.revision})).ok,true);const preserved=await next.inspect();eq(JSON.parse(preserved.raw).receipts,JSON.parse(frozen.raw).receipts);
clock=200;eq((await next.commit(await frame(next,7,200,[0,1,1]))).reason,'commit-guard-denied');eq((await next.inspect()).raw,preserved.raw);eq((await next.commit(historic)).replayed,true);eq((await next.commit(req('other:write',8,preserved.revision))).ok,true);
await next.close();eq(held.size,0);
console.log('S53 runtime lineage fault assertions',n);
