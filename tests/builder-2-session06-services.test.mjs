import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session06Services} from '../src/building-pool/builder-2/session06-services.mjs';
test('S06 owned originals',()=>{const b=getBuilder2Session06Services();assert.deepEqual(b.map(x=>x.id),["r1:greenhouse:snow:medium:002","r1:harbor-office:desert:medium:003"]);for(const p of b){assert.equal(new Set(p.placements.map(x=>x.at.join(','))).size,p.placements.length);assert.ok(p.walkable.length);assert.equal(p.liveIntegration,false);}});
