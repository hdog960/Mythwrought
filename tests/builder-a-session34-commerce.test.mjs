import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession34} from '../src/building-pool/builder-a/session34-commerce.mjs';
test('S34 original source invariants',()=>{const bs=getBuilderASession34();assert.deepEqual(bs.map(b=>b.id),["r2:pet-shop:desert:medium:03","r2:bakery:temperate:medium:04"]);assert.deepEqual(bs.map(b=>b.voxels.length),[6607,6749]);for(const b of bs){const m=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));assert.equal(m.size,b.voxels.length);for(const v of b.voxels)if(v.y===7)assert.equal(m.get([v.x,6,v.z].join(',')).material,'pack2:013');for(const o of b.openings.filter(o=>o.type!=='window'))for(let y=2;y<=4;y++)assert.ok(!m.has([o.x,y,o.z].join(',')));}});
