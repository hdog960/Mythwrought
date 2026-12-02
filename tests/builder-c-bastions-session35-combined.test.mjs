import {getBuilderCSession33Commerce} from '../src/building-pool/builder-c-bastions/session33-commerce.mjs';
import {getBuilderCSession32Commerce} from '../src/building-pool/builder-c-bastions/session32-commerce.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
const overlap=(a,b)=>a[3]>b[0]+1e-7&&a[0]<b[3]-1e-7&&a[4]>b[1]+1e-7&&a[1]<b[4]-1e-7&&a[5]>b[2]+1e-7&&a[2]<b[5]-1e-7;
const shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
export function checkCombined(){
 const rows=[...getBuilderCSession32Commerce(),...getBuilderCSession33Commerce()];
 return rows.map(bp=>{
 const placements=bp.voxels.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation??0,orientationProvenance:v.orientation===undefined?'default-preview-only':'authored'})),fixedSupportCells=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)).map(v=>[v.x,v.y,v.z]);const q=resolvePack4BuilderBlueprint({id:bp.id,placements},{fixedSupportCells,requireSupport:true});if(!q.allMountsSupported)throw Error('unsupported mount '+bp.id);
 const a=q.placements.map(v=>({at:v.at,pack:4,boxes:v.physical.collision.map(b=>shift(b,v.at))})),b=bp.voxels.filter(v=>v.material.startsWith('pack5:')).map(v=>({at:[v.x,v.y,v.z],pack:5,boxes:orientedParts(v.material==='pack5:084'?getResidentialFurniture(v.material,'scholar-oak-stack'):getShopFixture(v.material,v.material==='pack5:086'?'ledger-service':'curio-arcade'),0).flatMap(part=>part.collisionBoxes.map(b=>shift(b,part.cell.map((n,i)=>n+[v.x,v.y,v.z][i]))))}));
 const solids=bp.voxels.filter(v=>['pack1:002','pack2:013'].includes(v.material)).map(v=>({at:[v.x,v.y,v.z],box:[v.x,v.y,v.z,v.x+1,v.y+1,v.z+1]})),counts={pack4Solid:0,pack5Solid:0,pack4Pair:0,pack5Pair:0,crossPack:0},conflicts=[];
 for(const f of [...a,...b])for(const x of f.boxes)for(const s of solids){counts[f.pack===4?'pack4Solid':'pack5Solid']++;if(overlap(x,s.box))conflicts.push({kind:'solid',pack:f.pack,fixture:f.at,solid:s.at,box:x});}
 const all=[...a,...b];for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const f=all[i],g=all[j],k=f.pack!==g.pack?'crossPack':f.pack===4?'pack4Pair':'pack5Pair';for(const x of f.boxes)for(const y of g.boxes){counts[k]++;if(overlap(x,y))conflicts.push({kind:k,a:f.at,b:g.at,boxA:x,boxB:y});}}
 return {id:bp.id,version:bp.id.includes('enchanted-forest:small:04')||bp.id.includes('pet-shop:desert:small:02')?'S33 original':'S32 original',solids:solids.length,pack4Anchors:a.length,pack5Anchors:b.length,counts,conflicts};});
}

import test from 'node:test';
import assert from 'node:assert/strict';
test('S32/S33 actual combined physical geometry',()=>assert.deepEqual(checkCombined(),[{"id":"r2:general-store:snow:medium:04","version":"S32 original","solids":6352,"pack4Anchors":49,"pack5Anchors":3,"counts":{"pack4Solid":2610672,"pack5Solid":495456,"pack4Pair":81764,"pack5Pair":2028,"crossPack":32058},"conflicts":[]},{"id":"r2:magic-shop:temperate:small:03","version":"S32 original","solids":3748,"pack4Anchors":36,"pack5Anchors":3,"counts":{"pack4Solid":1008212,"pack5Solid":292344,"pack4Pair":34678,"pack5Pair":2028,"crossPack":20982},"conflicts":[]},{"id":"r2:general-store:enchanted-forest:small:04","version":"S33 original","solids":3625,"pack4Anchors":31,"pack5Anchors":3,"counts":{"pack4Solid":960625,"pack5Solid":282750,"pack4Pair":33347,"pack5Pair":2028,"crossPack":20670},"conflicts":[]},{"id":"r2:pet-shop:desert:small:02","version":"S33 original","solids":3462,"pack4Anchors":34,"pack5Anchors":2,"counts":{"pack4Solid":1014366,"pack5Solid":180024,"pack4Pair":40972,"pack5Pair":676,"crossPack":15236},"conflicts":[]}]));
