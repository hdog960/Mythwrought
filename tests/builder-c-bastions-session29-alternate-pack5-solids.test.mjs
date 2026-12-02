import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession22Commerce} from '../src/building-pool/builder-c-bastions/session22-commerce.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
const overlap=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+1e-7&&a[i]<b[i+3]-1e-7),shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
export function checkS22AlternatePack5Solids(assert){return getBuilderCSession22Commerce().map(bp=>{
const solidV=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)),fixedSupportCells=solidV.map(v=>[v.x,v.y,v.z]),solids=solidV.map(v=>({at:[v.x,v.y,v.z],box:[v.x,v.y,v.z,v.x+1,v.y+1,v.z+1]}));
const rows=bp.voxels.filter(v=>v.material.startsWith('pack4:')).map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation??0}));const q=resolvePack4BuilderBlueprint({id:bp.id,placements:rows},{fixedSupportCells,requireSupport:true});assert.equal(q.placements.length,rows.length);
const pack4=q.placements.map(v=>({at:v.at,boxes:v.physical.collision.map(b=>shift(b,v.at))}));
const groups=bp.voxels.filter(v=>v.material.startsWith('pack5:')).map(v=>[0,1,2,3].map(yaw=>({at:[v.x,v.y,v.z],asset:v.material,yaw,boxes:orientedParts(v.material==='pack5:084'?getResidentialFurniture(v.material,'scholar-oak-stack'):getShopFixture(v.material,v.material==='pack5:086'?'ledger-service':'curio-arcade'),yaw).flatMap(part=>part.collisionBoxes.map(b=>shift(b,part.cell.map((n,i)=>n+[v.x,v.y,v.z][i]))))})));
const alternatives=groups.flat().filter(v=>v.yaw!==0);let solidComparisons=0,pack5PairComparisons=0,crossPackComparisons=0;const conflicts=[];for(const v of alternatives){for(const a of v.boxes)for(const s of solids){solidComparisons++;if(overlap(a,s.box))conflicts.push({kind:'solid',at:v.at,yaw:v.yaw,other:s.at});}for(const w of pack4)for(const a of v.boxes)for(const b of w.boxes){crossPackComparisons++;if(overlap(a,b))conflicts.push({kind:'cross-pack',at:v.at,yaw:v.yaw,other:w.at});}}
for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++)for(const v of groups[i])for(const w of groups[j]){if(v.yaw===0&&w.yaw===0)continue;for(const a of v.boxes)for(const b of w.boxes){pack5PairComparisons++;if(overlap(a,b))conflicts.push({kind:'pack5-pair',at:v.at,yaw:v.yaw,other:w.at,otherYaw:w.yaw});}}
return {id:bp.id,alternates:alternatives.length,solids:solids.length,solidComparisons,pack5PairComparisons,crossPackComparisons,conflicts};});}
test('S22 alternate Pack5 solid and remaining fixture combinations',()=>assert.deepEqual(checkS22AlternatePack5Solids(assert),[{"id":"r2:jeweler:enchanted-forest:small:04","alternates":9,"solids":4781,"solidComparisons":1118754,"pack5PairComparisons":30420,"crossPackComparisons":81900,"conflicts":[]},{"id":"r2:tailor:snow:large:03","alternates":9,"solids":12743,"solidComparisons":2981862,"pack5PairComparisons":30420,"crossPackComparisons":169416,"conflicts":[]}]));
