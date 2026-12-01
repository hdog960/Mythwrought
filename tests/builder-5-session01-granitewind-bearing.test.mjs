import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reinforceBuilder5Granitewind} from '../src/building-pool/builder-5/session01-granitewind-bearing.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('Builder 5 Granitewind exact bounded support evidence',()=>{const shapes=read('../docs/building-pool/builder-c-bastions/session32-door-shapes.json').results;const [out]=reinforceBuilder5Granitewind(shapes);const expected=read('../docs/building-pool/builder-5/session01-granitewind-bearing.json').result;assert.deepEqual(out.evidence,expected);assert.ok(out.evidence.before.over5>out.evidence.after.over5);assert.equal(out.blueprint.id,'r2:market-square:mountain:large:01');assert.equal(out.evidence.quotaDelta,0);});
