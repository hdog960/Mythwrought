import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder8Session02Services} from '../src/building-pool/builder-8/session02-services.mjs';
const expected=[{"id":"r1:farm-barn:desert:small:003","title":"Sunthresh Forked Grain Barn","placements":3522,"walk":626,"rooms":5,"portals":5,"found":836,"windows":20},{"id":"r1:greenhouse:desert:small:003","title":"Dunefrond Split Nursery","placements":3842,"walk":702,"rooms":6,"portals":6,"found":924,"windows":20}];
test('B8 S02 independent service designs preserve exact coordinate and route counts',()=>{for(const [i,b] of getBuilder8Session02Services().entries()){const e=expected[i];assert.equal(b.id,e.id);assert.equal(b.placements.length,e.placements);assert.equal(b.walkable.length,e.walk);assert.equal(b.rooms.length,e.rooms);assert.equal(b.portals.length,e.portals);assert.equal(b.worldPlacement,false);assert.equal(b.liveIntegration,false);const cells=new Set(b.placements.map(v=>v.at.join(',')));assert.equal(cells.size,e.placements);for(const [x,y,z] of b.walkable){assert.ok(cells.has([x,y-1,z].join(',')));for(let j=0;j<3;j++)assert.ok(!cells.has([x,y+j,z].join(',')));}}});

