import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn37Buildings} from '../src/building-pool/builder-d-enlightenment/en37-buildings.mjs';
import {getEn36Buildings} from '../src/building-pool/builder-d-enlightenment/en36-buildings.mjs';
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
test('EN37 original coordinate plans remain unique and traversable',()=>{
 const [a,b]=getEn37Buildings();assert.equal(a.id,'r2:general-store:enchanted-forest:medium:04');assert.equal(b.id,'r2:pet-shop:mountain:medium:03');
 check(a,7061,1470,1163,5,46,10,16);check(b,9544,2003,1609,5,50,10,18);
});
test('EN36 actual paired door regression: five Mossspring and six Oakharbor pairs',()=>{
 const [a,b]=getEn36Buildings();
 for(const [bp,n] of [[a,5],[b,6]]){const pairs=auditEn13Pairs(bp,{resolvePack2BuilderAsset});assert.equal(pairs.length,n);assert.ok(pairs.every(p=>p.qualified));assert.ok(pairs.every(p=>p.largestClosedProjectedGap<.56));}
});
