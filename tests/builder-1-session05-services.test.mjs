import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder1Session05Services} from '../src/building-pool/builder-1/session05-services.mjs';
test('owned S05 original sources',()=>{const b=getBuilder1Session05Services();assert.deepEqual(b.map(p=>p.id),["r1:lighthouse:snow:small:003","r1:harbor-office:snow:medium:002"]);for(const p of b){assert.equal(p.worldPlacement,false);assert.equal(new Set(p.placements.map(v=>v.at.join(','))).size,p.placements.length);assert.ok(p.portals.every(v=>p.walkable.some(c=>c.join(',')===v.at.join(','))));}assert.ok(b[0].placements.some(p=>p.at[1]===20&&p.asset==='live:crystal'));});
