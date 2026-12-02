import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn36Buildings} from '../src/building-pool/builder-d-enlightenment/en36-buildings.mjs';
import {getEn35Buildings} from '../src/building-pool/builder-d-enlightenment/en35-buildings.mjs';
import {getEn35EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en36-fernmantle-relocation.mjs';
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
test('EN36 two distinct new originals retain traversable coordinate plans',()=>{
 const [a,b]=getEn36Buildings();assert.equal(a.id,'r2:potion-shop:enchanted-forest:small:01');assert.equal(b.id,'r2:general-store:temperate:medium:03');
 check(a,5037,1008,748,5,36,10,10);check(b,9995,2111,1712,6,53,12,17);
});
test('Fernmantle relocation changes only the obstructing display and restores affected pair',()=>{
 const original=getEn35Buildings()[0],effective=getEn35EffectiveBuildings()[0];
 assert.equal(effective.id,original.id);assert.equal(effective.fixtureRelocation.quotaDelta,0);
 const before=new Map(original.voxels.map(v=>[k(v.x,v.y,v.z),v])),after=new Map(effective.voxels.map(v=>[k(v.x,v.y,v.z),v]));
 assert.equal(before.size,after.size);assert.deepEqual([...before.keys()].filter(x=>!after.has(x)),['32,2,20']);assert.deepEqual([...after.keys()].filter(x=>!before.has(x)),['37,2,20']);
 for(const [x,v] of before)if(after.has(x))assert.deepEqual(after.get(x),v);
 check(effective,3268,642,460,4,29,8,8);
 const selected=effective.openings.filter(o=>o.type==='internal-doorway'&&o.x===30&&[20,21].includes(o.z));
 const [pair]=auditEn13Pairs({...effective,openings:selected},{resolvePack2BuilderAsset},['internal-doorway']);assert.equal(pair.qualified,true);
});
