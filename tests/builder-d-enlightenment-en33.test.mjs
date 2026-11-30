import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn33Buildings} from '../src/building-pool/builder-d-enlightenment/en33-buildings.mjs';
import {getEn32Buildings} from '../src/building-pool/builder-d-enlightenment/en32-buildings.mjs';
import {getEn32EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en33-workspace-relocation.mjs';
import * as pack2 from '../src/builder-assets/pack2.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
const k=(x,y,z)=>[x,y,z].join(',');
test('EN33 original construction and clear room routes',()=>{
 for(const [i,b] of getEn33Buildings().entries()){
 const m=new Map(b.voxels.map(v=>[k(v.x,v.y,v.z),v]));assert.equal(m.size,[3971,4000][i]);assert.equal(m.size,b.voxels.length);
 const f=b.voxels.filter(v=>v.kind==='floor');assert.equal(f.length,[807,818][i]);
 const clear=new Set(f.filter(v=>![2,3,4].some(y=>m.has(k(v.x,y,v.z)))).map(v=>[v.x,v.z].join(',')));
 const e=b.openings.find(o=>o.type==='entrance'),start=[e.x,e.z].join(',');assert.ok(clear.has(start));const q=[start],seen=new Set(q);
 for(let j=0;j<q.length;j++){const [x,z]=q[j].split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=[x+dx,z+dz].join(',');if(clear.has(p)&&!seen.has(p)){seen.add(p);q.push(p);}}}
 assert.equal(seen.size,clear.size);assert.equal(seen.size,[615,629][i]);for(const t of b.routeTargets)assert.ok(seen.has([t.x,t.z].join(',')));
 for(const v of f){assert.equal(m.get(k(v.x,0,v.z)).kind,'foundation');assert.equal(m.get(k(v.x,6,v.z)).role,'full oak deck');assert.equal(m.get(k(v.x,7,v.z)).role,'deck-backed roof covering');}
 }
});
test('Saffronflint workspace successor preserves identity and repairs affected pair',()=>{
 const a=getEn32Buildings()[1],b=getEn32EffectiveBuildings()[1];assert.equal(a.id,b.id);assert.equal(a.voxels.length,b.voxels.length);
 const cells=new Set(b.voxels.map(v=>JSON.stringify(v)));assert.equal(a.voxels.filter(v=>cells.has(JSON.stringify(v))).length,3946);assert.deepEqual(b.openings,a.openings);assert.deepEqual(b.routeTargets,a.routeTargets);
 const d=auditEn13Pairs({...b,openings:b.openings.filter(o=>o.type==='internal-doorway'&&o.z===16&&[26,27].includes(o.x))},pack2,['internal-doorway']);assert.equal(d.length,1);assert.ok(d[0].qualified&&d[0].largestClosedProjectedGap<.56);
});
