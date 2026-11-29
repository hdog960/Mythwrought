// Focused real strict IndexedDB health settlement, concurrent callers, and reopen.
// Controlled owner context/events only; no live player host or renderer claimed.
import {openGameplayTransactions} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createPlayerHealthLifecyclePlan} from '../src/age-of-integration/player-health-lifecycle.mjs';
import {settleCanonicalHealth} from '../src/age-of-integration/health-commit-ack.mjs';
export async function runHealthIDB(indexedDB, generation=crypto.randomUUID()){
 let n=0;const eq=(a,b)=>{n++;if(!Object.is(a,b))throw Error(JSON.stringify({n,a,b}));};
 const scope={worldId:'au16-health-test',profileId:'controlled-profile',generation};
 let kind='damage',amount=35,activeMs=1000,active=true;
 const plan=createPlayerHealthLifecyclePlan({scope,resolveEvent:q=>({...scope,actorId:q.actorId,sourceId:q.source,attemptId:q.attemptId,healthRevision:q.sourceRevision,authorized:true,active,creative:false,claim:'claim:'+q.attemptId,activeMs,kind,amount,respawnApproved:true})});
 const host={scope,readContext:()=>({...scope,actorId:'player',mode:'survival',active,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({health:{health:100,healthMax:100,healthRevision:'initial',lastActiveMs:0,cooldownUntilMs:0},other:7}),validateState:s=>JSON.parse(s).other===7,plan};
 const q=(i,sourceRevision,expectedRevision)=>({actorId:'player',source:'health:event',sourceRevision,attemptId:i,expectedRevision,evidence:'controlled'});
 let tx=await openGameplayTransactions({indexedDB,...host}),other;
 try{
  eq((await tx.initialize()).ok,true);
  other=await openGameplayTransactions({indexedDB,...host});
  const call=(request,over={})=>settleCanonicalHealth({transactions:tx,host,request,kind,...over});
  const a=q('a','initial',0),r=await Promise.all([call(a),call(a,{transactions:other})]);
  eq(r.every(x=>x.status==='committed'),true);eq(r.filter(x=>x.playEffect).length,1);eq(r.every(x=>x.health.health===65),true);
  eq((await tx.read()).revision,1);
  activeMs=1100;eq((await call(q('cooldown','health:1',1))).playEffect,false);eq((await tx.read()).revision,1);
  activeMs=2000;amount=65;const b=q('b','health:1',1);
  const lost={snapshot:()=>tx.snapshot(),commit:async x=>{await tx.commit(x);throw Error('lost response');}};
  const down=await call(b,{transactions:lost});eq(down.status,'committed');eq(down.playEffect,false);eq(down.health.health,0);
  const before=(await tx.snapshot()).raw;tx.close();other.close();other=null;
  tx=await openGameplayTransactions({indexedDB,...host});eq((await tx.snapshot()).raw,before);
  const restored=await call(b,{recoveryOnly:true});eq(restored.health.health,0);eq(restored.playEffect,false);
  kind='revive';activeMs=3000;const c=q('c','health:2',2),revived=await call(c);eq(revived.status,'committed');eq(revived.playEffect,true);eq(revived.health.health,100);
  eq(revived.health.cooldownUntilMs,5000);
  const old=await call(b,{kind:'damage',recoveryOnly:true});eq(old.health.health,100);eq(old.outcome.healthAfter,0);eq(old.playEffect,false);
  eq((await call({...b,evidence:'changed'},{kind:'damage',recoveryOnly:true})).status,'unresolved');
  active=false;eq((await call(c,{recoveryOnly:true})).status,'unresolved');active=true;
  const aggregate=JSON.parse((await tx.snapshot()).raw);eq(aggregate.receipts.length,3);eq(aggregate.revision,3);eq(JSON.parse(aggregate.state).other,7);
  return n;
 }finally{other?.close();tx.close();}
}
