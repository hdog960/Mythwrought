import {openCanonicalRosterRuntime} from '../src/age-of-integration/canonical-roster-runtime.mjs';
import {simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {meshes} from '../mob-preview/models.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const records=new Map(),micro=fn=>Promise.resolve().then(fn);
const indexedDB={open(){const req={};micro(()=>{req.result={close(){},transaction(store,mode){const draft=new Map(records);let pending=0,aborted=false;const tx={durability:'strict',abort(){if(!aborted){aborted=true;micro(()=>tx.onabort());}},objectStore(){const schedule=fn=>{const r={};pending++;micro(()=>{if(aborted)return;r.result=fn();r.onsuccess();if(--pending===0&&!aborted)micro(()=>{if(aborted||pending)return;if(mode==='readwrite'){records.clear();for(const [k,v] of draft)records.set(k,v);}tx.oncomplete();});});return r;};return {get:k=>schedule(()=>draft.get(k)),getAllKeys:(range,count)=>schedule(()=>[...draft.keys()].filter(k=>k>=range.lower&&k<range.upper).sort().slice(0,count)),put(v,k){draft.set(k,v);}};}};return tx;}};req.onsuccess();});return req;}};

const held=new Set(),locks={async request(name,o,fn){if(held.has(name))return fn(null);held.add(name);try{return await fn({name,mode:'exclusive'});}finally{held.delete(name);}}};


const scope={worldId:'w',profileId:'p',generation:'g'},actorId='player';
let writers=true,observation,worldRevision=1,lost=false,failDraw=false,clock=0;
const terrain={volume:p=>p[1]<1?'solid':'clear',grounded:()=>true,residentAt:()=>true,revision:()=>worldRevision,lineOfSight:()=>true,environment:()=>({hazard:false})};
const engine=new MobEngine(terrain,1),g=engine.spawn('goblin',[1,1,1]),z=engine.spawn('zombie',[25,1,1],{dormant:true});
const legacy=serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});engine.dispose();
const policy={maxCheckpoints:4,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};
const ports={base:{scope,initialState:JSON.stringify({roster:null,protected:7}),readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:()=>writers,routes:[],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,headroom:()=>true,route:()=>null},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
const camera={eye:[0,1,0],forward:[1,0,0],right:[0,0,1],up:[0,1,0],aspect:2,light:[1,1,1],fog:[.3,.3,.3],time:0,restoreProgram:{external:true}};
let serial=0,draws=[],uploads=[],deleted=[],programs=[],instances=[];
const alloc=()=>({serial:++serial});
const gl={VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,STATIC_DRAW:6,DYNAMIC_DRAW:7,FLOAT:8,TRIANGLES:9,isContextLost:()=>lost,createShader:alloc,shaderSource(){},compileShader(){},getShaderParameter:()=>true,deleteShader(){},createProgram:alloc,attachShader(){},linkProgram(){},getProgramParameter:()=>true,deleteProgram:p=>deleted.push(p),getUniformLocation:(p,n)=>n,createVertexArray:alloc,createBuffer:alloc,bindVertexArray(){},bindBuffer(){},bufferData:(target,data,usage)=>uploads.push({data,usage}),enableVertexAttribArray(){},vertexAttribPointer(){},vertexAttribDivisor(){},deleteVertexArray:p=>deleted.push(p),deleteBuffer:p=>deleted.push(p),useProgram:p=>programs.push(p),uniform3fv(){},uniform1f(){},bufferSubData:(t,o,data,start,count)=>instances.push([...data.slice(start,start+count)]),drawArraysInstanced:(mode,start,count,n)=>{if(failDraw)throw Error('test draw failure');draws.push({count,n});}};

const config={locks,indexedDB,gl,ports,actorId,combat:{world:terrain,readLegacy:()=>legacy,verifyLegacy:()=>true,verifyNatural:()=>true,readInventory:()=>null,replaceInventory:()=>null},attack:{readInput:()=>null,verifyInput:()=>false,makeBookkeeping:()=>null,authorizeReserve:()=>false,authorizeCancel:()=>false},motion:{read:()=>observation,verify:()=>true},residency:{read:()=>observation,verify:()=>true},policy,authorizePolicy:()=>true,minTickGap:10,verifyClock:c=>c.tick===clock};
let runtime=await openCanonicalRosterRuntime(config);
const req=(source,i,revision,evidence='')=>({actorId,source,sourceRevision:'r'+i,attemptId:'a'+i,expectedRevision:revision,evidence});
eq(Object.hasOwn(runtime,'transactions'),false);eq((await runtime.initialize()).ok,true);eq((await runtime.commit(req('mob:adopt-legacy-roster',0,0))).ok,true);eq((await runtime.commit(req('mob:simulation-policy',1,1,simulationPolicyEvidence(policy)))).ok,true);
eq(await runtime.refresh(),true);eq(runtime.render(camera).actors,1);eq(draws.at(-1),{count:meshes.goblin.length/7,n:1});
eq((await runtime.commit(req('mob:starter-lethal-hit',90,2))).reason,'runtime-route');
async function frame(i,tick,observer,source='mob:residency-checkpoint',gap=10){const s=await runtime.inspect();observation={...scope,actorId,sourceRevision:'r'+i,attemptId:'a'+i,mode:'survival',frameId:'f'+i,rosterChecksum:JSON.parse(JSON.parse(JSON.parse(s.raw).state).roster).checksum,worldRevision,...(source==='mob:residency-checkpoint'?{observer}:{steps:3,headings:[{id:z,direction:[1,0]}]}),cadence:{tick,minTickGap:gap}};return req(source,i,s.revision,JSON.stringify(observation));}
clock=100;const first=await frame(2,100,[25,1,1]);eq((await runtime.commit(first)).ok,true);eq(await runtime.refresh(),true);eq(runtime.render(camera).actors,1);eq(draws.at(-1),{count:meshes.zombie.length/7,n:1});
clock=105;eq((await runtime.commit(await frame(3,105,[0,1,1]))).reason,'commit-guard-denied');
clock=110;eq((await runtime.commit(await frame(4,110,null,'mob:motion-checkpoint'))).ok,true);
eq(await runtime.refresh(),true);eq(runtime.render(camera).actors,1);eq(instances.at(-1)[0]>25,true);
const before=await runtime.inspect();await runtime.close();eq(held.size,0);
runtime=await openCanonicalRosterRuntime({...config,minTickGap:1});clock=111;eq((await runtime.commit(await frame(5,111,[0,1,1],'mob:residency-checkpoint',1))).reason,'commit-guard-denied');eq((await runtime.inspect()).raw,before.raw);await runtime.close();
runtime=await openCanonicalRosterRuntime(config);clock=119;eq((await runtime.commit(await frame(6,119,[0,1,1]))).reason,'commit-guard-denied');
clock=120;eq((await runtime.commit(await frame(7,120,[0,1,1]))).ok,true);eq(await runtime.refresh(),true);eq(runtime.render(camera).actors,1);eq(draws.at(-1),{count:meshes.goblin.length/7,n:1});
clock=130;const next=await frame(8,130,[25,1,1]);const p=runtime.commit(next);eq(runtime.render(camera).actors,0);eq((await runtime.commit(next)).reason,'busy');eq((await p).ok,true);
clock=140;eq((await runtime.commit(await frame(9,140,[0,1,1]))).reason,'commit-guard-denied');
eq((await runtime.commit(first)).replayed,true);eq(await runtime.refresh(),true);writers=false;eq(runtime.render(camera).actors,0);await runtime.close();eq(held.size,0);eq(runtime.stats().disposed,true);
console.log('S52 canonical roster runtime assertions',n);
