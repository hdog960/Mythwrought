import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session03Services} from '../src/building-pool/builder-2/session03-services.mjs';
test('two owned service originals',()=>{const b=getBuilder2Session03Services();assert.deepEqual(b.map(x=>x.id),["r1:farm-barn:enchanted-forest:small:002","r1:fishing-lodge:snow:small:003"]);for(const p of b){assert.equal(new Set(p.placements.map(x=>x.at.join(','))).size,p.placements.length);assert.equal(p.liveIntegration,false);assert.ok(p.walkable.length>0);}});
