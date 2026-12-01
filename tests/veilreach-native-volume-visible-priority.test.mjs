import test from 'node:test';
import assert from 'node:assert/strict';
import {veilreachPriorityOwners,orderVeilreachCandidates,prepareVeilreachHybridBank} from '../src/veilreach/native-volume-hybrid.mjs';
test('bounded priorities preserve default order and do not mutate inputs',()=>{
  const candidates=[{r:{key:'c'},distance:2},{r:{key:'b'},distance:1},{r:{key:'a'},distance:1}];
  const keys=xs=>xs.map(x=>x.r.key);
  assert.deepEqual(keys(orderVeilreachCandidates(candidates)),['a','b','c']);
  assert.deepEqual(keys(orderVeilreachCandidates(candidates,['c','b'])),['c','b','a']);
  assert.deepEqual(keys(candidates),['c','b','a']);
  assert.throws(()=>veilreachPriorityOwners(['x','x']));assert.throws(()=>veilreachPriorityOwners(Array.from({length:17},(_,i)=>''+i)));
  assert.throws(()=>veilreachPriorityOwners([null]));const a=['a'],b=veilreachPriorityOwners(a);a.push('b');assert.deepEqual(b,['a']);
});
test('priority is never authority over mask, protection or edited cardinal',()=>{
  const rows=[{key:'mask',cx:0,cz:0,section:5,values:[]},{key:'protected',cx:1,cz:0,section:5,values:[]},{key:'edit',cx:4,cz:4,section:5,values:[]}];
  const priorityOwners=['mask','protected','edit','absent'];
  const g=prepareVeilreachHybridBank({},rows,{x:0,z:0,feet:120},{priorityOwners,masked:new Set(['mask']),protectedOwners:new Set(['protected']),editedTiles:new Set(['5,4'])});
  const r=g.next();assert.equal(r.done,true);assert.deepEqual(r.value.priorityOutcomes.map(x=>x.reason),['physical-mask','protected-owner','edited-neighbor','absent']);assert.equal(r.value.stats.attempts,0);assert.equal(r.value.volumes.length,0);assert.deepEqual(r.value.rows,rows);
});
