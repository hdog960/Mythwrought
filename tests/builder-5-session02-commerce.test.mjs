import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder5Session02Commerce} from '../src/building-pool/builder-5/session02-commerce.mjs';
import {getBuilder5Session01Commerce} from '../src/building-pool/builder-5/session01-commerce.mjs';
import {checkCommerce} from './builder-5-session01-commerce.test.mjs';
import {occupiedD4} from '../src/building-pool/builder-c-bastions/session12-d4.mjs';
test('B5 S02 authored geometry and scoped D4',()=>{const rows=getBuilder5Session02Commerce();for(const [i,b] of rows.entries()){checkCommerce(b,assert);for(const other of [...getBuilder5Session01Commerce(),...rows.slice(0,i)])assert.ok(occupiedD4(b,other)<.85);}});
