import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn23Buildings} from '../src/building-pool/builder-d-enlightenment/en23-buildings.mjs';
import {getEn23EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en24-oven-correction.mjs';
import {getEn24Buildings} from '../src/building-pool/builder-d-enlightenment/en24-buildings.mjs';
import {getEn24EffectiveBuildings} from '../src/building-pool/builder-d-enlightenment/en24-cabinet-relocation.mjs';
import {getWorkshopFixture,workshopBoxMesh} from '../src/block-packs/pack-5/workshop-fixtures.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import * as pack2 from '../src/builder-assets/pack2.mjs';
import {resolvePack1BuilderFamily,pack1BuilderPlacementPlan} from '../src/block-packs/pack-1/builder-handoff.mjs';
import {planPack3BuilderStructure} from '../src/builder-assets/pack3.mjs';
test('EN24 oven successor preserves source coordinates and resolves actual oven producer',()=>{
 const original=getEn23Buildings()[0],b=getEn23EffectiveBuildings()[0];
 assert.equal(b.id,original.id);assert.equal(b.specialistCorrection.quotaDelta,0);
 assert.equal(b.voxels.length,original.voxels.length);
 const changed=b.voxels.filter((v,i)=>JSON.stringify(v)!==JSON.stringify(original.voxels[i]));
 assert.equal(changed.length,1);assert.equal(changed[0].material,'pack5:090');
 assert.equal(original.voxels.find(v=>v.role==='oven').material,'pack5:089');
 const v=changed[0],d=getWorkshopFixture(v.material,'ashstone-bake-oven'),m=workshopBoxMesh(d),gap=Math.min(...d.parts[0].collisionBoxes.map(b=>b[1]));
 assert.equal(d.parts[0].collisionBoxes.length,18);assert.equal(m.vertexCount,432);assert.equal(gap,.04);
 assert.equal(b.voxels.find(q=>q.x===v.x&&q.y===v.y-1&&q.z===v.z).material,'pack2:013');
 const boxes=d.parts[0].collisionBoxes.map(b=>b.map((n,i)=>n+[v.x,v.y-gap,v.z][i%3]));
 assert.equal(boxes.filter(b=>Math.abs(b[1]-v.y)<1e-6&&b[3]>b[0]&&b[5]>b[2]).length,1);
 const minY=Math.min(...Array.from(m.positions).filter((_,i)=>i%3===1));assert.ok(Math.abs(minY-gap)<1e-6);
});
test('EN24 cabinet relocation preserves identity and affected static door pair',()=>{
 const original=getEn24Buildings()[0],b=getEn24EffectiveBuildings()[0];
 assert.equal(b.id,original.id);assert.equal(b.voxels.length,original.voxels.length);assert.equal(b.fixtureRelocation.quotaDelta,0);
 assert.deepEqual(b.fixtureRelocation.added.map(v=>[v.x,v.y,v.z]),[[8,2,34]]);
 const r=auditEn13Pairs({...b,openings:b.openings.filter(o=>o.type==='internal-doorway'&&o.x===17&&[37,38].includes(o.z))},pack2);
 assert.equal(r.length,1);assert.ok(r[0].qualified);
});
test('EN23 effective actual foundation/deck/roof producers',()=>{
 const a=resolvePack1BuilderFamily('pack1:002');assert.equal(a.id,10);
 for(const [i,b] of getEn23EffectiveBuildings().entries()){
 const map=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v])),foundation=b.voxels.filter(v=>v.kind==='foundation'),roof=b.voxels.filter(v=>v.role==='deck-backed roof covering'),woods=b.voxels.filter(v=>v.material==='pack2:013');
 assert.equal(foundation.length,[533,1532][i]);assert.equal(roof.length,foundation.length);
 for(const v of foundation){const q=pack1BuilderPlacementPlan(a.id,{cell:[v.x,v.y,v.z]});assert.ok(q.ok&&q.canonicalSchema1Only);assert.equal(map.get([v.x,v.y+1,v.z].join(',')).material,'pack2:013');}
 const w=pack2.planPack2BuilderStructure(woods.map(v=>({at:[v.x,v.y,v.z],asset:v.material})),{maxCells:woods.length});assert.equal(w.cells.length,[1631,4242][i]);assert.equal(w.worldBoxes.length,w.cells.length);
 const r=planPack3BuilderStructure(roof.map(v=>({at:[v.x,v.y,v.z],asset:v.material})));assert.equal(r.cells.length,roof.length);assert.equal(r.worldBoxes.length,[4797,13788][i]);for(const c of r.cells){assert.equal(c.blockId,109);assert.equal(map.get([c.at[0],c.at[1]-1,c.at[2]].join(',')).role,'full oak deck');assert.ok(c.shape.boxes.some(q=>q[1]===0&&q[3]>q[0]&&q[5]>q[2]));}
 }
});
