import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession22Commerce} from '../src/building-pool/builder-c-bastions/session22-commerce.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
const overlap=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+1e-7&&a[i]<b[i+3]-1e-7),shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
export function checkS22CrossPack(assert){return getBuilderCSession22Commerce().map(bp=>{const placements=bp.voxels.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation??0,orientationProvenance:v.orientation===undefined?'default-preview-only':'authored'})),fixedSupportCells=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)).map(v=>[v.x,v.y,v.z]);const q=resolvePack4BuilderBlueprint({id:bp.id,placements},{fixedSupportCells,requireSupport:true});assert.ok(q.allMountsSupported);
const a=q.placements.map(v=>({at:v.at,boxes:v.physical.collision.map(b=>shift(b,v.at))})),b=bp.voxels.filter(v=>v.material.startsWith('pack5:')).map(v=>({at:[v.x,v.y,v.z],boxes:orientedParts(v.material==='pack5:084'?getResidentialFurniture(v.material,'scholar-oak-stack'):getShopFixture(v.material,v.material==='pack5:086'?'ledger-service':'curio-arcade'),0).flatMap(part=>part.collisionBoxes.map(b=>shift(b,part.cell.map((n,i)=>n+[v.x,v.y,v.z][i]))))}));
const counts={cross:0,same4:0,same5:0},conflicts=[];function compare(a,b,kind){for(const x of a.boxes)for(const y of b.boxes){counts[kind]++;if(overlap(x,y))conflicts.push({kind,a:a.at,b:b.at,x,y});}}
for(const x of a)for(const y of b)compare(x,y,'cross');for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)compare(a[i],a[j],'same4');for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++)compare(b[i],b[j],'same5');
return {id:bp.id,pack4Placements:a.length,pack5Placements:b.length,counts,conflicts};});}
test('S22 actual distinct fixture pair clearance',()=>{const a=checkS22CrossPack(assert);assert.deepEqual(a,[{"id":"r2:jeweler:enchanted-forest:small:04","pack4Placements":41,"pack5Placements":3,"counts":{"cross":27300,"same4":58979,"same5":2028},"conflicts":[]},{"id":"r2:tailor:snow:large:03","pack4Placements":93,"pack5Placements":3,"counts":{"cross":56472,"same4":257721,"same5":2028},"conflicts":[]}]);for(const x of a)assert.equal(x.conflicts.length,0);});
