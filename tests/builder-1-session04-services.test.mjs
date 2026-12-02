import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder1Session04Services} from '../src/building-pool/builder-1/session04-services.mjs';
test('owned S04 original sources',()=>{const b=getBuilder1Session04Services();assert.deepEqual(b.map(p=>p.id),["r1:stable:enchanted-forest:small:002","r1:stable:snow:small:003"]);for(const p of b){assert.equal(p.worldPlacement,false);assert.equal(new Set(p.placements.map(v=>v.at.join(','))).size,p.placements.length);assert.ok(p.portals.every(v=>p.walkable.some(c=>c.join(',')===v.at.join(','))));}});
