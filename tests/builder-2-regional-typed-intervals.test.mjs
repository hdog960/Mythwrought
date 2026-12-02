import test from 'node:test';
import assert from 'node:assert/strict';
import {TypedRegionalIntervals} from '../src/building-pool/builder-2/regional-typed-intervals.mjs';
import {insertRegionalCell} from '../src/building-pool/builder-2/regional-direct-index.mjs';
test('typed regional intervals exact max capacity, merges and duplicate refusal',()=>{const t=new TypedRegionalIntervals(),a=[];for(let i=4095;i>=0;i--){t.insert(i,i%2+1);insertRegionalCell(a,i,i%2+1);}assert.equal(t.length,4096);assert.equal(t.capacityBytes,24576);assert.deepEqual([...t.data],a.flat());assert.equal(t.encode().kind,'dense');assert.throws(()=>t.insert(2,1),/duplicate/);const q=new TypedRegionalIntervals();for(const n of [2,0,1,4,3])q.insert(n,7);assert.equal(q.length,1);assert.deepEqual([...q.encode().data],[0,5,7]);});
