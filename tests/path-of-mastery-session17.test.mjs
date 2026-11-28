import test from 'node:test';
import assert from 'node:assert/strict';
import {createFixtureReceiptBackup,boundedBackupRecords,FIXTURE_ARCHIVE_MARKER} from '../src/path-of-mastery/receipt-backup.mjs';
import {createDurableFixtureLedger} from '../src/path-of-mastery/durable-ledger.mjs';
import {createProtectedFixtureSpecialization} from '../src/path-of-mastery/protected-specialization.mjs';
import {COMPLETE_TREES} from '../src/path-of-mastery/complete-trees.mjs';
const scope='fixture:pm17',context=()=>({scope,mode:'survival',writable:true,inCombat:false,hostileEngagement:false});
const rules=[{source:'mine',skill:'pm:mining',amount:500,verify:x=>x},{source:'rare',skill:'pm:mining',maxAmount:1000,verify:x=>x}];
async function setup(){
 const map=new Map(),port={read:()=>map.get('ledger')??null,compareExchange(e,n){if(e!==(map.get('ledger')??null))return false;map.set('ledger',n);return true;}};
 const l=createDurableFixtureLedger({scope,storage:port,rules,readContext:context});
 for(const [source,seq,semantic,amount] of [['mine',1,'vein:1',500],['rare',1,'vein:2',700],['rare',2,'vein:3',300]]){
  const pre='producer|'+source+'|';map.set(pre+'cursor',seq);if(source==='rare')map.set(pre+'format','variable-v1');
  map.set(pre+'event|'+seq,source==='rare'?{semantic,amount}:semantic);map.set(pre+'semantic|'+semantic,seq);map.set('claim|'+semantic,{producer:source,sequence:seq});
 }
 assert.equal((await l.award('mine',1)).ok,true);assert.equal((await l.award('rare',{sequence:1,amount:700})).ok,true);
 const d=COMPLETE_TREES.find(x=>x.definition.skill==='pm:mining'),key='specialization|pm:mining';
 const e=createProtectedFixtureSpecialization({scope,definition:d.definition,typedEffects:d.typedEffects,readContext:context,readLevel:()=>5,storage:{read:()=>map.get(key)??null,compareExchange(a,b){if(a!==(map.get(key)??null))return false;map.set(key,b);return true;}}}).engine;
 assert.equal((await e.purchase('foundation',0)).ok,true);assert.equal((await e.savePreset('Mine',1)).ok,true);
 return map;
}
const clone=x=>JSON.parse(JSON.stringify(x));
function host(source,dest=new Map(),readContext=context){
 const storage={readBackupRecords:()=>clone([...source]),restoreReadOnlyArchive(records){if(dest.size)return false;for(const [k,v] of records)dest.set(k,clone(v));dest.set(FIXTURE_ARCHIVE_MARKER,true);return true;}};
 return createFixtureReceiptBackup({scope,storage,rules,definitions:COMPLETE_TREES,readContext});
}
test('receipt-inclusive archive includes pending awards, exact allocation and ledger bytes; restore only empty',async()=>{
 const map=await setup(),dest=new Map(),b=host(map,dest),exported=await b.exportBackup();assert.equal(exported.ok,true);assert.equal(exported.summary.receipts,3);assert.equal(exported.summary.revision,2);assert.equal(exported.summary.xp['pm:mining'],1200);assert.equal(exported.completeWorldBackup,false);
 const preview=await b.previewRestore(exported.bytes);assert.equal(preview.ok,true);assert.equal((await b.confirmRestore({...preview})).reason,'invalid-preview');
 const p=await b.previewRestore(exported.bytes);assert.equal((await b.confirmRestore(p)).readOnly,true);assert.equal(dest.get(FIXTURE_ARCHIVE_MARKER),true);
 for(const [k,v] of map)assert.equal(JSON.stringify(dest.get(k)),JSON.stringify(v));
 const again=await b.previewRestore(exported.bytes);assert.equal((await b.confirmRestore(again)).reason,'destination-not-empty-or-context');
 assert.equal((await b.confirmRestore(again)).reason,'invalid-preview');
});
test('missing, orphaned, duplicated or altered receipts fail closed, including capped policy amounts',async()=>{
 const original=await setup();
 for(const mutate of [
  m=>m.delete('claim|vein:1'),m=>m.delete('producer|rare|event|2'),m=>m.set('producer|rare|event|1',{semantic:'vein:2',amount:701}),
  m=>m.set('producer|rare|semantic|vein:2',2),m=>m.set('claim|vein:3',{producer:'mine',sequence:1}),m=>m.set('claim|orphan',{producer:'mine',sequence:1}),
  m=>m.set('producer|rare|format','bad'),m=>m.set('unknown',true),m=>m.set('specialization|pm:mining','bad'),m=>m.set('producer|rare|cursor',1),
  m=>m.delete('producer|mine|cursor'),m=>m.set('producer|rare|event|2',{semantic:'vein:3',amount:1001})
 ]){const m=new Map(clone([...original]));mutate(m);assert.equal((await host(m).exportBackup()).ok,false);}
 assert.equal(boundedBackupRecords([['a',1],['a',2]]),false);assert.equal(boundedBackupRecords([[FIXTURE_ARCHIVE_MARKER,true]]),false);
 assert.equal(boundedBackupRecords(Array.from({length:12001},(_,i)=>['k'+i,1])),false);
});
test('checksum, scope, stale preview and changed context reject restoration',async()=>{
 const m=await setup(),dest=new Map();let allowed=true;const b=host(m,dest,()=>({...context(),hostileEngagement:!allowed})),x=await b.exportBackup();
 const broken=JSON.parse(x.bytes);broken.body+=' ';assert.equal((await b.previewRestore(JSON.stringify(broken))).ok,false);
 const first=await b.previewRestore(x.bytes),second=await b.previewRestore(x.bytes);assert.equal((await b.confirmRestore(first)).ok,false);
 assert.equal((await b.confirmRestore(second)).ok,false);
 const p=await b.previewRestore(x.bytes);allowed=false;assert.equal((await b.confirmRestore(p)).reason,'context');assert.equal(dest.size,0);
});
