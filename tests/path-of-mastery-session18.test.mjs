import test from 'node:test';
import assert from 'node:assert/strict';
import {createFeedbackPreferences,decodeFeedbackPreferences,FEEDBACK_KEY} from '../src/path-of-mastery/feedback-preferences.mjs';
import {createFixtureReceiptBackup} from '../src/path-of-mastery/receipt-backup.mjs';
import {createDurableFixtureLedger} from '../src/path-of-mastery/durable-ledger.mjs';
import {SKILLS} from '../src/path-of-mastery/registry.mjs';
import {COMPLETE_TREES} from '../src/path-of-mastery/complete-trees.mjs';
import {skillSourceStatus,skillEffectStatus} from '../src/path-of-mastery/skill-source-status.mjs';
const scope='fixture:pm18',context=()=>({scope,mode:'survival',writable:true,inCombat:false,hostileEngagement:false});
test('feedback preferences survive reopen, preserve revisions, reject stale and corrupt writes',async()=>{
 let raw=null,mode='normal',writes=0;
 const storage={read:()=>raw,compareExchange(e,n){if(raw!==e||mode==='refuse')return false;raw=n;writes++;if(mode==='after')throw Error('uncertain');return true;}};
 const open=()=>createFeedbackPreferences({scope,storage,readContext:context}),a=open();
 assert.equal((await a.read()).revision,0);assert.equal((await a.read()).settings.xp,true);
 assert.equal((await a.set('xp',false,0)).revision,1);assert.equal((await open().read()).settings.xp,false);
 assert.equal((await a.set('levels',false,0)).reason,'stale');assert.equal((await a.set('xp',false,1)).revision,1);assert.equal(writes,1);
 mode='after';assert.equal((await a.set('levels',false,1)).ok,true);assert.equal((await open().read()).revision,2);
 mode='refuse';assert.equal((await a.set('milestones',false,2)).ok,false);assert.equal((await open().read()).settings.milestones,true);
 assert.equal(decodeFeedbackPreferences('fixture:other',raw),null);assert.equal((await a.set('bad',false,2)).ok,false);assert.equal((await a.set('xp',0,2)).ok,false);
 a.close();assert.equal((await a.set('xp',true,2)).ok,false);raw='bad';assert.equal((await open().read()).ok,false);assert.equal((await open().set('xp',true,0)).ok,false);assert.equal(writes,2);
});
test('history derives applied and pending from exact ledger and retains preference bytes in archive',async()=>{
 const m=new Map(),rules=[{source:'ore',skill:'pm:mining',maxAmount:100,verify:x=>x}];
 const ledger=createDurableFixtureLedger({scope,rules,readContext:context,storage:{read:()=>m.get('ledger')??null,compareExchange(e,n){if(e!==(m.get('ledger')??null))return false;m.set('ledger',n);return true;}}});
 for(let i=1;i<=2;i++){const semantic='ore:'+i;m.set('producer|ore|event|'+i,{semantic,amount:i*10});m.set('producer|ore|semantic|'+semantic,i);m.set('claim|'+semantic,{producer:'ore',sequence:i});}
 m.set('producer|ore|format','variable-v1');m.set('producer|ore|cursor',2);assert.equal((await ledger.award('ore',{sequence:1,amount:10})).ok,true);
 const pref=createFeedbackPreferences({scope,readContext:context,storage:{read:()=>m.get(FEEDBACK_KEY)??null,compareExchange(e,n){if(e!==(m.get(FEEDBACK_KEY)??null))return false;m.set(FEEDBACK_KEY,n);return true;}}});
 await pref.set('levels',false,0);const before=JSON.stringify([...m]);
 const storage={readBackupRecords:()=>[...m],readHistoryRecords:()=>[...m],restoreReadOnlyArchive:()=>false},b=createFixtureReceiptBackup({scope,storage,rules,definitions:COMPLETE_TREES,readContext:context});
 const history=await b.readHistory();assert.equal(history.ok,true);assert.equal(history.summary.applied,1);assert.equal(history.summary.pending,1);assert.equal(history.summary.sources[0].skill,'pm:mining');assert.equal(history.summary.xp['pm:mining'],10);assert.equal(JSON.stringify([...m]),before);
 const archive=await b.exportBackup();assert.equal(archive.ok,true);assert.equal(JSON.parse(JSON.parse(archive.bytes).body).records.find(x=>x[0]===FEEDBACK_KEY)[1],m.get(FEEDBACK_KEY));assert.equal((await b.previewRestore(archive.bytes)).ok,true);
 m.set(FEEDBACK_KEY,'bad');assert.equal((await b.readHistory()).ok,false);assert.equal((await b.exportBackup()).ok,false);
});
test('all 24 skills have explicit candidate source boundaries and actual review mapping counts',()=>{
 let fixture=0,defined=0,mapped=0;
 for(const skill of SKILLS){const source=skillSourceStatus(skill.id),t=COMPLETE_TREES.find(x=>x.definition.skill===skill.id),e=skillEffectStatus(t.typedEffects);
 assert.equal(source.skill,skill.id);assert.equal(source.live,false);assert.ok(source.activity.length>0);assert.ok(source.owner.length>0);assert.equal(e.defined,9);assert.equal(e.reviewMapped+e.unmapped,9);assert.equal(e.live,0);
 if(source.verifier==='fixture')fixture++;defined+=e.defined;mapped+=e.reviewMapped;}
 assert.equal(fixture,7);assert.equal(defined,216);assert.equal(mapped,3);assert.equal(skillSourceStatus('pm:fake'),null);assert.equal(skillEffectStatus([]),null);
});
