import {getBuilderCSession31Commerce} from '../src/building-pool/builder-c-bastions/session31-commerce.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
const shift=(b,at)=>b.map((v,i)=>v+at[i%3]), key=at=>at.join(','), overlap=(a,b)=>a[3]>b[0]+1e-7&&a[0]<b[3]-1e-7&&a[4]>b[1]+1e-7&&a[1]<b[4]-1e-7&&a[5]>b[2]+1e-7&&a[2]<b[5]-1e-7;
const canonical=boxes=>boxes.map(b=>b.map(x=>Math.round(x*1e7)).join(',')).sort().join('|');
export function qualifyAlternates(shapes){
 return getBuilderCSession31Commerce().map((bp,i)=>{
  const d=shapes[i];if(d.id!==bp.id||d.unresolved.length||!d.exteriorClear)throw Error('door scope');
  const fixed=bp.voxels.filter(v=>['pack1:002','pack2:013'].includes(v.material)),support=new Set(fixed.map(v=>key([v.x,v.y,v.z]))),solids=fixed.map(v=>[v.x,v.y,v.z,v.x+1,v.y+1,v.z+1]);
  function actual(v,yaw){const at=[v.x,v.y,v.z];if(v.material.startsWith('pack4:')){const p=pack4BuilderPlacement({at,asset:v.material,orientation:yaw});return {supported:p.supportAt===null||support.has(key(p.supportAt)),boxes:p.physical.collision.map(b=>shift(b,at))};}
   const desc=v.material==='pack5:084'?getResidentialFurniture(v.material,'scholar-oak-stack'):getShopFixture(v.material,v.material==='pack5:086'?'ledger-service':'curio-arcade');return {supported:support.has(key([v.x,v.y-1,v.z])),boxes:orientedParts(desc,yaw).flatMap(p=>p.collisionBoxes.map(b=>shift(b,p.cell.map((n,j)=>n+at[j]))))};}
  const fixtures=bp.voxels.filter(v=>/^pack[45]:/.test(v.material)).map(v=>({v,yaw:v.orientation??0,...actual(v,v.orientation??0)}));if(fixtures.some(f=>!f.supported))throw Error('baseline support');
  let choices=[],attempts=[],counts={solid:0,fixture:0,door:0,sweep:0};
  for(const f of fixtures.filter(f=>f.v.orientation===undefined&&f.v.kind==='fixture')){
   for(const yaw of [1,2,3]){
    const next=actual(f.v,yaw);if(!next.supported||canonical(next.boxes)===canonical(f.boxes)){attempts.push({at:[f.v.x,f.v.y,f.v.z],yaw,reason:!next.supported?'unsupported':'identical collision geometry'});continue;}
    let conflicts=0;for(const a of next.boxes){for(const b of solids){counts.solid++;if(overlap(a,b))conflicts++;}for(const g of fixtures)if(g!==f)for(const b of g.boxes){counts.fixture++;if(overlap(a,b))conflicts++;}for(const b of d.boxes){counts.door++;if(overlap(a,b))conflicts++;}for(const b of d.sweeps){counts.sweep++;if(overlap(a,b))conflicts++;}}
    attempts.push({at:[f.v.x,f.v.y,f.v.z],yaw,conflicts});if(!conflicts){choices.push({at:[f.v.x,f.v.y,f.v.z],material:f.v.material,orientation:yaw,priorOrientation:f.yaw,boxes:next.boxes.length});Object.assign(f,next,{yaw});break;}
   }
  }return {id:bp.id,choices,attempts,counts};
 });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const shapes=JSON.parse(readFileSync(new URL('../docs/building-pool/builder-c-bastions/session34-door-shapes.json',import.meta.url),'utf8')).results;
test('S31 genuine alternate collision orientations',()=>assert.deepEqual(qualifyAlternates(shapes),[{"id":"r2:general-store:desert:small:02","choices":[{"at":[35,2,12],"material":"pack4:059","orientation":1,"priorOrientation":0,"boxes":18},{"at":[43,2,14],"material":"pack4:057","orientation":1,"priorOrientation":0,"boxes":26},{"at":[8,2,17],"material":"pack5:086","orientation":1,"priorOrientation":0,"boxes":26},{"at":[8,2,25],"material":"pack5:087","orientation":1,"priorOrientation":0,"boxes":26},{"at":[37,2,33],"material":"pack4:057","orientation":1,"priorOrientation":0,"boxes":26},{"at":[26,2,36],"material":"pack5:087","orientation":1,"priorOrientation":0,"boxes":26}],"attempts":[{"at":[35,2,12],"yaw":1,"conflicts":0},{"at":[43,2,14],"yaw":1,"conflicts":0},{"at":[8,2,17],"yaw":1,"conflicts":0},{"at":[8,2,25],"yaw":1,"conflicts":0},{"at":[37,2,33],"yaw":1,"conflicts":0},{"at":[26,2,36],"yaw":1,"conflicts":0}],"counts":{"solid":684648,"fixture":49280,"door":17760,"sweep":740}},{"id":"r2:pet-shop:mountain:small:03","choices":[{"at":[9,2,11],"material":"pack5:086","orientation":1,"priorOrientation":0,"boxes":26},{"at":[20,2,12],"material":"pack5:087","orientation":1,"priorOrientation":0,"boxes":26},{"at":[9,2,31],"material":"pack4:059","orientation":1,"priorOrientation":0,"boxes":18},{"at":[24,2,31],"material":"pack4:057","orientation":1,"priorOrientation":0,"boxes":26},{"at":[14,2,39],"material":"pack4:059","orientation":1,"priorOrientation":0,"boxes":18},{"at":[41,2,40],"material":"pack4:057","orientation":1,"priorOrientation":0,"boxes":26}],"attempts":[{"at":[9,2,11],"yaw":1,"conflicts":0},{"at":[20,2,12],"yaw":1,"conflicts":0},{"at":[9,2,31],"yaw":1,"conflicts":0},{"at":[24,2,31],"yaw":1,"conflicts":0},{"at":[14,2,39],"yaw":1,"conflicts":0},{"at":[41,2,40],"yaw":1,"conflicts":0}],"counts":{"solid":548100,"fixture":44948,"door":20160,"sweep":840}}]));
