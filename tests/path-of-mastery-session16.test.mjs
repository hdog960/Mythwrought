import test from 'node:test';
import assert from 'node:assert/strict';
import {SKILLS} from '../src/path-of-mastery/registry.mjs';
import {COMPLETE_TREES} from '../src/path-of-mastery/complete-trees.mjs';
import {createProtectedFixtureSpecialization} from '../src/path-of-mastery/protected-specialization.mjs';
import {createAllTreeRespec,sameAllocationSnapshot} from '../src/path-of-mastery/all-tree-respec.mjs';
import {createDurableFixtureLedger} from '../src/path-of-mastery/durable-ledger.mjs';
const scope='fixture:pm16',ids=SKILLS.map(s=>s.id);
async function setup(){
 let raw=null,alloc=Object.fromEntries(ids.map(id=>[id,null])),mode='normal',combat=false,writes=0;
 const readContext=()=>({scope,mode:'survival',writable:true,inCombat:combat,hostileEngagement:combat});
 const ledgerPort={read:()=>raw,compareExchange(e,n){if(e!==raw)return false;raw=n;return true;}};
 const ledger=createDurableFixtureLedger({scope,storage:ledgerPort,readContext,rules:ids.map((skill,i)=>({source:'s'+i,skill,amount:4946060,verify:x=>x}))});
 const snapshot=()=>({ledger:raw,allocations:{...alloc}});
 const storage={readAllocationSet:snapshot,compareExchangeAllocationSet(e,n){if(!sameAllocationSnapshot(e,snapshot())||combat||mode==='refuse')return false;if(mode==='throw-before')throw Error('abort');alloc={...n.allocations};writes++;if(mode==='throw-after')throw Error('uncertain');return true;}};
 const engine=id=>{const d=COMPLETE_TREES.find(x=>x.definition.skill===id);return createProtectedFixtureSpecialization({scope,definition:d.definition,typedEffects:d.typedEffects,readContext,readLevel:()=>99,storage:{read:()=>alloc[id],compareExchange(e,n){if(alloc[id]!==e)return false;alloc[id]=n;return true;}}});};
 for(let i=0;i<ids.length;i++){await ledger.award('s'+i,1);const e=engine(ids[i]).engine;assert.equal((await e.purchase('foundation',0)).ok,true);assert.equal((await e.savePreset('Original',1)).ok,true);}
 const open=()=>createAllTreeRespec({scope,ledger,storage,readContext,definitions:COMPLETE_TREES});
 return {open,ledger,engine,snapshot,mode:v=>{mode=v;},combat:v=>{combat=v;},writes:()=>writes,corrupt:id=>{alloc[id]='bad';}};
}
test('24 tree atomic reset preserves actual ledger, levels, named presets and prior allocation bytes',async()=>{
 const f=await setup(),before=f.snapshot(),batch=f.open(),p=await batch.preview();assert.equal(p.ok,true);assert.equal(p.trees,24);assert.equal(p.refund,24);assert.equal(f.writes(),0);
 assert.equal((await batch.confirm({...p})).reason,'invalid-preview');const fresh=await batch.preview();assert.equal((await batch.confirm(fresh)).ok,true);assert.equal(f.writes(),1);assert.equal(f.snapshot().ledger,before.ledger);
 for(const id of ids){const v=await f.engine(id).engine.read();assert.equal(v.view.level,99);assert.equal(v.view.spent,0);assert.equal(v.view.remaining,32);assert.equal(v.view.presets[0],'Original');assert.equal(v.view.revision,3);assert.equal(JSON.parse(f.snapshot().allocations[id]).backup.body,JSON.parse(before.allocations[id]).primary.body);}
 assert.equal((await batch.confirm(fresh)).reason,'invalid-preview');const empty=await batch.preview();assert.equal(empty.trees,0);assert.equal((await batch.confirm(empty)).ok,true);assert.equal(f.writes(),1);
 const e=f.engine(ids[0]).engine;assert.equal((await e.applyPreset('Original',3)).ok,true);assert.equal((await e.read()).view.spent,1);
});
test('stale ledger, allocation, combat and failed commits do not partially reset',async()=>{
 const f=await setup(),batch=f.open();let p=await batch.preview();await f.ledger.award('s0',2);const changed=f.snapshot();assert.equal((await batch.confirm(p)).reason,'conflict');assert.ok(sameAllocationSnapshot(changed,f.snapshot()));
 p=await batch.preview();await f.engine(ids[2]).engine.purchase('foundation',2);const altered=f.snapshot();assert.equal((await batch.confirm(p)).reason,'conflict');assert.ok(sameAllocationSnapshot(altered,f.snapshot()));
 p=await batch.preview();f.combat(true);assert.equal((await batch.confirm(p)).reason,'context');f.combat(false);
 for(const mode of ['refuse','throw-before']){p=await batch.preview();f.mode(mode);assert.equal((await batch.confirm(p)).ok,false);assert.ok(sameAllocationSnapshot(altered,f.snapshot()));f.mode('normal');}
 assert.equal(f.writes(),0);p=await batch.preview();f.mode('throw-after');assert.equal((await batch.confirm(p)).ok,true);assert.equal(f.writes(),1);
});
test('coherent allocation export is read-only and corruption or close refuses batch',async()=>{
 const f=await setup(),batch=f.open(),before=f.snapshot(),b=await batch.exportAllocationBackup();assert.equal(b.ok,true);assert.equal(b.completeWorldBackup,false);
 const parsed=JSON.parse(b.bytes);assert.equal(parsed.scope,scope);assert.equal(parsed.ledger,before.ledger);assert.ok(ids.every(id=>parsed.allocations[id]===before.allocations[id]));assert.equal(f.writes(),0);
 const p=await batch.preview();batch.close();assert.equal((await batch.confirm(p)).ok,false);assert.ok(sameAllocationSnapshot(before,f.snapshot()));
 f.corrupt(ids[4]);const fresh=f.open();assert.equal((await fresh.preview()).ok,false);assert.equal((await fresh.exportAllocationBackup()).ok,false);assert.equal(f.writes(),0);
});
