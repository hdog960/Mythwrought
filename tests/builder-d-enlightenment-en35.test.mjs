import test from 'node:test';
import assert from 'node:assert/strict';
import {getEn35Buildings} from '../src/building-pool/builder-d-enlightenment/en35-buildings.mjs';
import {getEn35SunshardSuccessor} from '../src/building-pool/builder-d-enlightenment/en35-sunshard-successor.mjs';
import {getEn34EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en35-brambletail-relocation.mjs';
import {getEn33Buildings} from '../src/building-pool/builder-d-enlightenment/en33-buildings.mjs';
import {getEn28EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en29-storage-relocation.mjs';
import {getEn34Buildings} from '../src/building-pool/builder-d-enlightenment/en34-buildings.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
const points=(b,volume)=>b.voxels.filter(v=>volume||v.kind==='floor').map(v=>volume?[v.x,v.y,v.z]:[v.x,v.z]);
function normalized(p){const low=p[0].map((_,i)=>Math.min(...p.map(x=>x[i])));return new Set(p.map(x=>x.map((n,i)=>n-low[i]).join(',')));}
function similarity(a,b,volume){
 const A=normalized(points(a,volume));let maximum=0;
 for(let i=0;i<8;i++){
  const B=normalized(points(b,volume).map(p=>{let x=i>=4?-p[0]:p[0],z=p.at(-1);for(let j=0;j<i%4;j++)[x,z]=[-z,x];return volume?[x,p[1],z]:[x,z]}));
  let same=0;for(const x of A)if(B.has(x))same++;
  maximum=Math.max(maximum,same/(A.size+B.size-same));
 }return maximum;
}
function checkSource(b,expected){
 const [cells,area,reached,rooms,windows,doors,piers]=expected;
 const m=new Map(b.voxels.map(v=>[key(v.x,v.y,v.z),v]));assert.equal(m.size,cells);assert.equal(b.voxels.length,cells);
 assert.equal(b.rooms.length,rooms);assert.equal(b.sourceSupportAudits.length,piers);
 assert.equal(b.openings.filter(o=>o.type==='window').length,windows);
 const entrances=b.openings.filter(o=>o.type!=='window');assert.equal(entrances.length,doors);
 const floor=b.voxels.filter(v=>v.kind==='floor');assert.equal(floor.length,area);
 for(const v of floor){assert.equal(m.get(key(v.x,0,v.z))?.kind,'foundation');assert.equal(m.get(key(v.x,6,v.z))?.role,'full oak deck');assert.equal(m.get(key(v.x,7,v.z))?.role,'deck-backed roof covering');}
 const clear=new Set(floor.filter(v=>[2,3,4].every(y=>!m.has(key(v.x,y,v.z)))).map(v=>key(v.x,1,v.z)));
 const e=entrances.find(o=>o.type==='entrance'),q=[[e.x,e.z]],seen=new Set([key(e.x,1,e.z)]);assert.ok(clear.has(key(e.x,1,e.z)));
 for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,k=key(X,1,Z);if(clear.has(k)&&!seen.has(k)){seen.add(k);q.push([X,Z]);}}}
 assert.equal(seen.size,reached);assert.equal(seen.size,clear.size);for(const t of [...b.routeTargets,...entrances])assert.ok(seen.has(key(t.x,1,t.z)));
 assert.equal(b.worldPlaced,false);assert.equal(b.creatorApproval,false);
}
test('EN35 two new originals retain independent traversable geometry',()=>{
 const [a,b]=getEn35Buildings();assert.equal(a.id,'r2:pet-shop:enchanted-forest:small:01');assert.equal(b.id,'r2:potion-shop:desert:small:03');
 checkSource(a,[3268,642,460,4,29,8,8]);checkSource(b,[4476,900,674,4,30,8,9]);
 for(const volume of [false,true])assert.ok(similarity(a,b,volume)<.85);
});
test('Sunshard successor preserves original identity and resolves Dunepaw conflict',()=>{
 const original=getEn33Buildings().find(b=>b.id==='r2:magic-shop:desert:small:03'),dunepaw=getEn28EffectiveBuildings().find(b=>b.id==='r2:pet-shop:desert:small:03'),successor=getEn35SunshardSuccessor();
 assert.equal(successor.id,original.id);assert.equal(successor.architecturalSuccessor.quotaDelta,0);
 checkSource(successor,[5022,1018,770,6,34,12,12]);
 for(const volume of [false,true]){assert.ok(similarity(original,dunepaw,volume)>=.85);assert.ok(similarity(successor,dunepaw,volume)<.85);}
 const doors=auditEn13Pairs(successor,{resolvePack2BuilderAsset});assert.equal(doors.length,6);assert.ok(doors.every(x=>x.qualified));
});
test('Brambletail only relocates the obstructing cabinet and qualifies its affected pair',()=>{
 const original=getEn34Buildings()[0],effective=getEn34EffectiveBuildings()[0];
 assert.equal(effective.id,original.id);assert.equal(effective.fixtureRelocation.quotaDelta,0);
 const before=new Map(original.voxels.map(v=>[key(v.x,v.y,v.z),v])),after=new Map(effective.voxels.map(v=>[key(v.x,v.y,v.z),v]));
 assert.equal(before.size,after.size);assert.deepEqual([...before.keys()].filter(k=>!after.has(k)),['14,2,36']);assert.deepEqual([...after.keys()].filter(k=>!before.has(k)),['16,2,38']);
 for(const [k,v] of before)if(after.has(k))assert.deepEqual(after.get(k),v);
 checkSource(effective,[3784,755,557,4,36,8,8]);
 const selected=effective.openings.filter(o=>o.type==='internal-doorway'&&o.z===34&&[14,15].includes(o.x));
 const [pair]=auditEn13Pairs({...effective,openings:selected},{resolvePack2BuilderAsset},['internal-doorway']);assert.equal(pair.qualified,true);
});
