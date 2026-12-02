import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session02Bathhouses} from '../src/building-pool/builder-2/session02-bathhouses.mjs';
test('exact independent owned bathhouse IDs and connected source',()=>{const b=getBuilder2Session02Bathhouses();assert.deepEqual(b.map(x=>x.id),["r1:bathhouse:snow:small:003","r1:bathhouse:desert:medium:003"]);for(const p of b){assert.equal(new Set(p.placements.map(x=>x.at.join(','))).size,p.placements.length);assert.equal(p.worldPlacement,false);assert.equal(p.liveIntegration,false);assert.ok(p.rooms.length>=6);}});
