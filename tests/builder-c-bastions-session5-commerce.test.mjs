import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession05Commerce} from '../src/building-pool/builder-c-bastions/session5-commerce.mjs';
import {checkCommerce} from './builder-c-bastions-session4-commerce.test.mjs';
for(const b of getBuilderCSession05Commerce())test(b.id,()=>checkCommerce(b,assert));
