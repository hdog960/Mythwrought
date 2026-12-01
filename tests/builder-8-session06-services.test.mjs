import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder8Session06Services} from '../src/building-pool/builder-8/session06-services.mjs';
import {getBuilder8Session05Services} from '../src/building-pool/builder-8/session05-services.mjs';
import {inspectThornbridlePens} from '../src/building-pool/builder-8/session06-pen-semantics.mjs';
const expected=[{"id":"r1:farm-barn:temperate:medium:003","title":"Alderthresh Forked Harvest Barn","placements":10248,"walk":1582,"rooms":9,"portals":9,"windows":34,"roofProfiles":["entry","main-spine","west-store","east-store","grain-vault","crop-store","loading"]},{"id":"r1:bathhouse:enchanted-forest:medium:004","title":"Moonbloom Recessed Court Bathhouse","placements":10699,"walk":1634,"rooms":9,"portals":9,"windows":40,"roofProfiles":["entry","main-spine","west-changing","east-changing","rest-wing","linen","quiet"]}];
test('S06 unique originals and backed roof source',()=>{for(const [i,b] of getBuilder8Session06Services().entries()){const e=expected[i],m=new Map(b.placements.map(p=>[p.at.join(','),p]));assert.equal(b.id,e.id);assert.equal(m.size,e.placements);assert.equal(b.walkable.length,e.walk);assert.equal(b.portals.length,e.portals);assert.equal(b.worldPlacement,false);assert.equal(b.liveIntegration,false);for(const p of b.placements.filter(p=>p.role==='roof'))assert.equal(m.get([p.at[0],p.at[1]-1,p.at[2]].join(',')).asset,'pack2:013');for(const [x,y,z] of b.walkable){assert.ok(m.has([x,y-1,z].join(',')));for(let j=0;j<3;j++)assert.ok(!m.has([x,y+j,z].join(',')));}}});
test('three distinct dry pen programs',()=>{const p=inspectThornbridlePens(getBuilder8Session05Services()[0]);assert.equal(p.pens.length,3);for(let x of p.pens){assert.equal(x.opening.length,6);assert.ok(x.usable>0);}});

