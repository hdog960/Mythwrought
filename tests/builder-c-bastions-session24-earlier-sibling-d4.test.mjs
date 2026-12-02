import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession04Commerce} from '../src/building-pool/builder-c-bastions/session4-commerce.mjs';
import {getBuilderCSession05Commerce} from '../src/building-pool/builder-c-bastions/session5-commerce.mjs';
import {getBuilderCSession06Commerce} from '../src/building-pool/builder-c-bastions/session6-commerce.mjs';
import {getBuilderCSession07Commerce} from '../src/building-pool/builder-c-bastions/session7-commerce.mjs';
import {getBuilderCSession08Commerce} from '../src/building-pool/builder-c-bastions/session8-commerce.mjs';
import {getBuilderCSession09Commerce} from '../src/building-pool/builder-c-bastions/session9-commerce.mjs';
import {getBuilderCSession23Commerce} from '../src/building-pool/builder-c-bastions/session23-commerce.mjs';
import {getBuilderCSession24Commerce} from '../src/building-pool/builder-c-bastions/session24-commerce.mjs';
import {occupiedD4} from '../src/building-pool/builder-c-bastions/session12-d4.mjs';
export function s24EarlierSiblingPairs(){const changed=[...getBuilderCSession23Commerce(),...getBuilderCSession24Commerce()],earlier=[...getBuilderCSession04Commerce(),...getBuilderCSession05Commerce(),...getBuilderCSession06Commerce(),...getBuilderCSession07Commerce(),...getBuilderCSession08Commerce(),...getBuilderCSession09Commerce()];return changed.flatMap(a=>earlier.map(b=>({a:a.id,b:b.id,score:occupiedD4(a,b)})));}
test('S23/S24 originals against S4–9 occupied geometry',()=>{const pairs=s24EarlierSiblingPairs();assert.equal(pairs.length,48);for(const p of pairs)assert.ok(p.score<.85,p.a+' '+p.b+' '+p.score);});
