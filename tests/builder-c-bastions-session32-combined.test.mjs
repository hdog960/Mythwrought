import {getBuilderCSession28Commerce} from '../src/building-pool/builder-c-bastions/session28-commerce.mjs';
import {getBuilderCSession29Commerce} from '../src/building-pool/builder-c-bastions/session29-commerce.mjs';
import {getFrostdenDoorSuccessor} from '../src/building-pool/builder-c-bastions/session31-frostden-door.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
const overlap=(a,b)=>a[3]>b[0]+1e-7&&a[0]<b[3]-1e-7&&a[4]>b[1]+1e-7&&a[1]<b[4]-1e-7&&a[5]>b[2]+1e-7&&a[2]<b[5]-1e-7;
const shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
export function checkCombined(){
 const rows=[...getBuilderCSession28Commerce(),...getBuilderCSession29Commerce().slice(0,2),getFrostdenDoorSuccessor()];
 return rows.map(bp=>{
 const placements=bp.voxels.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation??0,orientationProvenance:v.orientation===undefined?'default-preview-only':'authored'})),fixedSupportCells=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)).map(v=>[v.x,v.y,v.z]);const q=resolvePack4BuilderBlueprint({id:bp.id,placements},{fixedSupportCells,requireSupport:true});if(!q.allMountsSupported)throw Error('unsupported mount '+bp.id);
 const a=q.placements.map(v=>({at:v.at,pack:4,boxes:v.physical.collision.map(b=>shift(b,v.at))})),b=bp.voxels.filter(v=>v.material.startsWith('pack5:')).map(v=>({at:[v.x,v.y,v.z],pack:5,boxes:orientedParts(v.material==='pack5:084'?getResidentialFurniture(v.material,'scholar-oak-stack'):getShopFixture(v.material,v.material==='pack5:086'?'ledger-service':'curio-arcade'),0).flatMap(part=>part.collisionBoxes.map(b=>shift(b,part.cell.map((n,i)=>n+[v.x,v.y,v.z][i]))))}));
 const solids=bp.voxels.filter(v=>['pack1:002','pack2:013'].includes(v.material)).map(v=>({at:[v.x,v.y,v.z],box:[v.x,v.y,v.z,v.x+1,v.y+1,v.z+1]})),counts={pack4Solid:0,pack5Solid:0,pack4Pair:0,pack5Pair:0,crossPack:0},conflicts=[];
 for(const f of [...a,...b])for(const x of f.boxes)for(const s of solids){counts[f.pack===4?'pack4Solid':'pack5Solid']++;if(overlap(x,s.box))conflicts.push({kind:'solid',pack:f.pack,fixture:f.at,solid:s.at,box:x});}
 const all=[...a,...b];for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const f=all[i],g=all[j],k=f.pack!==g.pack?'crossPack':f.pack===4?'pack4Pair':'pack5Pair';for(const x of f.boxes)for(const y of g.boxes){counts[k]++;if(overlap(x,y))conflicts.push({kind:k,a:f.at,b:g.at,boxA:x,boxB:y});}}
 return {id:bp.id,version:bp.id==='r2:pet-shop:snow:medium:04'?'S31 doorway successor':'original',solids:solids.length,pack4Anchors:a.length,pack5Anchors:b.length,counts,conflicts};});
}

import test from 'node:test';
import assert from 'node:assert/strict';
test('S28 and S29 effective combined physical geometry',()=>assert.deepEqual(checkCombined(),[{"id":"r2:market-square:enchanted-forest:large:02","version":"original","solids":14552,"pack4Anchors":82,"pack5Anchors":3,"counts":{"pack4Solid":9065896,"pack5Solid":1135056,"pack4Pair":190554,"pack5Pair":2028,"crossPack":48594},"conflicts":[]},{"id":"r2:market-square:mountain:large:01","version":"original","solids":13183,"pack4Anchors":78,"pack5Anchors":3,"counts":{"pack4Solid":7764787,"pack5Solid":1028274,"pack4Pair":170055,"pack5Pair":2028,"crossPack":45942},"conflicts":[]},{"id":"r2:theater:enchanted-forest:large:02","version":"original","solids":13213,"pack4Anchors":72,"pack5Anchors":2,"counts":{"pack4Solid":7848522,"pack5Solid":687076,"pack4Pair":172707,"pack5Pair":676,"crossPack":30888},"conflicts":[]},{"id":"r2:general-store:mountain:medium:02","version":"original","solids":6030,"pack4Anchors":51,"pack5Anchors":3,"counts":{"pack4Solid":2399940,"pack5Solid":470340,"pack4Pair":76840,"pack5Pair":2028,"crossPack":31044},"conflicts":[]},{"id":"r2:magic-shop:desert:small:02","version":"original","solids":3932,"pack4Anchors":37,"pack5Anchors":2,"counts":{"pack4Solid":1120620,"pack5Solid":204464,"pack4Pair":38982,"pack5Pair":676,"crossPack":14820},"conflicts":[]},{"id":"r2:pet-shop:snow:medium:04","version":"S31 doorway successor","solids":6974,"pack4Anchors":54,"pack5Anchors":2,"counts":{"pack4Solid":3361468,"pack5Solid":362648,"pack4Pair":112907,"pack5Pair":676,"crossPack":25064},"conflicts":[]}]));
