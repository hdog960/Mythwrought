import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession22Commerce} from '../src/building-pool/builder-c-bastions/session22-commerce.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
const overlap=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+1e-7&&a[i]<b[i+3]-1e-7),shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
export function checkS22AlternatePack4Solids(assert){return getBuilderCSession22Commerce().map(bp=>{
const solidV=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)),fixedSupportCells=solidV.map(v=>[v.x,v.y,v.z]),solids=solidV.map(v=>({at:[v.x,v.y,v.z],box:[v.x,v.y,v.z,v.x+1,v.y+1,v.z+1]}));
const rows=bp.voxels.filter(v=>v.material.startsWith('pack4:')).map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation??0,unspecified:v.orientation===undefined}));
const base=resolvePack4BuilderBlueprint({id:bp.id,placements:rows},{fixedSupportCells,requireSupport:true});assert.equal(base.placements.length,rows.length);
const groups=rows.map((v,i)=>[{at:v.at,asset:v.asset,yaw:v.orientation,alternate:false,boxes:base.placements[i].physical.collision.map(b=>shift(b,v.at))}]);
for(const yaw of [1,2,3]){const selected=rows.map((v,i)=>({v,i})).filter(r=>r.v.unspecified);const q=resolvePack4BuilderBlueprint({id:bp.id,placements:selected.map(({v})=>({...v,orientation:yaw,orientationProvenance:'candidate-only'}))},{fixedSupportCells,requireSupport:true});assert.equal(q.placements.length,selected.length);q.placements.forEach((v,j)=>groups[selected[j].i].push({at:v.at,asset:v.asset,yaw,alternate:true,boxes:v.physical.collision.map(b=>shift(b,v.at))}));}
const alternatives=groups.flat().filter(v=>v.alternate),pack5=bp.voxels.filter(v=>v.material.startsWith('pack5:')).flatMap(v=>[0,1,2,3].map(yaw=>({at:[v.x,v.y,v.z],asset:v.material,yaw,boxes:orientedParts(v.material==='pack5:084'?getResidentialFurniture(v.material,'scholar-oak-stack'):getShopFixture(v.material,v.material==='pack5:086'?'ledger-service':'curio-arcade'),yaw).flatMap(part=>part.collisionBoxes.map(b=>shift(b,part.cell.map((n,i)=>n+[v.x,v.y,v.z][i]))))})));
let solidComparisons=0,pack4PairComparisons=0,crossPackComparisons=0;const conflicts=[];for(const v of alternatives){for(const a of v.boxes)for(const s of solids){solidComparisons++;if(overlap(a,s.box))conflicts.push({kind:'solid',at:v.at,yaw:v.yaw,other:s.at});}for(const w of pack5)for(const a of v.boxes)for(const b of w.boxes){crossPackComparisons++;if(overlap(a,b))conflicts.push({kind:'cross-pack',at:v.at,yaw:v.yaw,other:w.at,otherYaw:w.yaw});}}
for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++)for(const v of groups[i])for(const w of groups[j]){if(!v.alternate&&!w.alternate)continue;for(const a of v.boxes)for(const b of w.boxes){pack4PairComparisons++;if(overlap(a,b))conflicts.push({kind:'pack4-pair',at:v.at,yaw:v.yaw,other:w.at,otherYaw:w.yaw});}}
return {id:bp.id,alternates:alternatives.length,solids:solids.length,solidComparisons,pack4PairComparisons,crossPackComparisons,conflicts};});}
test('S22 alternate Pack4 solid and fixture combinations',()=>assert.deepEqual(checkS22AlternatePack4Solids(assert),[{"id":"r2:jeweler:enchanted-forest:small:04","alternates":33,"solids":4781,"solidComparisons":2868600,"pack4PairComparisons":361560,"crossPackComparisons":187200,"conflicts":[]},{"id":"r2:tailor:snow:large:03","alternates":57,"solids":12743,"solidComparisons":13533066,"pack4PairComparisons":1281180,"crossPackComparisons":331344,"conflicts":[]}]));
