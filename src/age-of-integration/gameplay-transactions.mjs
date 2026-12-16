// GI2 single RPG transaction authority. Isolated candidate; no legacy-save or runtime mounting.
// Trusted owner callbacks are synchronous, pure and must not mutate external engines.
export const GAMEPLAY_DB='mythwrought-gameplay-transactions-v1';
export const GAMEPLAY_STORE='profiles';
const MAX_BYTES=2*1024*1024, MAX_RECEIPTS=2048;
// Finite opt-in headroom. No receipt is ever pruned or rewritten.
const EXT_BYTES=4*1024*1024, EXT_RECEIPTS=4096;
const id=v=>typeof v==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
const bytes=v=>typeof v==='string'&&v.length<=65536;
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const fail=reason=>({ok:false,reason});
const scopeKeys=['worldId','profileId','generation'];
const requestKeys=['actorId','source','sourceRevision','attemptId','expectedRevision','evidence'];
const validScope=s=>exact(s,scopeKeys)&&scopeKeys.every(k=>id(s[k]));
const validRequest=q=>exact(q,requestKeys)&&requestKeys.slice(0,4).every(k=>id(q[k]))&&Number.isSafeInteger(q.expectedRevision)&&q.expectedRevision>=0&&bytes(q.evidence);
const signature=q=>JSON.stringify(requestKeys.map(k=>q[k]));
const attempt=q=>JSON.stringify([q.actorId,q.source,q.attemptId]);
const scopeKey=s=>JSON.stringify(scopeKeys.map(k=>s[k]));
// Same profiles store; two-element key cannot collide with a generation record.
// Old generation records remain intact. This marker is authoritative only for
// cooperating updated writers; owner must retire old code before activation.
const lineageKey=s=>JSON.stringify([s.worldId,s.profileId]);
const lineagePrefix=s=>lineageKey(s).slice(0,-1)+',';
function lineageMarker(raw,scope){
 if(raw===undefined)return null;
 if(typeof raw!=='string'||raw.length>20000)throw Error('Invalid lineage');
 const m=JSON.parse(raw);
 if(!exact(m,['version','profile','generations'])||m.version!==1||m.profile!==lineageKey(scope)||!Array.isArray(m.generations)||!m.generations.length||m.generations.length>128||!m.generations.every(id)||new Set(m.generations).size!==m.generations.length)throw Error('Invalid lineage');
 return m;
}
function canCarry(raw,oldScope,host){
 // An attack reservation is generation-bound. Reject before applying the
 // successor's scope-bound validator to predecessor bytes, which would
 // otherwise abort the transaction instead of returning a lineage denial.
 if(typeof raw==='string'&&raw.length<=EXT_BYTES&&JSON.parse(JSON.parse(raw).state).attackPending!=null)return null;
 const old=decode(raw,{...host,scope:oldScope});
 const state=JSON.parse(old.state);
 if(state.healthPending!=null||state.adventure?.pendingTrade!=null||state.divinityPending!=null)return null;
 if(old.version===2&&(!policy(host)||JSON.stringify(old.consumers)!==JSON.stringify(host.receiptConsumers)))return null;
 const next=JSON.stringify({...old,scope:scopeKey(host.scope)});
 decode(next,host);
 return next;
}
const validConsumers=a=>Array.isArray(a)&&a.length>=1&&a.length<=16&&a.every(id)&&new Set(a).size===a.length&&a.every((v,i)=>i===0||a[i-1]<v);
const policy=host=>validConsumers(host.receiptConsumers)&&typeof host.verifyAcknowledgment==='function';
const validAcks=(r)=>validConsumers(r.consumers)&&Array.isArray(r.acknowledgments)&&r.acknowledgments.length===r.consumers.length&&r.acknowledgments.every((a,i)=>exact(a,['consumer','through','witness'])&&a.consumer===r.consumers[i]&&Number.isSafeInteger(a.through)&&a.through>=0&&a.through<=r.revision&&(a.through===0?a.witness===null:id(a.witness)));
function decode(raw,host){
 if(typeof raw!=='string'||raw.length>EXT_BYTES)throw Error('invalid aggregate bytes');
 const r=JSON.parse(raw);
 const extended=r.version===2;
 if(!exact(r,['version','scope','revision','state','receipts',...(extended?['consumers','acknowledgments']:[])])||(!extended&&r.version!==1)||r.scope!==scopeKey(host.scope)||
    (!extended&&raw.length>MAX_BYTES)||(extended&&(!validAcks(r)||((raw.length>MAX_BYTES||r.revision>MAX_RECEIPTS)&&r.acknowledgments.some(a=>a.through<MAX_RECEIPTS))))||
    !Number.isSafeInteger(r.revision)||r.revision<0||r.revision>(extended?EXT_RECEIPTS:MAX_RECEIPTS)||!bytes(r.state)||host.validateState(r.state)!==true||
    !Array.isArray(r.receipts)||r.receipts.length!==r.revision)throw Error('invalid aggregate');
 const attempts=new Set(),claims=new Set();
 for(let i=0;i<r.receipts.length;i++){
  const e=r.receipts[i];
  if(!exact(e,['revision','request','claim','outcome'])||e.revision!==i+1||!validRequest(e.request)||
     e.request.expectedRevision!==i||!id(e.claim)||!bytes(e.outcome)||attempts.has(attempt(e.request))||claims.has(e.claim))throw Error('invalid receipt history');
  attempts.add(attempt(e.request));claims.add(e.claim);
 }
 return r;
}
function allowed(host,actor){
 const c=host.readContext();
 return c?.worldId===host.scope.worldId&&c.profileId===host.scope.profileId&&c.generation===host.scope.generation&&
   id(c.actorId)&&(actor===undefined||c.actorId===actor)&&c.mode==='survival'&&c.writable===true&&c.active===true;
}
// Pure transition: storage adapter commits returned bytes atomically or does not commit at all.
export function gameplayTransition(raw,command,host){
 const unchanged=result=>({result});
 try{
  if(!['initialize','read','commit','recover','receiptPage','snapshot','acknowledge'].includes(command.kind))return unchanged(fail('invalid-command'));
  if(!validScope(host.scope)||!allowed(host,command.request?.actorId))return unchanged(fail('context'));
  if(command.kind==='initialize'){
   if(raw!==undefined)return unchanged(fail('already-initialized'));
   if(host.canInitialize()!==true||!bytes(host.initialState)||host.validateState(host.initialState)!==true)return unchanged(fail('initialization-denied'));
   return {next:JSON.stringify({version:1,scope:scopeKey(host.scope),revision:0,state:host.initialState,receipts:[]}),result:{ok:true,revision:0}};
  }
  if(raw===undefined)return unchanged(fail('missing-profile'));
  const r=decode(raw,host);
  if(command.kind==='read')return unchanged({ok:true,revision:r.revision,state:r.state});
  // A trusted host recovery reader obtains one validated committed snapshot.
  if(command.kind==='snapshot')return unchanged({ok:true,revision:r.revision,raw});
  // Receipt discovery after restart when the original caller lost its request.
  // The cursor is a read position, not a consumer acknowledgment or XP grant.
  if(command.kind==='receiptPage'){
   const {actorId,afterRevision,limit}=command;
   if(!id(actorId)||!Number.isSafeInteger(afterRevision)||afterRevision<0||afterRevision>r.revision||
      !Number.isSafeInteger(limit)||limit<1||limit>64)return unchanged(fail('invalid-page'));
   if(!allowed(host,actorId))return unchanged(fail('context'));
   const end=Math.min(r.revision,afterRevision+limit);
   const receipts=r.receipts.slice(afterRevision,end).filter(e=>e.request.actorId===actorId);
   return unchanged({ok:true,receipts,nextRevision:end,highWater:r.revision,hasMore:end<r.revision});
  }
  if(command.kind==='acknowledge'){
   const a=command.ack;
   if(!policy(host)||!exact(a,['consumer','through','witness','expectedRevision'])||!host.receiptConsumers.includes(a.consumer)||!id(a.witness)||!Number.isSafeInteger(a.through)||a.through<1||a.through>r.revision||a.expectedRevision!==r.revision)return unchanged(fail('invalid-acknowledgment'));
   const consumers=[...host.receiptConsumers];
   if(r.version===2&&JSON.stringify(r.consumers)!==JSON.stringify(consumers))return unchanged(fail('consumer-policy-changed'));
   const acknowledgments=r.version===2?[...r.acknowledgments]:consumers.map(consumer=>({consumer,through:0,witness:null}));
   const i=consumers.indexOf(a.consumer),old=acknowledgments[i];
   if(a.through<old.through)return unchanged(fail('acknowledgment-regression'));
   if(a.through===old.through)return unchanged(a.witness===old.witness?{ok:true,replayed:true,through:a.through}:fail('acknowledgment-conflict'));
   // The owner verifies actual durable processing, not a page cursor.
   if(host.verifyAcknowledgment(Object.freeze({...a}),raw)!==true||!allowed(host))return unchanged(fail('acknowledgment-denied'));
   acknowledgments[i]={consumer:a.consumer,through:a.through,witness:a.witness};
   const next=JSON.stringify({...r,version:2,consumers,acknowledgments});
   if(host.commitGuard!==undefined&&(typeof host.commitGuard!=='function'||host.commitGuard(raw,next,null)!==true))return unchanged(fail('commit-guard-denied'));
   if(host.commitGuard!==undefined&&!allowed(host))return unchanged(fail('context-changed'));
   if(next.length>(acknowledgments.every(a=>a.through>=MAX_RECEIPTS)?EXT_BYTES:MAX_BYTES))return unchanged(fail('byte-capacity'));
   return {next,result:{ok:true,replayed:false,through:a.through}};
  }
  const q=command.request;
  if(!validRequest(q))return unchanged(fail('invalid-request'));
  const prior=r.receipts.find(e=>attempt(e.request)===attempt(q));
  if(prior)return unchanged(signature(prior.request)===signature(q)?{ok:true,replayed:true,receipt:prior}:fail('attempt-conflict'));
  if(command.kind==='recover')return unchanged(fail('not-committed'));
  if(command.kind!=='commit')return unchanged(fail('invalid-command'));
  if(q.expectedRevision!==r.revision)return unchanged(fail('stale-revision'));
  if(r.version===2&&(!policy(host)||JSON.stringify(r.consumers)!==JSON.stringify(host.receiptConsumers)))return unchanged(fail('consumer-policy-changed'));
  if(r.revision===(r.version===2?EXT_RECEIPTS:MAX_RECEIPTS))return unchanged(fail('receipt-capacity'));
  if(r.revision>=MAX_RECEIPTS&&r.acknowledgments.some(a=>a.through<MAX_RECEIPTS))return unchanged(fail('acknowledgment-required'));
  const plan=host.plan(Object.freeze({...q}),r.state,raw);
  if(!plan||!exact(plan,['claim','state','outcome'])||!id(plan.claim)||!bytes(plan.state)||!bytes(plan.outcome)||host.validateState(plan.state)!==true)
   return unchanged(fail('owner-denied'));
  if(r.receipts.some(e=>e.claim===plan.claim))return unchanged(fail('semantic-duplicate'));
  if(!allowed(host,q.actorId))return unchanged(fail('context-changed'));
  const receipt={revision:r.revision+1,request:{...q},claim:plan.claim,outcome:plan.outcome};
  const next=JSON.stringify({...r,revision:receipt.revision,state:plan.state,receipts:[...r.receipts,receipt]});
  if(host.commitGuard!==undefined&&(typeof host.commitGuard!=='function'||host.commitGuard(raw,next,Object.freeze({...q}))!==true))return unchanged(fail('commit-guard-denied'));
  if(host.commitGuard!==undefined&&!allowed(host,q.actorId))return unchanged(fail('context-changed'));
  if(next.length>(r.version===2&&r.acknowledgments.every(a=>a.through>=MAX_RECEIPTS)?EXT_BYTES:MAX_BYTES))return unchanged(fail('byte-capacity'));
  return {next,result:{ok:true,replayed:false,receipt}};
 }catch{return unchanged(fail('invalid-or-unavailable'));}
}
function gameplayCommitSequence(raw, requests, host) {
 let next=raw,writes=0;
 const receipts=[];
 for (const request of requests) {
  const step=gameplayTransition(next,{kind:'commit',request},host);
  if(!step.result.ok)return {result:step.result};
  receipts.push(step.result.receipt);
  if(Object.hasOwn(step,'next')){
   next=step.next;
   writes++;
  }
 }
 if(writes>0&&writes!==requests.length)return {result:fail('partly-replayed-sequence')};
 const result={ok:true,replayed:writes===0,receipts};
 return writes?{next,result}:{result};
}

