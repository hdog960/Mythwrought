import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder1Session03Services} from '../src/building-pool/builder-1/session03-services.mjs';
test('two distinct owned service originals',()=>{const b=getBuilder1Session03Services();assert.deepEqual(b.map(x=>x.id),["r1:fishing-lodge:enchanted-forest:small:002","r1:stable:temperate:small:005"]);for(const p of b){assert.equal(p.worldPlacement,false);assert.equal(p.liveIntegration,false);assert.equal(new Set(p.placements.map(v=>v.at.join(','))).size,p.placements.length);assert.ok(p.portals.every(v=>p.walkable.some(c=>c.join(',')===v.at.join(','))));}});
