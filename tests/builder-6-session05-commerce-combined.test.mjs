import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getBuilder6Session03Originals} from '../src/building-pool/builder-6/session03-commerce.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {getWorkshopFixture} from '../src/block-packs/pack-5/workshop-fixtures.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
function qualifyCombined(rows, shapes, resolvePack4BuilderBlueprint, getResidentialFurniture, getShopFixture, orientedParts) {
const overlap=(a,b)=>a[3]>b[0]+1e-7&&a[0]<b[3]-1e-7&&a[4]>b[1]+1e-7&&a[1]<b[4]-1e-7&&a[5]>b[2]+1e-7&&a[2]<b[5]-1e-7,shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
return rows.map(bp=>{
const placements=bp.voxels.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation??0,orientationProvenance:v.orientation===undefined?'default-preview-only':'authored'})),fixedSupportCells=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)).map(v=>[v.x,v.y,v.z]);
const q=resolvePack4BuilderBlueprint({id:bp.id,placements},{fixedSupportCells,requireSupport:true});if(!q.allMountsSupported)throw Error('unsupported mount '+bp.id);
const a=q.placements.map(v=>({at:v.at,pack:4,boxes:v.physical.collision.map(b=>shift(b,v.at))})),b=bp.voxels.filter(v=>v.material.startsWith('pack5:')).map(v=>({at:[v.x,v.y,v.z],pack:5,boxes:orientedParts(v.material==='pack5:084'?getResidentialFurniture(v.material,'scholar-oak-stack'):getShopFixture(v.material,v.material==='pack5:086'?'ledger-service':'curio-arcade'),v.orientation??0).flatMap(part=>part.collisionBoxes.map(b=>shift(b,part.cell.map((n,i)=>n+[v.x,v.y,v.z][i]))))}));
const solids=bp.voxels.filter(v=>['pack1:002','pack2:013'].includes(v.material)).map(v=>({at:[v.x,v.y,v.z],box:[v.x,v.y,v.z,v.x+1,v.y+1,v.z+1]})),counts={pack4Solid:0,pack5Solid:0,pack4Pair:0,pack5Pair:0,crossPack:0,pack4Door:0,pack5Door:0,pack4Sweep:0,pack5Sweep:0},conflicts=[];
const d=shapes.find(s=>s.id===bp.id);if(!d||d.unresolved.length||!d.exteriorClear)throw Error('door source mismatch '+bp.id);
const all=[...a,...b];for(const f of all)for(const x of f.boxes){for(const s of solids){counts[f.pack===4?'pack4Solid':'pack5Solid']++;if(overlap(x,s.box))conflicts.push({kind:'solid',pack:f.pack,fixture:f.at,solid:s.at,box:x});}for(const y of d.boxes){counts[f.pack===4?'pack4Door':'pack5Door']++;if(overlap(x,y))conflicts.push({kind:'door',pack:f.pack,at:f.at,fixture:x,door:y})}for(const y of d.sweeps){counts[f.pack===4?'pack4Sweep':'pack5Sweep']++;if(overlap(x,y))conflicts.push({kind:'sweep',pack:f.pack,at:f.at,fixture:x,sweep:y})}}
for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const f=all[i],g=all[j],k=f.pack!==g.pack?'crossPack':f.pack===4?'pack4Pair':'pack5Pair';for(const x of f.boxes)for(const y of g.boxes){counts[k]++;if(overlap(x,y))conflicts.push({kind:k,a:f.at,b:g.at,boxA:x,boxB:y})}}
return {id:bp.id,solids:solids.length,pack4Anchors:a.length,pack5Anchors:b.length,doorPairs:d.pairs,counts,conflicts};
});}
test('S03 commerce combined physical evidence',()=>{const shapes=JSON.parse(readFileSync(new URL('../docs/building-pool/builder-6/session05-commerce-door-shapes.json',import.meta.url),'utf8')).results;const expected=JSON.parse(readFileSync(new URL('../docs/building-pool/builder-6/session05-commerce-combined.json',import.meta.url),'utf8')).results;const getShop=(id,variant)=>id==='pack5:090'?getWorkshopFixture(id,'ashstone-bake-oven'):getShopFixture(id,variant);assert.deepEqual(qualifyCombined(getBuilder6Session03Originals(),shapes,resolvePack4BuilderBlueprint,getResidentialFurniture,getShop,orientedParts),expected);assert.ok(expected.every(r=>r.conflicts.length===0));});
