import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {openExclusiveSegmentedWorld} from '../src/age-of-integration/exclusive-segmented-world.mjs';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
export async function run(){
 if(location.hostname!=='127.0.0.1'||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable browser required');
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1200));};
 const scope={worldId:'s65-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='player';
 let w,legacy,rev=0,allow=true,lease=true,aborts=0,lost=0,requests=[],receipts=[];
 const initialState=JSON.stringify({healthPending:null,adventure:{pendingTrade:null},divinityPending:null,value:0,protected:7});
 const ports=()=>({base:{scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>{const s=JSON.parse(r);return s.protected===7&&Number.isSafeInteger(s.value);}},lease:()=>lease,verifyAllWriters:()=>lease,
 routes:[{source:'fixture:step',plan(q,r){const s=JSON.parse(r);return {claim:'step:'+q.evidence,state:JSON.stringify({...s,value:s.value+1}),outcome:JSON.stringify({value:s.value+1,evidence:q.evidence})};}}],
 health:{authorizeReserve:()=>false,authorizeClear:()=>false},adventure:{authorize:()=>true,route:()=>null,headroom:()=>false},divinity:{authorize:()=>false,headroom:()=>false,owner:{}}});
 const openLegacy=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});
 const open=()=>openExclusiveSegmentedWorld({locks:navigator.locks,indexedDB,keyRange:IDBKeyRange,ports:ports(),authorizeArchive:f=>allow===true?f.scope.worldId===scope.worldId&&f.revision===rev:allow});
 const q=(attemptId,evidence)=>({actorId,source:'fixture:step',attemptId,sourceRevision:'source-1',expectedRevision:rev,evidence});
 const snap=async tx=>{const s=await tx.snapshot();eq(s.ok,true);eq(s.revision,rev);return s;};
 async function commit(tx){const request=q('a'+rev,'v'+rev),r=await tx.commit(request);if(!r.ok)throw Error('original commit '+JSON.stringify(r));eq(r.ok,true);eq(r.replayed,false);rev++;requests.push(request);receipts.push(r.receipt);return r;}
 async function rawRecord(key){const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(GAMEPLAY_DB,1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});try{return await new Promise((resolve,reject)=>{const t=db.transaction(GAMEPLAY_STORE,'readonly'),r=t.objectStore(GAMEPLAY_STORE).get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}}
 const activeKey=JSON.stringify([scope.worldId,scope.profileId,scope.generation]),blockKey=i=>JSON.stringify(['gi2-receipt-segments-v1',scope.worldId,scope.profileId,scope.generation,i]);
 try{
 legacy=await openLegacy();eq((await legacy.transactions.initialize()).ok,true);
 for(let i=0;i<63;i++)await commit(legacy.transactions);
 const initial=await snap(legacy.transactions);await legacy.close();legacy=null;
 w=await open();eq((await w.transactions.snapshot()).reason,'archive-not-activated');
 eq((await w.transactions.activateArchive(initial.raw+' ')).reason,'archive-cas');
 allow={};eq((await w.transactions.activateArchive(initial.raw)).reason,'archive-denied');eq(await rawRecord(activeKey),initial.raw);allow=true;
 const adopted=await w.transactions.activateArchive(initial.raw);eq(adopted.ok,true);eq(adopted.segments,1);eq((await snap(w.transactions)).raw,initial.raw);
 const firstBlock=await rawRecord(blockKey(0));eq(JSON.parse(firstBlock),receipts.slice(0,32));eq((await w.transactions.archiveStatus()).tail,31);
 let busy=false;try{const x=await openLegacy();await x.close();}catch{busy=true;}eq(busy,true);
 // Crossing the block boundary must be atomic: abort after adding the new block.
 const add=IDBObjectStore.prototype.add;
 IDBObjectStore.prototype.add=function(...args){const x=add.apply(this,args);if(this.name===GAMEPLAY_STORE&&args[1]===blockKey(1)){aborts++;this.transaction.abort();}return x;};
 try{let failed=false;try{await w.transactions.commit(q('a63','v63'));}catch{failed=true;}eq(failed,true);}finally{IDBObjectStore.prototype.add=add;}
 eq(aborts,1);eq(await rawRecord(blockKey(1)),undefined);eq((await snap(w.transactions)).raw,initial.raw);
 await commit(w.transactions);eq((await w.transactions.archiveStatus()).segments,2);eq(JSON.parse(await rawRecord(blockKey(1))),receipts.slice(32,64));
 for(let i=64;i<130;i++)await commit(w.transactions);
 const before=await snap(w.transactions),a=JSON.parse(before.raw),stats=await w.transactions.archiveStatus();eq(a.receipts,receipts);eq(a.revision,130);eq(stats.segments,4);eq(stats.tail,2);eq(stats.storedChars<=2097152,true);eq(await rawRecord(blockKey(0)),firstBlock);
 // Lost acknowledgment after actual archive commit; recover exact original receipt.
 const last=q('a130','v130');try{const x=await w.transactions.commit(last);eq(x.ok,true);receipts.push(x.receipt);requests.push(last);rev++;throw Error('lost acknowledgment');}catch(e){if(e.message!=='lost acknowledgment')throw e;lost++;}
 const final=await snap(w.transactions);await w.close();w=null;
 legacy=await openLegacy();eq((await legacy.transactions.snapshot()).ok,false);eq((await legacy.transactions.commit(q('legacy','legacy'))).ok,false);await legacy.close();legacy=null;
 w=await open();eq((await snap(w.transactions)).raw,final.raw);
 for(const i of [0,31,32,63,64,95,96,127,130]){const r=await w.transactions.recover(requests[i]);eq(r.ok,true);eq(r.replayed,true);eq(r.receipt,receipts[i]);}
 const duplicate=await w.transactions.commit(q('duplicate','v0'));eq(duplicate.reason,'semantic-duplicate');
 const conflict=await w.transactions.commit({...requests[0],evidence:'changed'});eq(conflict.reason,'attempt-conflict');
 eq((await w.transactions.commit(last)).replayed,true);
 const p=await w.transactions.receiptPage(actorId,29,64);eq(p.receipts,receipts.slice(29,93));eq(p.nextRevision,93);
 eq((await snap(w.transactions)).raw,final.raw);eq(await rawRecord(blockKey(0)),firstBlock);
 // Missing immutable segment denies read and write, not silent history reset.
 await w.close();w=null;
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(GAMEPLAY_DB,1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 const oldBlock=await rawRecord(blockKey(2));
 await new Promise((resolve,reject)=>{const tx=db.transaction(GAMEPLAY_STORE,'readwrite',{durability:'strict'});tx.objectStore(GAMEPLAY_STORE).delete(blockKey(2));tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});
 w=await open();eq((await w.transactions.snapshot()).reason,'archive-corrupt');eq((await w.transactions.commit(q('corrupt','corrupt'))).reason,'archive-corrupt');await w.close();w=null;
 await new Promise((resolve,reject)=>{const tx=db.transaction(GAMEPLAY_STORE,'readwrite',{durability:'strict'});tx.objectStore(GAMEPLAY_STORE).add(oldBlock,blockKey(2));tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});db.close();
 w=await open();eq((await snap(w.transactions)).raw,final.raw);
 return {assertions:n,receipts:rev,sealedSegments:4,tail:3,actualAborts:aborts,lostAcks:lost,exactLegacyAdoption:true,oldWriterDenied:true,corruptionDenied:true,storedChars:(await w.transactions.archiveStatus()).storedChars,logicalChars:final.raw.length};
 }finally{await w?.close();await legacy?.close();}
}
