import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn31Buildings} from '../src/building-pool/builder-d-enlightenment/en31-buildings.mjs';
import {getEn30Buildings} from '../src/building-pool/builder-d-enlightenment/en30-buildings.mjs';
import * as pack2 from '../src/builder-assets/pack2.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import {getWorkshopFixture,workshopBoxMesh} from '../src/block-packs/pack-5/workshop-fixtures.mjs';
import {getCivicInterior,civicBoxMesh} from '../src/block-packs/pack-5/civic-interiors.mjs';
const k=(x,y,z)=>[x,y,z].join(',');
test('EN31 original foundations and connected clear floors',()=>{
 for(const [i,b] of getEn31Buildings().entries()){
 const m=new Map(b.voxels.map(v=>[k(v.x,v.y,v.z),v]));assert.equal(m.size,[3767,3259][i]);assert.equal(m.size,b.voxels.length);assert.equal(b.worldPlaced,false);
 const f=b.voxels.filter(v=>v.kind==='floor');assert.equal(f.length,[751,649][i]);
 const clear=new Set(f.filter(v=>![2,3,4].some(y=>m.has(k(v.x,y,v.z)))).map(v=>[v.x,v.z].join(',')));
 const e=b.openings.find(o=>o.type==='entrance'),start=[e.x,e.z].join(',');assert.ok(clear.has(start));const q=[start],seen=new Set(q);
 for(let j=0;j<q.length;j++){const [x,z]=q[j].split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=[x+dx,z+dz].join(',');if(clear.has(p)&&!seen.has(p)){seen.add(p);q.push(p);}}}
 assert.equal(seen.size,clear.size);assert.equal(seen.size,[554,477][i]);for(const t of b.routeTargets)assert.ok(seen.has([t.x,t.z].join(',')));
 for(const v of f){assert.equal(m.get(k(v.x,0,v.z)).kind,'foundation');assert.equal(m.get(k(v.x,6,v.z)).role,'full oak deck');assert.equal(m.get(k(v.x,7,v.z)).role,'deck-backed roof covering');}
 }
});
test('EN30 original paired doors and specialist producer geometry',()=>{
 for(const b of getEn30Buildings()){const d=auditEn13Pairs(b,pack2);assert.equal(d.length,4);assert.ok(d.every(x=>x.qualified&&x.largestClosedProjectedGap<.56));}
 const oven=getWorkshopFixture('pack5:090','ashstone-bake-oven');assert.equal(oven.parts[0].collisionBoxes.length,18);assert.equal(workshopBoxMesh(oven).vertexCount,432);
 const desk=getCivicInterior('pack5:091','cartographers-oak-desk');assert.equal(desk.parts[0].collisionBoxes.length,19);assert.equal(civicBoxMesh(desk).vertexCount,456);
 const [a,b]=getEn30Buildings();assert.equal(a.voxels.filter(v=>v.material==='pack5:090').length,1);assert.equal(a.voxels.filter(v=>v.material==='pack5:091').length,2);assert.equal(b.voxels.filter(v=>v.material==='pack5:091').length,1);
});
