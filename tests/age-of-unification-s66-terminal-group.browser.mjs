import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveAtomicSegmentedWorld} from '../src/age-of-integration/exclusive-atomic-segmented-world.mjs';
import {terminalGroupEvidence} from '../src/age-of-integration/atomic-terminal-group.mjs';
import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {composeDurableSimulationPolicy,simulationPolicyEvidence} from '../src/age-of-integration/canonical-simulation-policy.mjs';
import {composeCanonicalPrivateContinuity,restoreOwnedManagers,OWNED_SOURCE} from '../src/age-of-integration/canonical-owned-batched.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {known} from '../src/age-of-artifice/lr/loot.mjs';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1600));};
 const scope={worldId:'s66-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player',sourceCommit='bc4ea6c08165b57905e3b8d6a3943208039fb46a',species=['goblin','skeleton'];
 const world={revision:()=>1,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:()=>({hazard:false,biome:'cave',light:.25,dayPhase:'night',objects:[],climbable:false}),medium:()=> 'air'};
 const seed=new MobEngine(world,66),pet=seed.spawn('glownewt',[10,1,1]),goblin=seed.spawn('goblin',[0,1,0]),skeleton=seed.spawn('skeleton',[4,1,0]);
 seed.damage(goblin,seed.get(goblin).health-8);seed.damage(skeleton,seed.get(skeleton).health-8);const mobs=[seed.get(goblin),seed.get(skeleton)];eq(mobs.map(m=>m.health),[8,8]);
 const roster=serializeRoster({engine:seed,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});seed.dispose();
 const inventory={revision:0,stock:Object.fromEntries(known.map(k=>[k,0])),capacity:Object.fromEntries(known.map(k=>[k,100]))};
 const initialState=JSON.stringify({roster:null,simulationContinuity:null,ownedContinuity:null,health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,inventory,protected:7});
 const policy={maxCheckpoints:16,minRevisionGap:1,reserveReceipts:128,reserveBytes:1000000};
 let w,rev=0,observed,permitGroup=true,allowSecond=true,aborts=0,lost=0,attack=new Map(),groupChecks=0;
 const readInventory=r=>JSON.parse(r).inventory,replaceInventory=(r,a,i)=>JSON.stringify({...JSON.parse(r),inventory:i});
 const ports=()=>{
 const starter=createStarterCombatPorts({world,readLegacy:()=>roster,verifyLegacy:()=>true,readAttack:q=>attack.get(q.attemptId),verifyAttack:(e,q)=>q.attemptId!=='kill-2'||allowSecond,verifyNatural:m=>[goblin,skeleton].includes(m.id),readInventory,replaceInventory});
 const base={...starter,base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>JSON.parse(r).protected===7},lease:()=>true,verifyAllWriters:()=>true,routes:[{source:'fixture:ordinary',plan:(q,r)=>({claim:'ordinary:'+q.attemptId,state:JSON.stringify({...JSON.parse(r),ordinary:q.attemptId}),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
 return composeCanonicalPrivateContinuity({ports:composeDurableSimulationPolicy({ports:base,world,readResidency:()=>null,verifyResidency:()=>false,policy,authorizePolicy:()=>true}),world,sourceCommit,species,readFrame:()=>null,verifyFrame:()=>false,authorizeBootstrap:()=>false,readOwned:()=>observed,verifyOwned:()=>true,authorizeOwnedBootstrap:()=>true,verifyMount:()=>false,verifyExternalMount:()=>false,readInventory,replaceInventory,verifyTerminal:()=>false,readBatch:()=>null,verifyBatch:()=>false});
 };
 const open=()=>openExclusiveAtomicSegmentedWorld({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:ports(),authorizeArchive:f=>f.revision===rev&&f.scope.worldId===scope.worldId,authorizeGroup:f=>{groupChecks++;return permitGroup===true?f.scope.worldId===scope.worldId&&f.requests.every(r=>['kill-1','kill-2'].includes(r.attemptId)):permitGroup;}});
 const q=(source,attemptId,sourceRevision='initial',evidence='',expectedRevision=rev)=>({actorId,source,attemptId,sourceRevision,expectedRevision,evidence});
 const snap=async()=>{const x=await w.transactions.snapshot();eq(x.ok,true);eq(x.revision,rev);return x;},state=x=>JSON.parse(JSON.parse(x.raw).state);
 const commit=async request=>{const r=await w.transactions.commit(request);if(!r.ok)throw Error('commit '+JSON.stringify(r));eq(r.replayed,false);rev++;return r.receipt;};
 const blockKey=JSON.stringify(['gi2-receipt-segments-v1',scope.worldId,scope.profileId,scope.generation,0]);
 function witness(request,m,s){attack.set(request.attemptId,{...scope,actorId,attemptId:request.attemptId,sourceRevision:request.sourceRevision,mode:'survival',playerAlive:true,rosterChecksum:JSON.parse(s.roster).checksum,hitId:request.attemptId,eye:[m.position[0]-.8,m.position[1]+m.species.body.height*.58,m.position[2]],forward:[1,0,0],worldRevision:1});}
 async function block(){const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(GAMEPLAY_DB,1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});try{return await new Promise((resolve,reject)=>{const t=db.transaction(GAMEPLAY_STORE,'readonly'),r=t.objectStore(GAMEPLAY_STORE).get(blockKey);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}}
 try{
 w=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await w.transactions.initialize()).ok,true);await commit(q('mob:adopt-legacy-roster','adopt'));await commit(q('mob:simulation-policy','policy','initial',simulationPolicyEvidence(policy)));
 observed={scope,actorId,attemptId:'bond',sourceRevision:'initial',sourceCommit,worldRevision:1,sequence:1,position:[10,1,0],height:1.72,activeMs:0,action:'bond',args:[pet],dt:0,regions:[]};await commit(q(OWNED_SOURCE,'bond','initial',JSON.stringify(observed)));
 while(rev<31)await commit(q('fixture:ordinary','ordinary-'+rev));const original=await snap();await w.close();w=await open();eq((await w.transactions.activateArchive(original.raw)).ok,true);eq((await snap()).raw,original.raw);eq(await block(),undefined);
 const evidence=terminalGroupEvidence('paired-reward',['kill-1','kill-2']),first=q('mob:starter-lethal-hit','kill-1','hit-1',evidence),second=q('mob:starter-lethal-hit','kill-2','hit-2',evidence,rev+1),requests=[first,second];
 witness(first,mobs[0],state(original));const p1=w.host.plan(first,JSON.parse(original.raw).state);eq(!!p1,true);eq(p1.claim,'loot:'+goblin);
 witness(second,mobs[1],JSON.parse(p1.state));const p2=w.host.plan(second,p1.state);eq(!!p2,true);eq(p2.claim,'loot:'+skeleton);
 eq((await w.transactions.recoverTerminalGroup(requests)).reason,'not-committed');
 eq((await w.transactions.commit(first)).reason,'terminal-group-required');
 eq((await w.transactions.commitTerminalGroup([second,first])).reason,'invalid-terminal-group');
 permitGroup={};eq((await w.transactions.commitTerminalGroup(requests)).reason,'terminal-group-authority');permitGroup=true;
 allowSecond=false;const denied=await w.transactions.commitTerminalGroup(requests);eq(denied.ok,false);eq(denied.reason.startsWith('terminal-group-member:'),true);allowSecond=true;
 eq((await snap()).raw,original.raw);eq(await block(),undefined);eq((await w.transactions.recover(first)).reason,'not-committed');
 // Abort after immutable block add. Neither original reward may become visible.
 const add=IDBObjectStore.prototype.add;
 IDBObjectStore.prototype.add=function(...args){const r=add.apply(this,args);if(this.name===GAMEPLAY_STORE&&args[1]===blockKey){aborts++;this.transaction.abort();}return r;};
 try{let failed=false;try{await w.transactions.commitTerminalGroup(requests);}catch{failed=true;}eq(failed,true);}finally{IDBObjectStore.prototype.add=add;}
 eq(aborts,1);eq(await block(),undefined);eq((await snap()).raw,original.raw);
 let receipts;
 try{const r=await w.transactions.commitTerminalGroup(requests);eq(r.ok,true);eq(r.replayed,false);eq(r.atomicPublication,true);receipts=r.receipts;rev+=2;throw Error('lost group acknowledgment');}catch(e){if(e.message!=='lost group acknowledgment')throw e;lost++;}
 const final=await snap(),s=state(final),old=state(original);eq(receipts.map(x=>x.claim),['loot:'+goblin,'loot:'+skeleton]);eq(receipts.map(x=>x.revision),[32,33]);eq(receipts.map(x=>x.outcome),[p1.outcome,p2.outcome]);eq(s,JSON.parse(p2.state));eq(s.inventory.revision,2);eq(s.ownedContinuity[1][4],1);eq(s.health,old.health);
 const expected={...old.inventory.stock};for(const row of receipts)for(const award of JSON.parse(row.outcome).awards)expected[award.itemId]+=award.quantity;eq(s.inventory.stock,expected);
 const d=restoreOwnedManagers({scope,sourceCommit,world,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>JSON.stringify(sc)===JSON.stringify(scope)&&r===s.roster&&JSON.stringify(e)===JSON.stringify(s.simulationContinuity)&&JSON.stringify(o)===JSON.stringify(s.ownedContinuity),verifyMount:()=>false});
 try{eq(d.engine.get(goblin),undefined);eq(d.engine.get(skeleton),undefined);eq(d.companions.slots()[0].id,pet);}finally{d.engine.dispose();}
 eq(JSON.parse(await block()).at(-1),receipts[0]);const status=await w.transactions.archiveStatus();eq(status.segments,1);eq(status.tail,1);eq(status.revision,33);
 await w.close();w=await open();eq((await snap()).raw,final.raw);
 const recovered=await w.transactions.recoverTerminalGroup(requests);eq(recovered.ok,true);eq(recovered.replayed,true);eq(recovered.receipts,receipts);eq(recovered.atomicPublication,false);
 const repeated=await w.transactions.commitTerminalGroup(requests);eq(repeated.receipts,receipts);eq(repeated.replayed,true);eq((await snap()).raw,final.raw);
 for(let i=0;i<2;i++)eq((await w.transactions.recover(requests[i])).receipt,receipts[i]);
 const altered=[first,{...second,sourceRevision:'forged'}];eq((await w.transactions.recoverTerminalGroup(altered)).reason,'terminal-group-conflict');eq((await snap()).raw,final.raw);
 return {assertions:n,originalRewards:2,actualAtomicGroups:1,actualAborts:aborts,lostAcks:lost,distinctClaims:2,archivedReceipts:1,tailReceipts:1,earlyMemberDenied:true,originalReceiptRecovered:true,revision:rev,storedChars:status.storedChars,groupChecks};
 }finally{await w?.close();}
}
