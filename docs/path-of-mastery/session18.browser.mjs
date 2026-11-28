// Actual shared fixture DB qualification. Requires authorized browser runner and a unique empty scope.
import {openFixtureStorage} from '../../src/path-of-mastery/fixture-storage.mjs';
import {createFeedbackPreferences} from '../../src/path-of-mastery/feedback-preferences.mjs';
import {createFixtureReceiptBackup} from '../../src/path-of-mastery/receipt-backup.mjs';
import {createDurableFixtureLedger} from '../../src/path-of-mastery/durable-ledger.mjs';
import {COMPLETE_TREES} from '../../src/path-of-mastery/complete-trees.mjs';
export async function runSession18Browser({indexedDB,scope}){
 if(!/^fixture:pm18-browser-[a-z0-9-]{12,40}$/.test(scope))throw Error('Unique fixture scope required');
 let checks=0;const check=(v,m)=>{if(!v)throw Error(m);checks++;};
 const readContext=()=>({scope,mode:'survival',writable:true,inCombat:false,hostileEngagement:false});
 const open=()=>openFixtureStorage({indexedDB,scope,producer:'ore',verify:e=>e,readContext,sharedClaims:true,variableAwards:true});
 let storage=await open();
 const rules=[{source:'ore',skill:'pm:mining',maxAmount:100,verify:e=>e}];
 const preference=()=>createFeedbackPreferences({scope,storage:storage.feedbackPort(),readContext});
 const backup=()=>createFixtureReceiptBackup({scope,storage,rules,definitions:COMPLETE_TREES,readContext});
 const ledger=()=>createDurableFixtureLedger({scope,rules,storage,readContext});
 try{
  check((await storage.readBackupRecords()).length===0,'fresh scope');
  const p=preference();check((await p.set('xp',false,0)).ok,'save');check(!(await p.set('levels',false,0)).ok,'stale');
  check((await storage.record({semantic:'ore:1',amount:25})).ok,'receipt');const e=await storage.event(1);
  check((await ledger().award('ore',{sequence:e.sequence,amount:e.amount})).ok,'apply');
  check((await storage.record({semantic:'ore:2',amount:30})).ok,'pending');
  storage.close();storage=await open();
  check((await preference().read()).settings.xp===false,'reopen settings');
  const b=backup(),history=await b.readHistory();check(history.ok&&history.summary.applied===1&&history.summary.pending===1&&history.summary.xp['pm:mining']===25,'history');
  const a=await b.exportBackup();check(a.ok,'backup');
  const preview=await b.previewRestore(a.bytes);check(preview.ok&&!(await b.confirmRestore(preview)).ok,'no overwrite');
  return {checks};
 }finally{storage.close();}
}
