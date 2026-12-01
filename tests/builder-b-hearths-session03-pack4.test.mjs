import test from 'node:test';
import assert from 'node:assert/strict';
import {getHearthsSession03Houses} from '../src/building-pool/builder-b-hearths/session03-houses.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
test('S03 actual Pack4 source shape, authored yaw and required source mount',()=>{let count=0,mounts=0;for(const b of getHearthsSession03Houses()){const v=new Map(b.placements.map(p=>[p.at.join(','),p]));for(const p of b.placements.filter(p=>p.asset.startsWith('pack4:'))){const q=pack4BuilderPlacement(p);assert.ok(q.physical.visible.length&&q.physical.selection.length);if(q.supportAt){assert.ok(v.has(q.supportAt.join(',')),JSON.stringify(q.supportAt));mounts++;}count++;}}assert.equal(count,48);assert.equal(mounts,14);});
