import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session09Originals} from '../src/building-pool/builder-2/session09-originals.mjs';
const rows=[{"id":"r1:greenhouse:mountain:medium:004","title":"Cragglass Stepped Botanical Court","placements":5762,"walk":1150,"rooms":7,"portals":7,"windows":23,"foundations":1444,"posts":65},{"id":"r1:stable:enchanted-forest:medium:001","title":"Fernbrindle Twin-Paddock Relay","placements":6961,"walk":1351,"rooms":9,"portals":9,"windows":31,"foundations":1715,"posts":90}];
test('S09 fixed source-only owned originals',()=>{const b=getBuilder2Session09Originals();assert.deepEqual(b.map(x=>x.id),rows.map(x=>x.id));for(let i=0;i<b.length;i++){const p=b[i];assert.equal(p.placements.length,rows[i].placements);assert.equal(new Set(p.placements.map(x=>x.at.join(','))).size,p.placements.length);assert.equal(p.walkable.length,rows[i].walk);assert.equal(p.worldPlacement,false);assert.equal(p.liveIntegration,false);}});
