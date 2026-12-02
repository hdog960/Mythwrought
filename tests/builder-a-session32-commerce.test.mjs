import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession32} from '../src/building-pool/builder-a/session32-commerce.mjs';
import {ownerIndex} from '../src/building-pool/builder-a/ownership.mjs';
test('S32 original source invariants',()=>{const bs=getBuilderASession32();assert.deepEqual(bs.map(b=>b.id),["r2:pet-shop:enchanted-forest:small:02","r2:bakery:desert:small:04"]);assert.deepEqual(bs.map(b=>b.voxels.length),[3413,4078]);for(const b of bs){assert.equal(ownerIndex(b.biome,b.size,b.variation,5),0);const m=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));assert.equal(m.size,b.voxels.length);for(const v of b.voxels)if(v.y===7)assert.equal(m.get([v.x,6,v.z].join(',')).material,'pack2:013');for(const o of b.openings.filter(o=>o.type!=='window'))for(let y=2;y<=4;y++)assert.ok(!m.has([o.x,y,o.z].join(',')));}});
