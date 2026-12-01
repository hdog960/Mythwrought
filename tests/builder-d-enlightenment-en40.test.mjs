import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn40Buildings} from '../src/building-pool/builder-d-enlightenment/en40-buildings.mjs';
import {getEn39Buildings} from '../src/building-pool/builder-d-enlightenment/en39-buildings.mjs';
import {getEn39EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en40-alderflask-relocation.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
const k=(x,y,z)=>[x,y,z].join(',');
function check(b,cells,area,reach,rooms,windows,doors,piers){
 const m=new Map(b.voxels.map(v=>[k(v.x,v.y,v.z),v]));assert.equal(m.size,cells);assert.equal(b.voxels.length,cells);assert.equal(b.rooms.length,rooms);assert.equal(b.sourceSupportAudits.length,piers);
 assert.equal(b.openings.filter(o=>o.type==='window').length,windows);
 const openings=b.openings.filter(o=>o.type!=='window');assert.equal(openings.length,doors);
 const floor=b.voxels.filter(v=>v.kind==='floor');assert.equal(floor.length,area);
 for(const v of floor){assert.equal(m.get(k(v.x,0,v.z))?.kind,'foundation');assert.equal(m.get(k(v.x,6,v.z))?.role,'full oak deck');assert.equal(m.get(k(v.x,7,v.z))?.role,'deck-backed roof covering');}
 const clear=new Set(floor.filter(v=>[2,3,4].every(y=>!m.has(k(v.x,y,v.z)))).map(v=>k(v.x,1,v.z)));
 const e=openings.find(o=>o.type==='entrance'),q=[[e.x,e.z]],seen=new Set([k(e.x,1,e.z)]);assert.ok(clear.has(k(e.x,1,e.z)));
 for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,s=k(X,1,Z);if(clear.has(s)&&!seen.has(s)){seen.add(s);q.push([X,Z]);}}}
 assert.equal(seen.size,reach);assert.equal(seen.size,clear.size);for(const t of [...b.routeTargets,...openings])assert.ok(seen.has(k(t.x,1,t.z)));
 assert.equal(b.worldPlaced,false);assert.equal(b.creatorApproval,false);
}
test('EN40 original coordinate plans remain unique and traversable',()=>{
 const [a,b]=getEn40Buildings();assert.equal(a.id,'r2:magic-shop:mountain:medium:03');assert.equal(b.id,'r2:bakery:desert:medium:02');
 check(a,9639,2017,1613,6,52,12,16);check(b,9467,1981,1584,6,51,12,16);
 assert.equal(b.voxels.filter(v=>v.material==='pack5:090'&&v.role==='oven').length,1);
});
test('Alderflask preserves original and relocates only the obstructing cabinet',()=>{
 const a=getEn39Buildings()[1],b=getEn39EffectiveBuildings()[1];assert.equal(a.id,b.id);assert.equal(b.fixtureRelocation.quotaDelta,0);
 const before=new Map(a.voxels.map(v=>[k(v.x,v.y,v.z),v])),after=new Map(b.voxels.map(v=>[k(v.x,v.y,v.z),v]));
 assert.deepEqual([...before.keys()].filter(s=>!after.has(s)),['42,2,45']);assert.deepEqual([...after.keys()].filter(s=>!before.has(s)),['47,2,45']);
 for(const [s,v] of before)if(after.has(s))assert.deepEqual(after.get(s),v);
 check(b,9459,1979,1582,6,51,12,17);
 const openings=b.openings.filter(o=>o.type==='internal-doorway'&&o.x===40&&[45,46].includes(o.z));const [p]=auditEn13Pairs({...b,openings},{resolvePack2BuilderAsset},['internal-doorway']);assert.equal(p.qualified,true);
});
