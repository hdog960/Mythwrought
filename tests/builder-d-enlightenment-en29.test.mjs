import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn29Buildings} from '../src/building-pool/builder-d-enlightenment/en29-buildings.mjs';
import {getEn28Buildings} from '../src/building-pool/builder-d-enlightenment/en28-buildings.mjs';
import {getEn28EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en29-storage-relocation.mjs';
import * as pack2 from '../src/builder-assets/pack2.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import {getCivicInterior,civicBoxMesh} from '../src/block-packs/pack-5/civic-interiors.mjs';
const k=(x,y,z)=>[x,y,z].join(',');
test('EN29 original source geometry and connected floor',()=>{
 for(const [i,b] of getEn29Buildings().entries()){
 const m=new Map(b.voxels.map(v=>[k(v.x,v.y,v.z),v]));assert.equal(m.size,[3855,3294][i]);assert.equal(m.size,b.voxels.length);assert.equal(b.worldPlaced,false);
 const f=b.voxels.filter(v=>v.kind==='floor');assert.equal(f.length,[783,659][i]);
 const clear=new Set(f.filter(v=>![2,3,4].some(y=>m.has(k(v.x,y,v.z)))).map(v=>[v.x,v.z].join(',')));
 const e=b.openings.find(o=>o.type==='entrance'),start=[e.x,e.z].join(',');assert.ok(clear.has(start));const q=[start],seen=new Set(q);
 for(let j=0;j<q.length;j++){const [x,z]=q[j].split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=[x+dx,z+dz].join(',');if(clear.has(p)&&!seen.has(p)){seen.add(p);q.push(p);}}}
 assert.equal(seen.size,clear.size);assert.equal(seen.size,[596,489][i]);for(const t of b.routeTargets)assert.ok(seen.has([t.x,t.z].join(',')));
 for(const v of f){assert.equal(m.get(k(v.x,0,v.z)).kind,'foundation');assert.equal(m.get(k(v.x,6,v.z)).role,'full oak deck');assert.equal(m.get(k(v.x,7,v.z)).role,'deck-backed roof covering');}
 }
});
test('Dunepaw same-ID storage relocation fixes affected doorway',()=>{
 const a=getEn28Buildings()[1],b=getEn28EffectiveBuildings()[1];assert.equal(a.id,b.id);assert.equal(a.voxels.length,b.voxels.length);
 const cells=new Set(b.voxels.map(v=>JSON.stringify(v)));assert.equal(a.voxels.filter(v=>cells.has(JSON.stringify(v))).length,3847);assert.deepEqual(b.openings,a.openings);assert.deepEqual(b.routeTargets,a.routeTargets);
 const d=auditEn13Pairs({...b,openings:b.openings.filter(o=>o.type==='internal-doorway'&&o.x===18&&[27,28].includes(o.z))},pack2,['internal-doorway']);assert.equal(d.length,1);assert.ok(d[0].qualified&&d[0].largestClosedProjectedGap<.56);
});
test('Frostledger civic desk actual descriptor',()=>{const b=getEn28Buildings()[0];assert.ok(b.voxels.some(v=>v.material==='pack5:091'&&v.x===7&&v.y===2&&v.z===18));const d=getCivicInterior('pack5:091','cartographers-oak-desk');assert.equal(d.parts[0].collisionBoxes.length,19);assert.equal(civicBoxMesh(d).vertexCount,456);});
