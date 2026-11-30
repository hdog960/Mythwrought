import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn32Buildings} from '../src/building-pool/builder-d-enlightenment/en32-buildings.mjs';
import {getEn31Buildings} from '../src/building-pool/builder-d-enlightenment/en31-buildings.mjs';
import * as pack2 from '../src/builder-assets/pack2.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import {getCivicInterior,civicBoxMesh} from '../src/block-packs/pack-5/civic-interiors.mjs';
const k=(x,y,z)=>[x,y,z].join(',');
test('EN32 originals preserve grounded connected room geometry',()=>{
 for(const [i,b] of getEn32Buildings().entries()){
 const m=new Map(b.voxels.map(v=>[k(v.x,v.y,v.z),v]));assert.equal(m.size,[3459,3947][i]);assert.equal(m.size,b.voxels.length);
 const f=b.voxels.filter(v=>v.kind==='floor');assert.equal(f.length,[684,790][i]);
 const clear=new Set(f.filter(v=>![2,3,4].some(y=>m.has(k(v.x,y,v.z)))).map(v=>[v.x,v.z].join(',')));
 const e=b.openings.find(o=>o.type==='entrance'),start=[e.x,e.z].join(',');assert.ok(clear.has(start));const q=[start],seen=new Set(q);
 for(let j=0;j<q.length;j++){const [x,z]=q[j].split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=[x+dx,z+dz].join(',');if(clear.has(p)&&!seen.has(p)){seen.add(p);q.push(p);}}}
 assert.equal(seen.size,clear.size);assert.equal(seen.size,[497,587][i]);for(const t of b.routeTargets)assert.ok(seen.has([t.x,t.z].join(',')));
 for(const v of f){assert.equal(m.get(k(v.x,0,v.z)).kind,'foundation');assert.equal(m.get(k(v.x,6,v.z)).role,'full oak deck');assert.equal(m.get(k(v.x,7,v.z)).role,'deck-backed roof covering');}
 }
});
test('EN31 original static paired doors and civic workspace geometry',()=>{
 for(const b of getEn31Buildings()){const d=auditEn13Pairs(b,pack2);assert.equal(d.length,4);assert.ok(d.every(x=>x.qualified&&x.largestClosedProjectedGap<.56));}
 const desk=getCivicInterior('pack5:091','cartographers-oak-desk');assert.equal(desk.parts[0].collisionBoxes.length,19);assert.equal(civicBoxMesh(desk).vertexCount,456);
 const b=getEn31Buildings()[1];assert.deepEqual(b.voxels.filter(v=>v.material==='pack5:091').map(v=>[v.x,v.y,v.z]),[[22,2,13],[27,2,24]]);
});
