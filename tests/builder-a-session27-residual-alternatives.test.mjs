import test from 'node:test';
import assert from 'node:assert/strict';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
import {reinforceDeck} from '../src/building-pool/builder-a/session12-support-successors.mjs';
import {getBuilderASession22} from '../src/building-pool/builder-a/session22-commerce.mjs';
import {getBuilderASession23} from '../src/building-pool/builder-a/session23-commerce.mjs';
import {getBuilderASession24} from '../src/building-pool/builder-a/session24-commerce.mjs';
test('S27 bounded alternative bearing audit preserves original constraints',()=>{const b=[getBuilderASession22().find(v=>v.category==='general-store'),getBuilderASession23().find(v=>v.category==='pet-shop'),getBuilderASession24().find(v=>v.category==='potion-shop')].map(v=>reinforceDeck(v).blueprint);assert.deepEqual(b.map(v=>auditResidualAlternatives(v).residual.length),[5,1,7]);});
