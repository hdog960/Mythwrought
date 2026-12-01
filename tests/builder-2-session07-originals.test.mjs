import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder2Session07Originals} from '../src/building-pool/builder-2/session07-originals.mjs';
import {getBuilder2Session06Successors} from '../src/building-pool/builder-2/session06-successors.mjs';
import {normalizedD4} from '../src/building-pool/builder-2/protected-d4.mjs';
const rows=[{"id":"r1:bathhouse:temperate:large:003","title":"Willowcairn Crescent Bath Exchange","placements":10123,"walk":2157,"rooms":8,"portals":8,"windows":48,"foundations":2622,"posts":70},{"id":"r1:fishing-lodge:temperate:large:003","title":"Reedcrown Four-Reach Net Guild","placements":8477,"walk":1711,"rooms":9,"portals":9,"windows":42,"foundations":2130,"posts":95}];
test('S07 fixed exclusive originals and changed mutual geometry',()=>{const b=getBuilder2Session07Originals();assert.deepEqual(b.map(x=>x.id),rows.map(x=>x.id));for(let i=0;i<b.length;i++){const p=b[i];assert.equal(p.placements.length,rows[i].placements);assert.equal(new Set(p.placements.map(x=>x.at.join(','))).size,p.placements.length);assert.equal(p.walkable.length,rows[i].walk);assert.equal(p.worldPlacement,false);assert.equal(p.liveIntegration,false);for(const q of [...getBuilder2Session06Successors(),...b.slice(0,i)])for(const mode of ['floor','volume'])assert.ok(normalizedD4(p,q,mode)<=.85);}});
