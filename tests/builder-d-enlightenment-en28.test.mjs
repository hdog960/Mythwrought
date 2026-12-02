import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn28Buildings} from '../src/building-pool/builder-d-enlightenment/en28-buildings.mjs';
import {getEn27Buildings} from '../src/building-pool/builder-d-enlightenment/en27-buildings.mjs';
import {getEn27EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en28-display-relocation.mjs';
import * as pack2 from '../src/builder-assets/pack2.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import {getCivicInterior,civicBoxMesh} from '../src/block-packs/pack-5/civic-interiors.mjs';
const k=(x,y,z)=>[x,y,z].join(',');
test('EN28 original source geometry and connected floor',()=>{
 for(const [i,b] of getEn28Buildings().entries()){
 const m=new Map(b.voxels.map(v=>[k(v.x,v.y,v.z),v]));assert.equal(m.size,[3803,3848][i]);assert.equal(m.size,b.voxels.length);assert.equal(b.worldPlaced,false);
 const f=b.voxels.filter(v=>v.kind==='floor');assert.equal(f.length,[761,781][i]);
 const clear=new Set(f.filter(v=>!m.has(k(v.x,2,v.z))&&!m.has(k(v.x,3,v.z))).map(v=>[v.x,v.z].join(',')));
 const e=b.openings.find(o=>o.type==='entrance'),start=[e.x,e.z].join(',');assert.ok(clear.has(start));const q=[start],seen=new Set(q);
 for(let j=0;j<q.length;j++){const [x,z]=q[j].split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=[x+dx,z+dz].join(',');if(clear.has(p)&&!seen.has(p)){seen.add(p);q.push(p);}}}
 assert.equal(seen.size,clear.size);assert.equal(seen.size,[565,593][i]);for(const t of b.routeTargets)assert.ok(seen.has([t.x,t.z].join(',')));
 for(const v of f){assert.equal(m.get(k(v.x,0,v.z)).kind,'foundation');assert.equal(m.get(k(v.x,6,v.z)).role,'full oak deck');assert.equal(m.get(k(v.x,7,v.z)).role,'deck-backed roof covering');}
 }
});
test('Mintglass successor preserves original except one display and repairs failed pair',()=>{
 const a=getEn27Buildings()[1],b=getEn27EffectiveBuildings()[1];assert.equal(a.id,b.id);assert.equal(a.voxels.length,b.voxels.length);
 const cells=new Set(b.voxels.map(v=>JSON.stringify(v)));assert.equal(a.voxels.filter(v=>cells.has(JSON.stringify(v))).length,2831);assert.deepEqual(b.openings,a.openings);assert.deepEqual(b.routeTargets,a.routeTargets);
 const d=auditEn13Pairs({...b,openings:b.openings.filter(o=>o.type==='internal-doorway'&&o.x===22&&[24,25].includes(o.z))},pack2,['internal-doorway']);assert.equal(d.length,1);assert.ok(d[0].qualified&&d[0].largestClosedProjectedGap<.56);
});
test('Actual civic workspace descriptor and source mesh',()=>{const d=getCivicInterior('pack5:091','cartographers-oak-desk');assert.equal(d.parts.length,1);assert.equal(d.parts[0].collisionBoxes.length,19);assert.equal(civicBoxMesh(d).vertexCount,456);});
