import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE} from '../src/age-of-integration/canonical-owned-terminal.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {known} from '../src/age-of-artifice/lr/loot.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,2200));};
 const scope={worldId:'s63-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='72712dc8ecb99b474c5809d66988922e37b9bfe0',species=['goblin','skeleton'];
 const world={revision:()=>1,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:()=>({hazard:false,biome:'cave',light:.25,dayPhase:'night',objects:[],climbable:false}),medium:()=> 'air'};
 const seed=new MobEngine(world,63),horse=seed.spawn('horse',[10,1,0]),pet=seed.spawn('glownewt',[10,1,1]),goblin=seed.spawn('goblin',[10,1,1.6]),skeleton=seed.spawn('skeleton',[0,1,0]);
 seed.damage(goblin,29);seed.transition(goblin,'active');seed.damage(skeleton,16);
 const legacy=serializeRoster({engine:seed,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});seed.dispose();
 const inventory={revision:0,stock:Object.fromEntries(known.map(k=>[k,0])),capacity:Object.fromEntries(known.map(k=>[k,100]))};
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:5,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,inventory,protected:7});
 const policy={maxCheckpoints:128,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};let observed,attack,allowTerminal={},allowAttack=true,w,rev=0,seq=0,activeMs=1000,restores=0,steps=0,flights=0,orphanFrames=0,terminal=0,death=0;
 const readInventory=r=>JSON.parse(r).inventory,replaceInventory=(r,a,i)=>JSON.stringify({...JSON.parse(r),inventory:i});
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>legacy,verifyLegacy:()=>true,readAttack:()=>attack,verifyAttack:()=>allowAttack,verifyNatural:m=>m.id===skeleton,readInventory,replaceInventory});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:()=>true,
 routes:[{source:'fixture:noop',plan:()=>null}],
 health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>true,authorizeOwnedBootstrap:()=>true,verifyMount:v=>v.owner===actorId&&v.id===horse,verifyExternalMount:v=>v.owner===actorId&&v.id===horse,readInventory,replaceInventory,verifyTerminal:v=>v.sourceId===pet&&v.deathId===goblin&&v.amount===2?allowTerminal:false});
 };
 const open=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 const q=(source,attemptId,sourceRevision='initial',evidence='')=>({actorId,source,attemptId,sourceRevision,expectedRevision:rev,evidence});
 const commit=async request=>{const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+request.source+' '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;};
 const restore=s=>restoreOwnedManagers({scope,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>JSON.stringify(sc)===JSON.stringify(scope)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:v=>v.owner===actorId&&v.id===horse});
 async function inspect(){const s=state(await snap()),d=restore(s);try{eq(d.engine.checkpoint(),JSON.parse(JSON.parse(s.roster).payload).engine);eq(s.ownedContinuity[1],s.simulationContinuity[1]);if(d.target)eq(d.target.health,s.health.health);restores++;return s;}finally{d.engine.dispose();}}
 async function act(action,args=[],position=[10,1,0],dt=0,expected=true){const prior=await snap(),s=state(prior),attemptId='owned'+rev;observed={scope,actorId,attemptId,sourceRevision:s.health.healthRevision,sourceCommit,worldRevision:1,sequence:seq+1,position,height:1.72,activeMs,action,args,dt,regions:[]};const request=q(OWNED_SOURCE,attemptId,s.health.healthRevision,JSON.stringify(observed));
 if(!expected){eq((await w.transactions.commit(request)).ok,false);eq((await snap()).raw,prior.raw);return null;}
 const receipt=await commit(request);seq++;const out=JSON.parse(receipt.outcome),t=await inspect();steps+=out.steps;
 if(out.reward){terminal++;eq(receipt.claim,'loot:'+goblin);eq(t.inventory.revision,1);for(const k of known)eq(t.inventory.stock[k],out.reward.awards.find(a=>a.itemId===k)?.quantity??0);}
 if(out.health?.down){death++;eq(t.health.health,0);eq(t.ownedContinuity[3][2],[]);eq(t.ownedContinuity[4][3],null);eq(t.ownedContinuity[4][6],[]);}
 if(t.ownedContinuity[4][6].length){flights++;if(t.ownedContinuity[4][6].some(p=>p.source===skeleton)&&!JSON.parse(JSON.parse(t.roster).payload).engine.entities.some(e=>e.id===skeleton))orphanFrames++;}
 eq((await w.transactions.recover(request)).replayed,true);return {out,t};}
 try{w=await open();eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy','initial',simulationPolicyEvidence(policy)));
 await act('tame',[horse]);await act('mount',[horse]);await act('bond',[pet]);
 await act('frame',[],[10,1,0],.034,false);
 const unchanged=await inspect();eq(unchanged.inventory.revision,0);eq(JSON.parse(JSON.parse(unchanged.roster).payload).engine.entities.some(e=>e.id===goblin),true);
 return {assertions:n,truthyAuthorityDenied:true,revision:rev};
 }finally{await w?.close();}
}
