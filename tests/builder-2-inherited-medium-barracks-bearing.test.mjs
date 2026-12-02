import test from 'node:test';
import assert from 'node:assert/strict';
import {repairMediumBarracksBearing} from '../src/building-pool/builder-2/inherited-medium-barracks-bearing.mjs';
test('medium barracks repair refuses foreign identity',()=>assert.throws(()=>repairMediumBarracksBearing({id:'foreign'}),/ownership fence/));
