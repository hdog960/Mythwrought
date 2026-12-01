import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder1Session06Services} from '../src/building-pool/builder-1/session06-services.mjs';
test('owned S06 originals',()=>{const b=getBuilder1Session06Services();assert.deepEqual(b.map(p=>p.id),["r1:farm-barn:desert:medium:003","r1:greenhouse:desert:medium:003"]);for(const p of b){assert.equal(p.worldPlacement,false);assert.equal(new Set(p.placements.map(v=>v.at.join(','))).size,p.placements.length);assert.ok(p.portals.every(v=>p.walkable.some(c=>c.join(',')===v.at.join(','))));}});
