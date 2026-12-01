import test from 'node:test';
import assert from 'node:assert/strict';
import {witnessVeilreachColumn} from '../src/veilreach/native-volume-witnessed-shell.mjs';
const e=(y,delta,id=7)=>({y,delta,id});
test('local collar requires two unique agreeing oriented bounds for each used cell',()=>{
  const events=[e(10,-1),e(20,1,3),e(26,-1),e(30,1,4),e(50,1)];
  const r=witnessVeilreachColumn(events,22,24,true);assert.ok(r.accepted);assert.deepEqual(r.cells,[{y:22,id:3},{y:23,id:3},{y:24,id:3}]);
  assert.deepEqual(witnessVeilreachColumn(events,27,29,true).cells,[{y:27,id:0},{y:28,id:0},{y:29,id:0}]);
  assert.equal(witnessVeilreachColumn(events,9,11,true).reason,'unbracketed');
  assert.equal(witnessVeilreachColumn(events,35,36,true).reason,'conflicting-bracket');
  assert.equal(witnessVeilreachColumn([e(20,1),e(20,1),e(26,-1)],22,24,true).reason,'conflicting-bracket');
  assert.equal(witnessVeilreachColumn([e(20,1,0),e(26,-1)],22,24,true).reason,'missing-style');
  const interior=witnessVeilreachColumn(events,22,29,false);assert.ok(interior.accepted);assert.deepEqual(interior.cells,[{y:22,id:3},{y:29,id:0}]);
  assert.equal(witnessVeilreachColumn([],22,24,true).reason,'unbracketed');
});
