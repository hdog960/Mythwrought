import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession35} from '../src/building-pool/builder-a/session35-commerce.mjs';
test('S35 original source invariants',()=>{const bs=getBuilderASession35();assert.deepEqual(bs.map(b=>b.id),["r2:magic-shop:temperate:medium:04","r2:pet-shop:enchanted-forest:medium:01"]);assert.deepEqual(bs.map(b=>b.voxels.length),[5794,6683]);for(const b of bs){const m=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));assert.equal(m.size,b.voxels.length);for(const v of b.voxels)if(v.y===7)assert.equal(m.get([v.x,6,v.z].join(',')).material,'pack2:013');for(const o of b.openings.filter(o=>o.type!=='window'))for(let y=2;y<=4;y++)assert.ok(!m.has([o.x,y,o.z].join(',')));}});
