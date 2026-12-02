import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession22Moonvine} from '../src/building-pool/builder-c-bastions/session22-moonvine.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
const pierBoxes=bp=>bp.roofBearingSuccessor.increment.piers.flatMap(({x,z})=>[2,3,4,5].map(y=>[x,y,z,x+1,y+1,z+1]));
const overlap=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+1e-7&&a[i]<b[i+3]-1e-7);
const shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
export function checkS22FixtureClearance(assert){return [getBuilderCSession22Moonvine()].map(bp=>{const p=pierBoxes(bp),placements=bp.voxels.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation??0,orientationProvenance:v.orientation===undefined?'default-preview-only':'authored'})),fixedSupportCells=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)).map(v=>[v.x,v.y,v.z]);const q=resolvePack4BuilderBlueprint({id:bp.id,placements},{fixedSupportCells,requireSupport:true});assert.ok(q.allMountsSupported);const box4=q.placements.flatMap(v=>v.physical.collision.map(b=>shift(b,v.at))),box5=bp.voxels.filter(v=>v.material.startsWith('pack5:')).flatMap(v=>orientedParts(v.material==='pack5:084'?getResidentialFurniture(v.material,'scholar-oak-stack'):getShopFixture(v.material,v.material==='pack5:086'?'ledger-service':'curio-arcade'),0).flatMap(part=>part.collisionBoxes.map(b=>shift(b,part.cell.map((n,i)=>n+[v.x,v.y,v.z][i])))));let conflicts=0;for(const a of p)for(const b of [...box4,...box5])if(overlap(a,b))conflicts++;return {id:bp.id,pierCells:p.length,pack4Boxes:box4.length,pack5Boxes:box5.length,pack4Comparisons:p.length*box4.length,pack5Comparisons:p.length*box5.length,conflicts};});}
test('actual S22 Moonvine incremental fixture clearance',()=>{const a=checkS22FixtureClearance(assert);assert.deepEqual(a,[{"id":"r2:market-square:enchanted-forest:medium:03","pierCells":4,"pack4Boxes":431,"pack5Boxes":78,"pack4Comparisons":1724,"pack5Comparisons":312,"conflicts":0}]);for(const x of a)assert.equal(x.conflicts,0);});
