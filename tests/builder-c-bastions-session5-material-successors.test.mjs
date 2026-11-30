import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession05WallSuccessors,getBuilderCSession05BookshopSuccessor} from '../src/building-pool/builder-c-bastions/session5-material-successors.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
export function checkWallBearing(bp,p2,p3,ok){
 const cells=new Map(bp.modules.flatMap(m=>m.cells.map(c=>[key(...c.slice(0,3)),c]))),cache=new Map();
 const shape=ref=>{if(!cache.has(ref))cache.set(ref,ref==='pack2:013'?p2(ref,0).shape.boxes:p3(ref,0).shape.boxes);return cache.get(ref);};
 let checked=0;
 for(const m of bp.modules.filter(m=>/shelter-crest|shelter-ridge/.test(m.role)))for(const [x,y,z,ref] of m.cells){
  const lower=cells.get(key(x,y-1,z));if(!lower||lower[3]!=='pack2:013')continue;
  const lo=shape(lower[3]),hi=shape(ref);
  ok(lo.some(a=>hi.some(b=>a[4]===1&&b[1]===0&&Math.min(a[3],b[3])>Math.max(a[0],b[0])&&Math.min(a[5],b[5])>Math.max(a[2],b[2]))),'missing direct bearing '+key(x,y,z));checked++;
 }
 ok(checked===bp.materialSuccessor.replacedCells,'incorrect scope');return checked;
}
test('S05 actual repaired shelter contact',()=>{let n=0;for(const b of getBuilderCSession05WallSuccessors())n+=checkWallBearing(b,resolvePack2BuilderAsset,resolvePack3BuilderAsset,(v,m)=>assert.ok(v,m));assert.equal(n,244);});
test('S05 bookshelf source family',()=>{const b=getBuilderCSession05BookshopSuccessor();assert.equal(b.voxels.filter(v=>v.material==='pack5:084').length,2);assert.equal(b.voxels.filter(v=>v.material==='pack5:083').length,0);assert.ok(getResidentialFurniture('pack5:084','scholar-oak-stack'));});
