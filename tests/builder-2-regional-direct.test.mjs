import test from 'node:test';
import assert from 'node:assert/strict';
import {insertRegionalCell} from '../src/building-pool/builder-2/regional-direct-index.mjs';
test('out of order insertion merges adjacent exact codes and rejects duplicate',()=>{const a=[];for(const n of [2,0,1,4,3])insertRegionalCell(a,n,7);assert.deepEqual(a,[[0,5,7]]);insertRegionalCell(a,5,8);assert.deepEqual(a,[[0,5,7],[5,6,8]]);assert.throws(()=>insertRegionalCell(a,2,7),/duplicate/);});
