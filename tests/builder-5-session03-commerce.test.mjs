import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder5Session03Commerce} from '../src/building-pool/builder-5/session03-commerce.mjs';
import {getBuilder5Session01Commerce} from '../src/building-pool/builder-5/session01-commerce.mjs';
import {getBuilder5Session02Commerce} from '../src/building-pool/builder-5/session02-commerce.mjs';
import {checkCommerce} from './builder-5-session01-commerce.test.mjs';
import {occupiedD4} from '../src/building-pool/builder-c-bastions/session12-d4.mjs';
test('S03 owned apothecaries',()=>{const rows=getBuilder5Session03Commerce();for(const [i,r] of rows.entries()){checkCommerce(r,assert);for(const p of [...getBuilder5Session01Commerce(),...getBuilder5Session02Commerce(),...rows.slice(0,i)])assert.ok(occupiedD4(r,p)<.85);}});
