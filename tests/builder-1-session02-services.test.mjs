import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder1Session02Services} from '../src/building-pool/builder-1/session02-services.mjs';
test('two owned unique connected original sources',()=>{const b=getBuilder1Session02Services();assert.deepEqual(b.map(x=>x.id),["r1:bathhouse:enchanted-forest:small:002","r1:greenhouse:snow:small:003"]);for(const p of b){assert.equal(p.worldPlacement,false);assert.equal(p.liveIntegration,false);assert.equal(new Set(p.placements.map(v=>v.at.join(','))).size,p.placements.length);assert.ok(p.rooms.length>=4);assert.ok(p.portals.every(v=>p.walkable.some(c=>c.join(',')===v.at.join(','))));assert.ok(p.placements.filter(v=>v.role==='window').length>0);}});
