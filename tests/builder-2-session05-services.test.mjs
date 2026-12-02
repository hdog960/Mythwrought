import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session05Services} from '../src/building-pool/builder-2/session05-services.mjs';
test('S05 owned originals',()=>{const b=getBuilder2Session05Services();assert.deepEqual(b.map(x=>x.id),["r1:farm-barn:temperate:medium:004","r1:fishing-lodge:desert:medium:003"]);for(const p of b){assert.equal(new Set(p.placements.map(x=>x.at.join(','))).size,p.placements.length);assert.ok(p.walkable.length);assert.equal(p.liveIntegration,false);}});
