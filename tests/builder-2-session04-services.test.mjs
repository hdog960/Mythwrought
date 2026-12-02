import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session04Services} from '../src/building-pool/builder-2/session04-services.mjs';
test('S04 owned originals',()=>{const b=getBuilder2Session04Services();assert.deepEqual(b.map(x=>x.id),["r1:harbor-office:snow:small:003","r1:greenhouse:enchanted-forest:small:002"]);for(const p of b){assert.equal(new Set(p.placements.map(x=>x.at.join(','))).size,p.placements.length);assert.ok(p.walkable.length);assert.equal(p.liveIntegration,false);}});
