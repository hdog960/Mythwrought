import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession23Commerce} from '../src/building-pool/builder-c-bastions/session23-commerce.mjs';
import {getBuilderCSession24Commerce} from '../src/building-pool/builder-c-bastions/session24-commerce.mjs';
import {occupiedD4} from '../src/building-pool/builder-c-bastions/session12-d4.mjs';
export function s24ImmediateSiblingPairs(){const fresh=getBuilderCSession24Commerce(),prior=getBuilderCSession23Commerce();return [[fresh[0],fresh[1]],...fresh.flatMap(a=>prior.map(b=>[a,b]))].map(([a,b])=>({a:a.id,b:b.id,score:occupiedD4(a,b)}));}
test('S24 originals against immediate siblings',()=>{const pairs=s24ImmediateSiblingPairs();assert.equal(pairs.length,5);for(const p of pairs)assert.ok(p.score<.85,p.a+' '+p.b);});
