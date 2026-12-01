import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder1Session07Services} from '../src/building-pool/builder-1/session07-services.mjs';
import {normalizedD4} from '../src/building-pool/builder-1/session03-d4.mjs';
test('S07 originals unique cells, connected portals and mutual normalized distinction',()=>{const p=getBuilder1Session07Services();assert.deepEqual(p.map(x=>x.id),["r1:farm-barn:temperate:large:003","r1:greenhouse:mountain:large:003"]);assert.deepEqual(p.map(x=>x.placements.length),[14273,11532]);for(const b of p){assert.equal(b.worldPlacement,false);assert.equal(new Set(b.placements.map(x=>x.at.join(','))).size,b.placements.length);assert.ok(b.portals.every(v=>b.walkable.some(c=>c.join(',')===v.at.join(','))));}assert.ok(normalizedD4(p[0],p[1],'floor')<.85);assert.ok(normalizedD4(p[0],p[1],'volume')<.85);});
