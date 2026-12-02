import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session10Originals} from '../src/building-pool/builder-2/session10-originals.mjs';
const rows=[{"id":"r1:bathhouse:mountain:large:003","title":"Frostvein Switchback Bath Court","placements":9004,"walk":1788,"rooms":9,"portals":9,"windows":45,"foundations":2249,"posts":90},{"id":"r1:fishing-lodge:mountain:large:003","title":"Ridgehook Twin-Fan Net Exchange","placements":13524,"walk":2996,"rooms":10,"portals":10,"windows":61,"foundations":3563,"posts":95}];
test('S10 fixed source-only owned originals',()=>{const b=getBuilder2Session10Originals();assert.deepEqual(b.map(x=>x.id),rows.map(x=>x.id));for(let i=0;i<b.length;i++){const p=b[i];assert.equal(p.placements.length,rows[i].placements);assert.equal(new Set(p.placements.map(x=>x.at.join(','))).size,p.placements.length);assert.equal(p.walkable.length,rows[i].walk);assert.equal(p.worldPlacement,false);assert.equal(p.liveIntegration,false);}});
