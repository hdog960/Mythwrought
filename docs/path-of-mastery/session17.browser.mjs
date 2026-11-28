// Real IDB qualification of full fixture archive; run only with a newly generated pm17-browser scope.
import {openFixtureStorage} from '../../src/path-of-mastery/fixture-storage.mjs';
import {createDurableFixtureLedger} from '../../src/path-of-mastery/durable-ledger.mjs';
import {createFixtureReceiptBackup} from '../../src/path-of-mastery/receipt-backup.mjs';
import {COMPLETE_TREES} from '../../src/path-of-mastery/complete-trees.mjs';
export async function runSession17Browser({indexedDB,scope}){
 if(!/^fixture:pm17-browser-[a-z0-9-]{12,40}$/.test(scope))throw Error('Unique fresh fixture scope required');
 let checks=0;const check=(v,m)=>{if(!v)throw Error(m);checks++;};
 const readContext=()=>({scope,mode:'survival',writable:true,inCombat:false,hostileEngagement:false});
 const open=()=>openFixtureStorage({indexedDB,scope,producer:'rare',verify:e=>e,readContext,sharedClaims:true,variableAwards:true});
 let storage=await open();const rules=[{source:'rare',skill:'pm:mining',maxAmount:100,verify:e=>e}];
 const ledger=()=>createDurableFixtureLedger({scope,rules,storage,readContext});
 const backup=()=>createFixtureReceiptBackup({scope,storage,rules,definitions:COMPLETE_TREES,readContext});
 try{
  check((await storage.readBackupRecords()).length===0,'fresh store');
  check((await storage.record({semantic:'natural:1',amount:70})).ok,'receipt');
  const e=await storage.event(1);check((await ledger().award('rare',{sequence:e.sequence,amount:e.amount})).ok,'apply receipt');
  check((await storage.record({semantic:'natural:2',amount:20})).ok,'pending receipt');
  const a=await backup().exportBackup();check(a.ok&&a.summary.receipts===2&&a.summary.xp['pm:mining']===70,'export');
  let host=backup(),preview=await host.previewRestore(a.bytes);check(!(await host.confirmRestore(preview)).ok,'refuse overwrite');
  storage.close();
  // Only the freshly allocated, verified fixture DB from this test is deleted.
  await new Promise((resolve,reject)=>{const q=indexedDB.deleteDatabase('mythwrought-pm4-shared-fixture:'+scope);q.onsuccess=resolve;q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('blocked fixture delete'));});
  storage=await open();host=backup();preview=await host.previewRestore(a.bytes);check((await host.confirmRestore(preview)).readOnly,'restore read-only');
  storage.close();storage=await open();check(await storage.archiveStatus()==='read-only','persistent guard');check((await ledger().read()).progress.xp['pm:mining']===70,'reopen XP');check((await storage.event(2)).amount===20,'pending receipt retained');
  let refused=false;try{await storage.record({semantic:'natural:3',amount:1});}catch{refused=true;}check(refused,'outbox write refused');
  check(!(await ledger().award('rare',{sequence:2,amount:20})).ok,'ledger write refused');check((await ledger().read()).progress.xp['pm:mining']===70,'unchanged XP');
  return {checks};
 }finally{storage.close();}
}
