import {openCanonicalRosterRuntime} from '../src/age-of-integration/canonical-roster-runtime.mjs';
import {simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
let transportFault=null,writeCount=0;const records=new Map(),micro=fn=>Promise.resolve().then(fn);
const indexedDB={open(){const req={};micro(()=>{req.result={close(){},transaction(store,mode){const draft=new Map(records);let pending=0,aborted=false;const tx={durability:'strict',abort(){if(!aborted){aborted=true;micro(()=>tx.onabort());}},objectStore(){const schedule=fn=>{const r={};pending++;micro(()=>{if(aborted)return;r.result=fn();r.onsuccess();if(--pending===0&&!aborted)micro(()=>{if(aborted||pending)return;if(mode==='readwrite'&&transportFault==='before'){transportFault=null;tx.onabort();return;}if(mode==='readwrite'){records.clear();for(const [k,v] of draft)records.set(k,v);if(transportFault==='after'){transportFault=null;tx.onabort();return;}}tx.oncomplete();});});return r;};return {get:k=>schedule(()=>draft.get(k)),getAllKeys:(range,count)=>schedule(()=>[...draft.keys()].filter(k=>k>=range.lower&&k<range.upper).sort().slice(0,count)),put(v,k){writeCount++;draft.set(k,v);}};}};return tx;}};req.onsuccess();});return req;}};

const held=new Set(),locks={async request(name,o,fn){if(held.has(name))return fn(null);held.add(name);try{return await fn({name,mode:'exclusive'});}finally{held.delete(name);}}};




let scope={worldId:'w',profileId:'p',generation:'a'};const actorId='player';
let cleanupFault=false,writers=true,observation,worldRevision=1,lost=false,failDraw=false,clock=0,authorized=true;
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
const gl={VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,STATIC_DRAW:6,DYNAMIC_DRAW:7,FLOAT:8,TRIANGLES:9,isContextLost:()=>lost,createShader:alloc,shaderSource(){},compileShader(){},getShaderParameter:()=>true,deleteShader(){},createProgram:alloc,attachShader(){},linkProgram(){},getProgramParameter:()=>true,deleteProgram:p=>{if(cleanupFault)throw Error('injected cleanup exception');deleted.push(p);},getUniformLocation:(p,n)=>n,createVertexArray:alloc,createBuffer:alloc,bindVertexArray(){},bindBuffer(){},bufferData:(target,data,usage)=>uploads.push({data,usage}),enableVertexAttribArray(){},vertexAttribPointer(){},vertexAttribDivisor(){},deleteVertexArray:p=>deleted.push(p),deleteBuffer:p=>deleted.push(p),useProgram:p=>programs.push(p),uniform3fv(){},uniform1f(){},bufferSubData:(t,o,data,start,count)=>instances.push([...data.slice(start,start+count)]),drawArraysInstanced:(mode,start,count,n)=>{if(failDraw)throw Error('test draw failure');draws.push({count,n});}};


const req=(source,i,revision,evidence='')=>({actorId,source,sourceRevision:'r'+i,attemptId:'a'+i,expectedRevision:revision,evidence});
async function frame(runtime,i,tick,observer,gap=10){const s=await runtime.inspect();observation={...scope,actorId,sourceRevision:'r'+i,attemptId:'a'+i,mode:'survival',frameId:'f'+i,rosterChecksum:JSON.parse(JSON.parse(JSON.parse(s.raw).state).roster).checksum,worldRevision,observer,...(tick===null?{}:{cadence:{tick,minTickGap:gap}})};return req('mob:residency-checkpoint',i,s.revision,JSON.stringify(observation));}
async function init(runtime){eq((await runtime.activateLineage({expectedRevision:0})).ok,true);eq((await runtime.initialize()).ok,true);eq((await runtime.commit(req('mob:adopt-legacy-roster',0,0))).ok,true);eq((await runtime.commit(req('mob:simulation-policy',1,1,simulationPolicyEvidence(policy)))).ok,true);}

let runtime=await openCanonicalRosterRuntime(config('a'));await init(runtime);
clock=100;const first=await frame(runtime,2,100,[25,1,1]);
const before=await runtime.inspect();transportFault='after';eq((await runtime.commit(first)).reason,'commit-unresolved');eq(runtime.isCurrent(),false);eq(held.size,0);
const stored=records.get(JSON.stringify(['w','p','a']));eq(JSON.parse(stored).revision,before.revision+1);eq(JSON.parse(stored).receipts.at(-1).request,first);
runtime=await openCanonicalRosterRuntime(config('a'));const writes=writeCount;
const recovered=await runtime.recoverCommit(first);eq(recovered.ok,true);eq(recovered.replayed,true);eq(recovered.receipt,JSON.parse(stored).receipts.at(-1));eq(writeCount,writes);eq((await runtime.inspect()).raw,stored);
eq((await runtime.recoverCommit({...first,evidence:first.evidence+' '})).reason,'attempt-conflict');eq((await runtime.recoverCommit({...first,actorId:'intruder'})).reason,'runtime-route');eq((await runtime.recoverCommit({...first,source:'mob:starter-lethal-hit'})).reason,'runtime-route');eq(writeCount,writes);
clock=110;const second=await frame(runtime,3,110,[0,1,1]);transportFault='before';eq((await runtime.commit(second)).reason,'commit-unresolved');eq(held.size,0);eq(records.get(JSON.stringify(['w','p','a'])),stored);
runtime=await openCanonicalRosterRuntime(config('a'));const beforeRead=writeCount;eq((await runtime.recoverCommit(second)).reason,'not-committed');eq(writeCount,beforeRead);eq((await runtime.inspect()).raw,stored);
// A new explicit caller decision, not automatic retry, may submit fresh input.
clock=120;const fresh=await frame(runtime,4,120,[0,1,1]);eq((await runtime.commit(fresh)).ok,true);const settled=await runtime.inspect();eq(settled.revision,before.revision+2);
eq(await runtime.refresh(),true);eq(runtime.render(camera).actors,1);
cleanupFault=true;const c=runtime.close();eq(runtime.close()===c,true);eq(runtime.render(camera).actors,0);eq((await c).reason,'renderer-dispose');eq(held.size,0);eq(runtime.isCurrent(),false);eq(records.get(JSON.stringify(['w','p','a'])),settled.raw);cleanupFault=false;
runtime=await openCanonicalRosterRuntime(config('a'));eq((await runtime.inspect()).raw,settled.raw);eq((await runtime.recoverCommit(fresh)).ok,true);eq(await runtime.refresh(),true);eq(runtime.render(camera).actors,1);eq((await runtime.close()).ok,true);eq(held.size,0);
console.log('S54 runtime response recovery assertions',n);
