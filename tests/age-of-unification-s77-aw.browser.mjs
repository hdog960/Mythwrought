import {createAetherwildsProvider} from '../aw-source/src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../aw-source/src/aetherwilds/composed-world.mjs';
import {diagnoseFoldedPrimary57} from '../aw-source/src/aetherwilds/folded-primary-fiftyseven.mjs';
import {diagnoseFoldedBranch59} from '../aw-source/src/aetherwilds/folded-branches-fiftynine.mjs';
import {diagnoseFoldedDescendant60} from '../aw-source/src/aetherwilds/folded-descendants-sixty.mjs';
import {diagnoseFoldedExpansion61} from '../aw-source/src/aetherwilds/folded-expansion-sixtyone.mjs';
import {diagnoseVertical62} from '../aw-source/src/aetherwilds/folded-vertical-sixtytwo.mjs';
import {certifyStacked62,certifyReturn62,foldedRoutePreview62} from '../aw-source/src/aetherwilds/folded-route-certificates-sixtytwo.mjs';
import {dungeonGraph15} from '../aw-source/src/aetherwilds/dungeon-fifteen.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:3912,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseFoldedPrimary57(w,558,-148,1472,{experimental:true,rotation:1,side:1}).plan;
const bs=['crossing','reservoir'].map((kind,i)=>diagnoseFoldedBranch59(w,p,{experimental:true,kind,maxAttempts:i?1:22}).plan),a=diagnoseFoldedDescendant60(w,p,bs,{experimental:true,kind:'archive',maxAttempts:2}).plan,x=[],v=[];
for(const [kind,maxAttempts] of [['workshop',15],['observatory',18]])x.push(diagnoseFoldedExpansion61(w,p,bs,a,x,{experimental:true,kind,maxAttempts}).plan);
for(const [kind,maxAttempts] of [['council',24],['vault',6],['retreat',1]])v.push(diagnoseVertical62(w,p,bs,a,x,v,{experimental:true,kind,maxAttempts}).plan);
import {diagnoseShortcut63,shortcutOverlay63} from '../aw-source/src/aetherwilds/folded-shortcuts-sixtythree.mjs';
import {buildSeal63,sealedOverlay63,auditFoldedStage63} from '../aw-source/src/aetherwilds/folded-sealing-sixtythree.mjs';
import {supportedStairRoute54} from '../aw-source/src/aetherwilds/vertical-wing-fiftyfour.mjs';
const all=[...bs,a,...x,...v],primary=[0,1,2],open=all.map(q=>q.id),shortcuts=[];
for(const edge of dungeonGraph15(1).edges.filter(e=>e.gate==='return-verified')){const q=diagnoseShortcut63(w,p,bs,a,x,v,shortcuts,{experimental:true,from:edge.from,to:edge.to,maxVisited:60000}).plan;if(!q)throw Error('shortcut setup');shortcuts.push(q);}
const returns=shortcuts.map(q=>q.id);
import {entranceBoundary63} from '../aw-source/src/aetherwilds/folded-entrance-boundary-sixtythree.mjs';
import {foldedController63,foldedCompleteOverlay63} from '../aw-source/src/aetherwilds/folded-complete-controller-sixtythree.mjs';
import {decodeSection55} from '../aw-source/src/aetherwilds/packed-staging-fiftyfive.mjs';
const seal=buildSeal63(w,p,bs,a,x,v,shortcuts,{experimental:true});
import {foldedHostController64,initialFoldedHostProgress64} from '../aw-source/src/aetherwilds/folded-host-controller-sixtyfour.mjs';
import {composeAetherwildsProgression} from '../src/age-of-integration/aetherwilds-canonical-progression.mjs';
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveRecoverableTerrainWorld} from '../src/age-of-integration/exclusive-recoverable-terrain-world.mjs';
import {GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1200));};
 const scope={worldId:'aw-s77-'+crypto.randomUUID(),profileId:'fixture-profile',generation:'g1'},actorId='actor',identity={profileId:scope.profileId,generationId:scope.generation,residencyId:'aw-resident-1',terrainEpoch:4},sourceCommit='8540637a96455919916bc54a32531982a2790ffb',initialProgress=initialFoldedHostProgress64(64),center=q=>({x:q.x+.5,y:q.y,z:q.z+.5}),key=q=>[q.x,q.y,q.z].join(',');
 let allow=true,owner=true,pose=center(p.route[0]),host=null,db=null,controller=null,aborts=0,lost=0,auth=0;
 const base=()=>({base:{scope,initialState:JSON.stringify({inventory:{stock:{clay:3}},health:19}),readContext:()=>({...scope,actorId,mode:'survival',writable:true,active:true}),canInitialize:()=>true,validateState:r=>{const s=JSON.parse(r);return s.health===19&&s.inventory.stock.clay===3;}},lease:()=>owner,verifyAllWriters:()=>owner,routes:[{source:'fixture:ordinary',plan:()=>null}],health:{authorizeReserve:()=>false,authorizeClear:()=>false},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}});
 const make=()=>composeAetherwildsProgression({ports:base(),actorId,siteId:p.id,identity,initialProgress,sourceCommit,readObservation:()=>({identity,dimension:'aetherwilds_v1',siteId:p.id,resident:owner,ownerActive:owner,player:pose}),verifyCommand:()=>{auth++;return allow;}});
 let bridge=make();
 const open=()=>openExclusiveRecoverableTerrainWorld({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:bridge.ports,authorizeArchive:()=>true,authorizeGroup:()=>false,authorizeCarry:()=>false,readTargetRevision:()=>identity.terrainEpoch});
 const sync=async(player)=>{const v=await bridge.inspect(db);if(!v)throw Error('snapshot');host={...identity,dimension:'aetherwilds_v1',siteId:p.id,resident:owner,ownerActive:owner,pending:false,revision:v.revision,lastRequestId:v.record.lastRequestId,player,progress:v.record.progress};return v;};
 try{
 db=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:bridge.ports});eq((await db.transactions.initialize()).ok,true);const raw=(await db.transactions.snapshot()).raw;await db.close();db=await open();eq((await db.transactions.activateArchive(raw)).ok,true);
 await sync(pose);controller=foldedHostController64(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,revision:64,identity,readCanonical:()=>host,authorize:()=>true});eq(!!controller,true);eq(bridge.bind(controller),true);
 let s=controller.snapshot();const g=p.gates[0],j=p.route.findIndex(q=>key(q)===key(g.cells[0])),e={dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,expectedStageRevision:s.stageRevision,kind:'gate',gate:0,from:g.from,to:g.to,start:center(p.route[j-1]),end:center(p.route[j+1])};pose=e.start;await sync(pose);
 const original=(await db.transactions.snapshot()).raw,cmd=controller.prepare(s,e);eq(!!cmd,true);eq(controller.inspect(s),null);eq(controller.snapshot(),s);
 // Deny at real canonical owner, then abort the strict transaction.
 allow={};const denied=await bridge.submit(db,cmd,'denied');eq(denied.ok,false);allow=true;eq((await db.transactions.snapshot()).raw,original);
 const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const r=put.apply(this,args);if(this.name===GAMEPLAY_STORE){aborts++;this.transaction.abort();}return r;};
 let aborted;try{aborted=await bridge.submit(db,cmd,'abort');eq(aborted.reason,'commit-unresolved');}finally{IDBObjectStore.prototype.put=put;}
 eq(aborts,1);eq((await db.transactions.snapshot()).raw,original);const recoveredAbort=await bridge.recover(db,aborted.request);eq(recoveredAbort.status,'not-committed');eq(controller.abort(s,cmd,recoveredAbort.controllerReceipt),true);
 const again=controller.prepare(s,e);eq(!!again,true);
 // Intercept actual completion callback, leaving committed bytes intact.
 const desc=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete'),marked=new WeakSet();if(!desc?.set||!desc.configurable)throw Error('completion interception unavailable');
 IDBObjectStore.prototype.put=function(...args){const r=put.apply(this,args);if(this.name===GAMEPLAY_STORE)marked.add(this.transaction);return r;};
 Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...desc,set(fn){return desc.set.call(this,function(ev){if(marked.has(this)){lost++;this.onabort();}else fn.call(this,ev);});}});
 let unknown;try{unknown=await bridge.submit(db,again,'committed');eq(unknown.reason,'commit-unresolved');}finally{Object.defineProperty(IDBTransaction.prototype,'oncomplete',desc);IDBObjectStore.prototype.put=put;}
 eq(lost,1);eq(controller.snapshot(),s);eq(controller.inspect(s),null);
 await db.close();db=await open();const oldAuth=auth,rec=await bridge.recover(db,unknown.request);eq(rec.status,'committed');eq(auth,oldAuth);
 // The committed destination is a controlled host pose readback, not a live
 // player movement qualification.
 pose=rec.destination;await sync(pose);s=controller.settle(s,again,rec.controllerReceipt);eq(!!s,true);eq(s.revision,65);eq(s.stageRevision,2);
 const packed=controller.inspect(s);eq(!!packed,true);let packedBytes=0,sections=0;for(const section of packed.buffers){packedBytes+=section.data.byteLength;sections++;}eq(packedBytes,80821*6);eq(s.peakBytes<=2097152,true);eq(s.maxSection<=884736,true);
 eq((await db.transactions.snapshot()).revision,1);eq((await db.transactions.recover(unknown.request)).receipt,rec.receipt);eq(controller.close(s),true);eq(controller.inspect(s),null);controller=null;
 // New adapter instance after loss of local controller: durable progression
 // remains inspectable/recoverable without geometry reauthoring or writes.
 await db.close();bridge=make();db=await open();const final=await bridge.inspect(db),againRecovered=await bridge.recover(db,unknown.request);eq(againRecovered.status,'committed');eq(againRecovered.receipt,rec.receipt);eq(final.record.progress,rec.progress);eq(final.revision,1);eq((await db.transactions.snapshot()).revision,1);
 return {assertions:n,actualCommittedGates:1,actualAbort:aborts,actualLostAcknowledgment:lost,actualReopen:true,exactReceipt:true,progressRevision:final.record.progress.revision,stageRevision:final.record.progress.stageRevision,revision:final.revision,packedBytes,sections,peakBytes:s.peakBytes,maxSection:s.maxSection,localStageReleased:true};
 }finally{await db?.close();}
}
