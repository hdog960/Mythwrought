import test from 'node:test';
import assert from 'node:assert/strict';
import {createDurableFixtureLedger} from '../src/path-of-mastery/durable-ledger.mjs';
import {createMultiFixtureReplay} from '../src/path-of-mastery/multi-replay.mjs';
const scope='fixture:pm15';
const context=()=>({scope,mode:'survival',writable:true});
function memory(){let raw=null,behavior='normal';return {read:()=>raw,compareExchange(e,n){if(raw!==e)return false;if(behavior==='refuse')return false;raw=n;if(behavior==='after')throw Error('uncertain');return true;},set(v){raw=v;},mode(v){behavior=v;}};}
const fixed={source:'mine',skill:'pm:mining',amount:50,verify:x=>x};
const variable={source:'ore',skill:'pm:mining',maxAmount:100,verify:x=>x};
const host=(storage,rules=[fixed,variable],readContext=context)=>createDurableFixtureLedger({scope,rules,storage,readContext});
test('mixed variable and fixed receipts retain exact XP and reject replay, gaps and invalid amounts',async()=>{
 const m=memory(),l=host(m);assert.equal((await l.award('mine',1)).applied,50);
 assert.equal((await l.award('ore',{sequence:1,amount:12})).applied,12);
 assert.equal((await l.award('ore',{sequence:2,amount:97})).applied,97);
 assert.equal((await l.award('ore',{sequence:2,amount:1})).reason,'duplicate');
 assert.equal((await l.award('ore',{sequence:4,amount:1})).reason,'gap');
 for(const amount of [0,-1,101,1.5,NaN,Infinity])assert.equal((await l.award('ore',{sequence:3,amount})).reason,'unverified');
 assert.equal((await l.award('ore',3)).reason,'unverified');
 const v=await host(m).read();assert.equal(v.progress.xp['pm:mining'],159);assert.equal(v.progress.revision,3);assert.equal(v.progress.cursors.ore,2);
 assert.equal((await host(m,[fixed]).read()).kind,'corrupt');
});
test('uncertain commit readback, conflict, world scope and cap retain sequence authority',async()=>{
 const m=memory(),r={source:'rare',skill:'pm:attack',maxAmount:4946060,verify:x=>x},l=host(m,[r]);
 m.mode('after');assert.equal((await l.award('rare',{sequence:1,amount:4946059})).applied,4946059);
 m.mode('refuse');assert.equal((await l.award('rare',{sequence:2,amount:10})).reason,'conflict');
 m.mode('normal');assert.equal((await l.award('rare',{sequence:2,amount:10})).applied,1);
 assert.equal((await l.award('rare',{sequence:3,amount:20})).applied,0);
 assert.equal((await l.read()).progress.cursors.rare,3);
 const blocked=host(m,[r],()=>({...context(),mode:'creative'}));assert.equal((await blocked.award('rare',{sequence:4,amount:1})).reason,'context-or-source');
 assert.equal((await l.read()).progress.xp['pm:attack'],4946060);
});
test('explicit fixed upgrade preserves XP, cursor, revision and previous-good recovery',async()=>{
 const m=memory(),old=host(m,[fixed]);await old.award('mine',1);await old.award('mine',2);
 const original=m.read(),l=host(m);assert.equal((await l.read()).kind,'corrupt');
 const preview=await l.previewFixedUpgrade();assert.equal(preview.original,original);assert.equal(m.read(),original);
 assert.equal((await l.upgradeFixed('wrong')).reason,'conflict');
 assert.equal((await host(m,[{...fixed,amount:51},variable]).previewFixedUpgrade()).ok,false);
 const u=await l.upgradeFixed(preview.original);assert.equal(u.ok,true);assert.equal(u.original,original);assert.equal(u.progress.xp['pm:mining'],100);assert.equal(u.progress.revision,2);assert.equal(u.progress.cursors.mine,2);assert.equal(u.progress.cursors.ore,0);
 assert.equal((await l.award('mine',2)).reason,'duplicate');
 assert.equal((await l.award('ore',{sequence:1,amount:7})).applied,7);
 const pair=JSON.parse(m.read());pair.primary='damaged';m.set(JSON.stringify(pair));
 assert.equal((await l.read()).kind,'recovery');
 assert.equal((await l.restoreBackup(false)).ok,false);
 assert.equal((await l.restoreBackup(true)).ok,true);
 assert.equal((await l.read()).kind,'sealed');assert.equal((await l.read()).progress.xp['pm:mining'],100);
 assert.equal((await l.award('ore',{sequence:1,amount:7})).reason,'sealed');
});
test('variable replay accepts retained owner records only, not caller-selected XP amounts',async()=>{
 const m=memory(),events=[{producer:'ore',sequence:1,semantic:'natural:1',amount:17},{producer:'ore',sequence:2,semantic:'natural:2',amount:99}];
 const producers=[{source:'ore',skill:'pm:mining',maxAmount:100,event:seq=>events[seq-1]??null}];
 const open=()=>createMultiFixtureReplay({scope,storage:m,readContext:context,producers});
 assert.equal((await open().replayNext('ore',999)).applied,17);
 assert.equal((await open().replayNext('ore')).applied,99);
 assert.equal((await open().replayNext('ore')).reason,'empty-outbox');
 events.push({producer:'ore',sequence:3,semantic:'natural:3',amount:101});
 assert.equal((await open().replayNext('ore')).reason,'corrupt-outbox');
 events[2]={producer:'ore',sequence:4,semantic:'natural:3',amount:1};
 assert.equal((await open().replayNext('ore')).reason,'corrupt-outbox');
 assert.equal((await open().read()).progress.xp['pm:mining'],116);
});
test('legacy fixed-only v2 bytes stay exact, no implicit change of stored policy',async()=>{
 const m=memory(),l=host(m,[fixed]);await l.award('mine',1);
 const pair=JSON.parse(m.read()),body=JSON.parse(JSON.parse(pair.primary).body);
 assert.equal(body.version,2);assert.equal(body.policy,JSON.stringify([['mine','pm:mining',50]]));assert.equal(Object.hasOwn(body,'totals'),false);
 assert.equal((await l.previewFixedUpgrade()).ok,false);assert.equal((await l.read()).progress.xp['pm:mining'],50);
});
