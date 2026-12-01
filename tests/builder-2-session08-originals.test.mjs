import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session08Originals} from '../src/building-pool/builder-2/session08-originals.mjs';
const rows=[{"id":"r1:farm-barn:desert:large:002","title":"Sunthresh Three-Ridge Granary","placements":11544,"walk":2448,"rooms":10,"portals":10,"windows":54,"foundations":2974,"posts":105},{"id":"r1:harbor-office:temperate:large:003","title":"Tidewillow Split-Quay Customs Court","placements":10787,"walk":2265,"rooms":10,"portals":10,"windows":50,"foundations":2765,"posts":95}];
test('S08 two fixed owned originals',()=>{const b=getBuilder2Session08Originals();assert.deepEqual(b.map(x=>x.id),rows.map(x=>x.id));for(let i=0;i<b.length;i++){const p=b[i];assert.equal(p.placements.length,rows[i].placements);assert.equal(new Set(p.placements.map(x=>x.at.join(','))).size,p.placements.length);assert.equal(p.walkable.length,rows[i].walk);assert.equal(p.worldPlacement,false);assert.equal(p.liveIntegration,false);}});