export async function openGameplayTransactions({indexedDB,scope,readContext,canInitialize,initialState,validateState,plan,receiptConsumers,verifyAcknowledgment,commitGuard,lineage,existingOnly=false}={}){
 if(!indexedDB||typeof indexedDB.open!=='function'||!validScope(scope)||![readContext,canInitialize,validateState,plan].every(f=>typeof f==='function'))
  throw Error('Invalid trusted gameplay host');
 if(receiptConsumers!==undefined&&(!validConsumers(receiptConsumers)||typeof verifyAcknowledgment!=='function'))throw Error('Invalid receipt consumer policy');
 if(commitGuard!==undefined&&typeof commitGuard!=='function')throw Error('Invalid commit guard');
 if(lineage!==undefined&&(!lineage||typeof lineage.keyRange?.bound!=='function'||typeof lineage.authorize!=='function'))throw Error('Invalid lineage authority');
 const host=Object.freeze({scope:Object.freeze({...scope}),readContext,canInitialize,initialState,validateState,plan,
  ...(commitGuard===undefined?{}:{commitGuard}),
  ...(receiptConsumers===undefined?{}:{receiptConsumers:Object.freeze([...receiptConsumers]),verifyAcknowledgment})});
 const db=await new Promise((resolve,reject)=>{
  let abandoned=false,missing=false;const req=indexedDB.open(GAMEPLAY_DB,1);
  req.onupgradeneeded=()=>{
   if(abandoned||existingOnly){missing=existingOnly;req.transaction.abort();return;}
   req.result.createObjectStore(GAMEPLAY_STORE);
  };
  req.onblocked=()=>{abandoned=true;reject(Error('Gameplay database blocked'));};
  req.onerror=()=>{abandoned=true;if(missing)resolve(null);else reject(req.error);};
  req.onsuccess=()=>{if(abandoned)req.result.close();else resolve(req.result);};
 });
 if(db===null)return null;
 db.onversionchange=()=>db.close();
 const transact=(command,write)=>new Promise((resolve,reject)=>{
  let tx;
  try{
   tx=write?db.transaction(GAMEPLAY_STORE,'readwrite',{durability:'strict'}):db.transaction(GAMEPLAY_STORE,'readonly');
   if(write&&tx.durability!=='strict'){tx.abort();reject(Error('Strict IndexedDB durability unavailable'));return;}
   const store=tx.objectStore(GAMEPLAY_STORE),key=scopeKey(host.scope);let result,failure;
   tx.oncomplete=()=>resolve(result);
   tx.onabort=()=>reject(failure??tx.error??Error('Gameplay transaction aborted'));
   const safe=fn=>()=>{try{fn();}catch(e){failure=e;tx.abort();}};
   const markerRequest=store.get(lineageKey(host.scope));
   markerRequest.onsuccess=safe(()=>{
    const marker=lineageMarker(markerRequest.result,host.scope);
    const active=marker?.generations.at(-1);
    if(command.kind==='activateLineage'){
     if(!lineage||!allowed(host)){result=fail('lineage-authority');return;}
     const {previousGeneration,expectedRevision}=command;
     if((previousGeneration!==null&&!id(previousGeneration))||!Number.isSafeInteger(expectedRevision)||expectedRevision<0){result=fail('invalid-lineage-request');return;}
     if(active===host.scope.generation){result=fail('lineage-already-active');return;}
     if(marker&&(active!==previousGeneration||marker.generations.includes(host.scope.generation)||marker.generations.length>=128)){result=fail('lineage-conflict');return;}
     if(!marker&&previousGeneration!==null){result=fail('lineage-unregistered');return;}
     const target=store.get(key);
     target.onsuccess=safe(()=>{
      const install=(generations,next,prior)=>{
       const facts=Object.freeze({scope:host.scope,previousGeneration,expectedRevision,prior,next});
       if(lineage.authorize(facts)!==true||!allowed(host)){result=fail('lineage-denied');return;}
       if(next!==undefined)store.put(next,key);
       store.put(JSON.stringify({version:1,profile:lineageKey(host.scope),generations}),lineageKey(host.scope));
       result={ok:true,generation:host.scope.generation,revision:expectedRevision};
      };
      if(marker){
       if(target.result!==undefined){result=fail('lineage-target-exists');return;}
       const oldScope={...host.scope,generation:active},old=store.get(scopeKey(oldScope));
       old.onsuccess=safe(()=>{
        if(old.result===undefined){result=fail('lineage-source-missing');return;}
        const next=canCarry(old.result,oldScope,host);
        if(next===null||JSON.parse(next).revision!==expectedRevision){result=fail('lineage-source-denied');return;}
        install([...marker.generations,host.scope.generation],next,old.result);
       });
       return;
      }
      // Bounded legacy discovery: any other generation or ambiguity requires
      // explicit reconciliation, never silently adopt a stale roster.
      const prefix=lineagePrefix(host.scope),range=lineage.keyRange.bound(prefix,prefix+'\uffff',false,true);
      const keys=store.getAllKeys(range,2);
      keys.onsuccess=safe(()=>{
       if(!Array.isArray(keys.result)||keys.result.some(k=>k!==key)||keys.result.length>1||(keys.result.length===1)!==(target.result!==undefined)){result=fail('lineage-legacy-conflict');return;}
       if(target.result===undefined){if(expectedRevision!==0){result=fail('lineage-source-denied');return;}}
       else if(decode(target.result,host).revision!==expectedRevision){result=fail('lineage-source-denied');return;}
       install([host.scope.generation],undefined,target.result);
      });
     });
     return;
    }
    if(marker&&(!lineage||active!==host.scope.generation)){result=fail('lineage-inactive');return;}
    if(lineage&&!marker){result=fail('lineage-unregistered');return;}
    const req=store.get(key);
    req.onsuccess=safe(()=>{
     const step=command.kind==='commitSequence'?gameplayCommitSequence(req.result,command.requests,host):
       gameplayTransition(req.result,command,host);
     result=step.result;
     if(Object.hasOwn(step,'next')){
      if(!write)throw Error('Unexpected write');
      store.put(step.next,key);
      // The caller sees these exact bytes only when the strict transaction completes.
      if(command.includeSnapshot&&result.ok)
       result={...result,snapshot:{ok:true,revision:result.receipts.at(-1).revision,raw:step.next}};
     }
    });
   });
  }catch(e){try{tx?.abort();}catch{}reject(e);}
 });
 const request=q=>validRequest(q)?Object.freeze({...q}):null;
 return Object.freeze({
  initialize:()=>transact({kind:'initialize'},true),
  ...(lineage===undefined?{}:{activateLineage:({previousGeneration=null,expectedRevision}={})=>transact({kind:'activateLineage',previousGeneration,expectedRevision},true)}),
  read:()=>transact({kind:'read'},false),
  snapshot:()=>transact({kind:'snapshot'},false),
  acknowledge(ack){return transact({kind:'acknowledge',ack:ack&&Object.freeze({...ack})},true);},
  commit(q){const copy=request(q);return copy?transact({kind:'commit',request:copy},true):Promise.resolve(fail('invalid-request'));},
  commitSequence(requests,{includeSnapshot=false}={}){
   if(!Array.isArray(requests)||requests.length<2||requests.length>4)return Promise.resolve(fail('invalid-sequence'));
   const copies=Array.from(requests,request);
   return copies.every(Boolean)?transact({kind:'commitSequence',requests:copies,includeSnapshot},true):Promise.resolve(fail('invalid-request'));
  },
  recover(q){const copy=request(q);return copy?transact({kind:'recover',request:copy},false):Promise.resolve(fail('invalid-request'));},
  receiptPage(actorId,afterRevision=0,limit=32){return transact({kind:'receiptPage',actorId,afterRevision,limit},false);},
  close:()=>db.close()
 });
}
