// S65 isolated segmented representation for original GI2. Same database/store,
// same full logical aggregate and same guards. No receipt compaction or reset.
import {GAMEPLAY_DB,GAMEPLAY_STORE,gameplayTransition} from './gameplay-transactions.mjs';
import {companionGroupTransition,MULTI_SOURCE,MIXED_SOURCE,CLAIM_SOURCE,MAX_MIXED_CLAIMS} from './mixed-group-transition.mjs';
import {copyTerminalGroup,isGroupedTerminalRequest,terminalGroupTransition,MAX_TERMINAL_GROUP} from './atomic-terminal-group.mjs';
import {rebindOwnedTerrainState} from './owned-terrain-rebase-authority.mjs';
import {saveFingerprint} from '../persistence.mjs';
const TAG='gi2-receipt-segments-v1',BLOCK=32,MAX_BLOCK=1048576,MAX_SEGMENTS=4096;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),nat=x=>Number.isSafeInteger(x)&&x>=0;
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const token=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const fail=reason=>({ok:false,reason});
const requireOK=x=>{if(!x)throw Error('Invalid segmented GI2 representation');};
const keyFor=s=>JSON.stringify([s.worldId,s.profileId,s.generation]);
const markerFor=s=>JSON.stringify([s.worldId,s.profileId]);
const segmentKey=(s,i)=>JSON.stringify([TAG,s.worldId,s.profileId,s.generation,i]);
const segmentPrefix=s=>JSON.stringify([TAG,s.worldId,s.profileId,s.generation]).slice(0,-1)+',';
const cap=a=>a.version===2&&a.acknowledgments.every(x=>x.through>=2048)?4194304:2097152;
const checked=(raw,host)=>{
 const r=gameplayTransition(raw,{kind:'snapshot'},host).result;
 requireOK(r.ok&&r.raw===raw);
 const a=JSON.parse(raw);requireOK(JSON.stringify(a)===raw);
 return a;
};
function descriptor(rows){const raw=JSON.stringify(rows);return {raw,facts:[rows[0].revision,rows.length,raw.length,saveFingerprint(raw)]};}
function partition(rows){
 const blocks=[];let tail=[];
 for(const row of rows){
  const next=[...tail,row],raw=JSON.stringify(next);
  if(tail.length&&(next.length>BLOCK||raw.length>MAX_BLOCK)){blocks.push(descriptor(tail));tail=[row];}
  else tail=next;
  requireOK(JSON.stringify(tail).length<=MAX_BLOCK);
  if(tail.length===BLOCK){blocks.push(descriptor(tail));tail=[];}
 }
 return {blocks,tail};
}
function envelope(a,descriptors,tail){
 return JSON.stringify({format:TAG,scope:a.scope,header:{...a,receipts:[]},segments:descriptors,tail});
}
function parseEnvelope(raw,scope){
 requireOK(typeof raw==='string'&&raw.length<=4194304);
 const m=JSON.parse(raw);
 requireOK(exact(m,['format','scope','header','segments','tail'])&&m.format===TAG&&m.scope===keyFor(scope)&&
   m.header?.scope===m.scope&&Array.isArray(m.header.receipts)&&m.header.receipts.length===0&&
   nat(m.header.revision)&&m.header.revision<=4096&&Array.isArray(m.segments)&&m.segments.length<=MAX_SEGMENTS&&
   Array.isArray(m.tail)&&m.tail.length<BLOCK&&JSON.stringify(m.tail).length<=MAX_BLOCK&&JSON.stringify(m)===raw);
 let revision=1;
 for(const d of m.segments){
  requireOK(Array.isArray(d)&&d.length===4&&d[0]===revision&&nat(d[1])&&d[1]>0&&d[1]<=BLOCK&&nat(d[2])&&d[2]>2&&d[2]<=MAX_BLOCK&&typeof d[3]==='string');
  revision+=d[1];requireOK(revision<=4097);
 }
 requireOK(revision+m.tail.length===m.header.revision+1&&m.tail.every((r,i)=>r?.revision===revision+i));
 return m;
}
// Bounded per-owner immutable-segment index. All blocks are still read in
// the current IDB transaction. Cache hits require exact bytes, not just hash.
// Original logical aggregate validation and original commit guards still run.
function hydrate(manifest,raw,blocks,host,prior){
 let stored=raw.length,reused=0,decoded=0;
 const rows=[],entries=[];
 requireOK(blocks.length===manifest.segments.length);
 for(let i=0;i<blocks.length;i++){
  const block=blocks[i],d=manifest.segments[i],old=prior?.entries[i];
  requireOK(typeof block==='string'&&block.length===d[2]);
  let entry;
  if(old&&old.raw===block&&same(old.descriptor,d)){entry=old;reused++;}
  else{
   requireOK(saveFingerprint(block)===d[3]);
   const r=JSON.parse(block);
   requireOK(Array.isArray(r)&&r.length===d[1]&&r.every((x,j)=>x?.revision===d[0]+j)&&JSON.stringify(r)===block);
   entry={raw:block,descriptor:d,rows:r};decoded++;
  }
  entries.push(entry);rows.push(...entry.rows);stored+=block.length;
 }
 const unchanged=!!prior&&raw===prior.raw&&entries.length===prior.entries.length&&decoded===0;
 let logical;
 if(unchanged)logical=prior.logical;
 else{rows.push(...manifest.tail);logical=JSON.stringify({...manifest.header,receipts:rows});}
 const a=checked(logical,host);requireOK(stored<=cap(a)&&logical.length<=cap(a));
 return {logical,a,stored,manifest,cache:{raw,entries,logical},hydration:{blockReads:blocks.length,reused,decoded,reassembled:!unchanged}};
}
function nextRepresentation(a,prior=null,maxAdvance=1){
 const old=prior?.manifest, sealed=old?old.segments.reduce((n,x)=>n+x[1],0):0;
 if(prior){
  requireOK(a.revision>=prior.a.revision&&a.revision<=prior.a.revision+maxAdvance);
  requireOK(same(a.receipts.slice(0,prior.a.revision),prior.a.receipts));
 }
 const {blocks,tail}=partition(a.receipts.slice(sealed));
 const descriptors=[...(old?.segments??[]),...blocks.map(x=>x.facts)],raw=envelope(a,descriptors,tail);
 const stored=raw.length+descriptors.reduce((n,d)=>n+d[2],0);
 requireOK(descriptors.length<=MAX_SEGMENTS&&stored<=cap(a)&&JSON.stringify(a).length<=cap(a));
 return {raw,blocks,offset:old?.segments.length??0,stored};
}
export async function openRecoverableTerrainGameplayTransactions({indexedDB,keyRange,host,isCurrent,authorizeArchive,authorizeGroup,authorizeCarry,readTargetRevision}={}){
 if(typeof indexedDB?.open!=='function'||typeof keyRange?.bound!=='function'||typeof isCurrent!=='function'||
    typeof readTargetRevision!=='function'||typeof authorizeCarry!=='function'||typeof authorizeArchive!=='function'||typeof authorizeGroup!=='function'||!host?.scope||!['worldId','profileId','generation'].every(k=>token(host.scope[k]))||
    typeof host.commitGuard!=='function'||isCurrent()!==true)throw Error('Missing exclusive archive owner');
 const scope=Object.freeze({...host.scope}),key=keyFor(scope);
 const db=await new Promise((resolve,reject)=>{
  let abandoned=false;const req=indexedDB.open(GAMEPLAY_DB,1);
  req.onupgradeneeded=()=>{if(abandoned){req.transaction.abort();return;}req.result.createObjectStore(GAMEPLAY_STORE);};
  req.onblocked=()=>{abandoned=true;reject(Error('Gameplay database blocked'));};
  req.onerror=()=>{abandoned=true;reject(req.error);};
  req.onsuccess=()=>abandoned?req.result.close():resolve(req.result);
 });
 let closed=false,cache=null;const close=()=>{closed=true;cache=null;db.close();};db.onversionchange=close;
 if(isCurrent()!==true){close();throw Error('Archive owner lost');}
 const current=()=>!closed&&isCurrent()===true;
 const transact=(command,write)=>new Promise((resolve,reject)=>{
  if(!current()){resolve(fail('owner-lease'));return;}
  let tx,result,failure;
  try{
   tx=write?db.transaction(GAMEPLAY_STORE,'readwrite',{durability:'strict'}):db.transaction(GAMEPLAY_STORE,'readonly');
   if(write&&tx.durability!=='strict')throw Error('Strict durability unavailable');
   const store=tx.objectStore(GAMEPLAY_STORE);
   tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(failure??tx.error??Error('Segmented GI2 transaction aborted'));
   const safe=fn=>()=>{try{if(!current())throw Error('Archive owner lost');fn();}catch(e){failure=e;tx.abort();}};
   const marker=store.get(markerFor(scope));
   marker.onsuccess=safe(()=>{
    let generations=null;
    if(marker.result!==undefined){
     try{const m=JSON.parse(marker.result);requireOK(exact(m,['version','profile','generations'])&&m.version===1&&m.profile===markerFor(scope)&&Array.isArray(m.generations)&&m.generations.length>0&&m.generations.length<=128&&m.generations.every(token)&&new Set(m.generations).size===m.generations.length);generations=m.generations;}catch{result=fail('lineage-corrupt');return;}
    }
    // Read-only exact migration resolution under the same profile lock.
    // Never infer an uncommitted result from a missing successor alone.
    if(command.kind==='inspectCarry'){
     const {previousGeneration,expectedRaw}=command,targetRevision=readTargetRevision();
     if(!token(previousGeneration)||previousGeneration===scope.generation||typeof expectedRaw!=='string'){result=fail('carry-unresolved');return;}
     const previousScope={...scope,generation:previousGeneration};
     let expected;
     try{
      const a=JSON.parse(expectedRaw),state=rebindOwnedTerrainState(a.state,previousScope,scope,targetRevision);
      if(a.scope!==keyFor(previousScope)||JSON.stringify(a)!==expectedRaw||state===null)throw Error('invalid prior');
      expected=JSON.stringify({...a,scope:key,state});checked(expected,host);
     }catch{result=fail('carry-unresolved');return;}
     const committed=generations?.at(-1)===scope.generation&&generations.at(-2)===previousGeneration;
     const notCommitted=!generations||generations.at(-1)===previousGeneration&&!generations.includes(scope.generation);
     if(!committed&&!notCommitted){result=fail('carry-unresolved');return;}
     const active=committed?scope:previousScope,activeKey=keyFor(active);
     const profilePrefix=markerFor(scope).slice(0,-1)+',';
     const keys=store.getAllKeys(keyRange.bound(profilePrefix,profilePrefix+'\uffff',false,true),2);
     keys.onsuccess=safe(()=>{
      if(keys.result.length!==1||keys.result[0]!==activeKey){result=fail('carry-unresolved');return;}
      const source=store.get(activeKey);
      source.onsuccess=safe(()=>{
       let m;try{m=parseEnvelope(source.result,active);}catch{result=fail('carry-unresolved');return;}
       const allPrefix=JSON.stringify([TAG,scope.worldId,scope.profileId]).slice(0,-1)+',';
       const inventory=store.getAllKeys(keyRange.bound(allPrefix,allPrefix+'\uffff',false,true),MAX_SEGMENTS+1);
       inventory.onsuccess=safe(()=>{
        if(!same([...inventory.result].sort(),m.segments.map((_,i)=>segmentKey(active,i)).sort())){result=fail('carry-unresolved');return;}
        const blocks=new Array(m.segments.length);let pending=blocks.length;
        const finish=()=>{
         try{
          const priorHost={...host,scope:previousScope,readContext:()=>{const c=host.readContext();return c?.worldId===scope.worldId&&c.profileId===scope.profileId&&c.generation===scope.generation?{...c,generation:previousGeneration}:null;},validateState:r=>{const s=rebindOwnedTerrainState(r,previousScope,scope,targetRevision);return s!==null&&host.validateState(s)===true;}};
          const v=hydrate(m,source.result,blocks,committed?host:priorHost,null);
          if(v.logical!==(committed?expected:expectedRaw)||!current()||readTargetRevision()!==targetRevision){result=fail('carry-unresolved');return;}
          result={ok:true,status:committed?'committed':'not-committed',revision:v.a.revision,generation:active.generation,storedChars:v.stored};
         }catch{result=fail('carry-unresolved');}
        };
        if(!pending){finish();return;}
        for(let i=0;i<blocks.length;i++){const r=store.get(segmentKey(active,i));r.onsuccess=safe(()=>{blocks[i]=r.result;if(--pending===0)finish();});}
       });
      });
     });return;
    }
    if(command.kind==='carryGeneration'){
     const {previousGeneration,expectedRaw}=command;
     if(!token(previousGeneration)||previousGeneration===scope.generation||typeof expectedRaw!=='string'||(generations&&(generations.at(-1)!==previousGeneration||generations.includes(scope.generation)||generations.length>=128))){result=fail('lineage-conflict');return;}
     const previousScope={...scope,generation:previousGeneration},oldKey=keyFor(previousScope);
     const profilePrefix=markerFor(scope).slice(0,-1)+',';
     const keys=store.getAllKeys(keyRange.bound(profilePrefix,profilePrefix+'\uffff',false,true),2);
     keys.onsuccess=safe(()=>{
      if(keys.result.length!==1||keys.result[0]!==oldKey){result=fail('lineage-source-conflict');return;}
      const targetPrefix=segmentPrefix(scope),orphans=store.getAllKeys(keyRange.bound(targetPrefix,targetPrefix+'\uffff',false,true),1);
      orphans.onsuccess=safe(()=>{
       if(orphans.result.length){result=fail('lineage-target-orphan');return;}
       const source=store.get(oldKey);
       source.onsuccess=safe(()=>{
        let m;try{m=parseEnvelope(source.result,previousScope);}catch{result=fail('lineage-source');return;}
        const blocks=new Array(m.segments.length);let pending=blocks.length;
        const finish=()=>{
         let v,next,representation;
         const targetRevision=readTargetRevision();
         try{
          const priorHost={...host,scope:previousScope,readContext:()=>{const c=host.readContext();return c?.worldId===scope.worldId&&c.profileId===scope.profileId&&c.generation===scope.generation?{...c,generation:previousGeneration}:null;},validateState:r=>{const changed=rebindOwnedTerrainState(r,previousScope,scope,targetRevision);return changed!==null&&host.validateState(changed)===true;}};
          v=hydrate(m,source.result,blocks,priorHost,null);
          if(v.logical!==expectedRaw){result=fail('lineage-cas');return;}
          const state=rebindOwnedTerrainState(v.a.state,previousScope,scope,targetRevision);if(state===null){result=fail('lineage-state');return;}
          next=JSON.stringify({...v.a,scope:key,state});const a=checked(next,host);
          representation=nextRepresentation(a);
         }catch{result=fail('lineage-capacity-or-source');return;}
         const facts=Object.freeze({scope,previousScope,revision:v.a.revision,prior:v.logical,next,previousStoredChars:v.stored,nextStoredChars:representation.stored});
         if(authorizeCarry(facts)!==true||!current()||readTargetRevision()!==targetRevision||authorizeCarry(facts)!==true||!current()||readTargetRevision()!==targetRevision){result=fail('lineage-denied');return;}
         // Atomic move, not a duplicate lifetime archive. Old generation is
         // permanently fenced by the original compatible profile marker.
         for(let i=0;i<representation.blocks.length;i++)store.add(representation.blocks[i].raw,segmentKey(scope,i));
         store.add(representation.raw,key);
         for(let i=0;i<blocks.length;i++)store.delete(segmentKey(previousScope,i));
         store.delete(oldKey);
         store.put(JSON.stringify({version:1,profile:markerFor(scope),generations:[...(generations??[previousGeneration]),scope.generation]}),markerFor(scope));
         cache=null;result={ok:true,revision:v.a.revision,generation:scope.generation,segments:representation.blocks.length,storedChars:representation.stored};
        };
        // Before moving any bytes, prove the complete profile archive key
        // inventory. No historical or source orphan can escape the finite cap.
        const allPrefix=JSON.stringify([TAG,scope.worldId,scope.profileId]).slice(0,-1)+',';
        const inventory=store.getAllKeys(keyRange.bound(allPrefix,allPrefix+'\uffff',false,true),MAX_SEGMENTS+1);
        inventory.onsuccess=safe(()=>{
         const expected=m.segments.map((_,i)=>segmentKey(previousScope,i)).sort();
         if(!same([...inventory.result].sort(),expected)){result=fail('lineage-archive-inventory');return;}
         if(!pending){finish();return;}
         for(let i=0;i<blocks.length;i++){const r=store.get(segmentKey(previousScope,i));r.onsuccess=safe(()=>{blocks[i]=r.result;if(--pending===0)finish();});}
        });
       });
      });
     });return;
    }
    if(generations&&generations.at(-1)!==scope.generation){result=fail('lineage-inactive');return;}
    if(generations&&command.kind==='activateArchive'){result=fail('lineage-active');return;}
    const req=store.get(key);
    req.onsuccess=safe(()=>{
     const raw=req.result;
     const persist=(representation,step)=>{
      // add, never put, for immutable archive blocks. Duplicate keys abort.
      for(let i=0;i<representation.blocks.length;i++)store.add(representation.blocks[i].raw,segmentKey(scope,representation.offset+i));
      if(!current())throw Error('Archive owner lost');
      store.put(representation.raw,key);result=step;
     };
     if(command.kind==='activateArchive'){
      if(typeof raw!=='string'||raw!==command.expectedRaw){result=fail('archive-cas');return;}
      let a;try{a=checked(raw,host);}catch{result=fail('archive-source');return;}
      const s=JSON.parse(a.state);
      if(s.healthPending!=null||s.adventure?.pendingTrade!=null||s.divinityPending!=null||s.attackPending!=null){result=fail('archive-pending');return;}
      const profilePrefix=markerFor(scope).slice(0,-1)+',';
      const keys=store.getAllKeys(keyRange.bound(profilePrefix,profilePrefix+'\uffff',false,true),2);
      keys.onsuccess=safe(()=>{
       if(keys.result.length!==1||keys.result[0]!==key){result=fail('archive-generation-conflict');return;}
       const prefix=segmentPrefix(scope),orphans=store.getAllKeys(keyRange.bound(prefix,prefix+'\uffff',false,true),1);
       orphans.onsuccess=safe(()=>{
        if(orphans.result.length){result=fail('archive-orphan');return;}
        if(authorizeArchive(Object.freeze({scope,revision:a.revision,raw}),host)!==true||!current()){result=fail('archive-denied');return;}
        let representation;try{representation=nextRepresentation(a);}catch{result=fail('archive-capacity');return;}
        persist(representation,{ok:true,revision:a.revision,segments:representation.blocks.length});
       });
      });return;
     }
     if(raw===undefined){result=fail('archive-not-activated');return;}
     let m;try{m=parseEnvelope(raw,scope);}catch{result=fail('archive-not-activated');return;}
     const blocks=new Array(m.segments.length);let pending=blocks.length;
     const finish=()=>{
      let v;try{v=hydrate(m,raw,blocks,host,cache);cache=v.cache;}catch{cache=null;result=fail('archive-corrupt');return;}
      if(command.kind==='archiveStatus'){result={ok:true,revision:v.a.revision,segments:m.segments.length,tail:m.tail.length,storedChars:v.stored,logicalChars:v.logical.length,hydration:v.hydration};return;}
      const grouped=command.kind==='commitTerminalGroup'||command.kind==='recoverTerminalGroup';
      const companion=command.kind==='commitCompanionFrame'||command.kind==='recoverCompanionFrame';
      if(command.kind==='commit'&&[MULTI_SOURCE,MIXED_SOURCE,CLAIM_SOURCE].includes(command.request?.source)){result=fail('companion-group-required');return;}
      if(command.kind==='commit'&&isGroupedTerminalRequest(command.request)){result=fail('terminal-group-required');return;}
      const step=companion?companionGroupTransition(v.logical,command.request,host,{recoverOnly:command.kind==='recoverCompanionFrame',isCurrent:current}):grouped?terminalGroupTransition(v.logical,command.requests,host,{recoverOnly:command.kind==='recoverTerminalGroup',authorizeGroup,isCurrent:current}):gameplayTransition(v.logical,command,host);
      result=step.result;
      if(Object.hasOwn(step,'next')){
       if(!write)throw Error('Unexpected archive write');
       let representation;
       try{representation=nextRepresentation(checked(step.next,host),v,companion?MAX_MIXED_CLAIMS:grouped?MAX_TERMINAL_GROUP:1);}catch{result=fail('archive-capacity');return;}
       persist(representation,step.result);
      }
     };
     // All reads stay in this one transaction; no network or async gap.
     if(!pending){finish();return;}
     for(let i=0;i<blocks.length;i++){const r=store.get(segmentKey(scope,i));r.onsuccess=safe(()=>{blocks[i]=r.result;if(--pending===0)finish();});}
    });
   });
  }catch(e){try{tx?.abort();}catch{}reject(e);}
 });
 const copy=q=>q&&Object.freeze({...q});
 return Object.freeze({
  inspectCarry:({previousGeneration,expectedRaw}={})=>transact({kind:'inspectCarry',previousGeneration,expectedRaw},false),
  carryGeneration:({previousGeneration,expectedRaw}={})=>transact({kind:'carryGeneration',previousGeneration,expectedRaw},true),
  activateArchive:expectedRaw=>transact({kind:'activateArchive',expectedRaw},true),
  archiveStatus:()=>transact({kind:'archiveStatus'},false),
  read:()=>transact({kind:'read'},false),snapshot:()=>transact({kind:'snapshot'},false),
  commit:q=>transact({kind:'commit',request:copy(q)},true),recover:q=>transact({kind:'recover',request:copy(q)},false),
  commitTerminalGroup:requests=>{const q=copyTerminalGroup(requests);return q?transact({kind:'commitTerminalGroup',requests:q},true):Promise.resolve(fail('invalid-terminal-group'));},
  recoverTerminalGroup:requests=>{const q=copyTerminalGroup(requests);return q?transact({kind:'recoverTerminalGroup',requests:q},false):Promise.resolve(fail('invalid-terminal-group'));},
  commitCompanionFrame:q=>transact({kind:'commitCompanionFrame',request:copy(q)},true),
  recoverCompanionFrame:q=>transact({kind:'recoverCompanionFrame',request:copy(q)},false),
  acknowledge:ack=>transact({kind:'acknowledge',ack:copy(ack)},true),
  receiptPage:(actorId,afterRevision=0,limit=32)=>transact({kind:'receiptPage',actorId,afterRevision,limit},false),close
 });
}
