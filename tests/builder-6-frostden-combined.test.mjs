import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getBuilder6FrostdenComposedCandidate} from '../src/building-pool/builder-6/frostden-composed.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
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
const overlap=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+1e-7&&a[i]<b[i+3]-1e-7);
test('Frostden corrected static producer clearance',()=>{const bp=getBuilder6FrostdenComposedCandidate(),shapes=JSON.parse(readFileSync(new URL('../docs/building-pool/builder-c-bastions/session32-door-shapes.json',import.meta.url),'utf8')).results,d=shapes.find(r=>r.id===bp.id);assert.equal(d.version,'S31 doorway successor');const [r]=qualifyCombined([bp],[d],resolvePack4BuilderBlueprint,getResidentialFurniture,getShopFixture,orientedParts);assert.equal(r.conflicts.length,0);assert.deepEqual(r.counts,{"pack4Solid":3378820,"pack5Solid":364520,"pack4Pair":112907,"pack5Pair":676,"crossPack":25064,"pack4Door":92544,"pack5Door":9984,"pack4Sweep":3856,"pack5Sweep":416});let pierDoor=0,pierSweep=0;for(const v of bp.voxels.filter(v=>v.role==='S46 early bounded roof bearing pier'))for(const [key,boxes] of [['door',d.boxes],['sweep',d.sweeps]])for(const b of boxes){if(key==='door')pierDoor++;else pierSweep++;assert.ok(!overlap([v.x,v.y,v.z,v.x+1,v.y+1,v.z+1],b));}assert.equal(pierDoor,6912);assert.equal(pierSweep,288);});
