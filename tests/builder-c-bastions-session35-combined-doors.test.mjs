import {getBuilderCSession33Commerce} from '../src/building-pool/builder-c-bastions/session33-commerce.mjs';
import {getBuilderCSession32Commerce} from '../src/building-pool/builder-c-bastions/session32-commerce.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
const overlap=(a,b)=>a[3]>b[0]+1e-7&&a[0]<b[3]-1e-7&&a[4]>b[1]+1e-7&&a[1]<b[4]-1e-7&&a[5]>b[2]+1e-7&&a[2]<b[5]-1e-7,shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
export function checkDoors(shapes){
 const rows=[...getBuilderCSession32Commerce(),...getBuilderCSession33Commerce()];
 return rows.map((bp,i)=>{
 const placements=bp.voxels.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation??0,orientationProvenance:v.orientation===undefined?'default-preview-only':'authored'})),fixedSupportCells=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)).map(v=>[v.x,v.y,v.z]);const q=resolvePack4BuilderBlueprint({id:bp.id,placements},{fixedSupportCells,requireSupport:true});if(!q.allMountsSupported)throw Error('unsupported mount '+bp.id);
 const a=q.placements.map(v=>({at:v.at,pack:4,boxes:v.physical.collision.map(b=>shift(b,v.at))})),b=bp.voxels.filter(v=>v.material.startsWith('pack5:')).map(v=>({at:[v.x,v.y,v.z],pack:5,boxes:orientedParts(v.material==='pack5:084'?getResidentialFurniture(v.material,'scholar-oak-stack'):getShopFixture(v.material,v.material==='pack5:086'?'ledger-service':'curio-arcade'),0).flatMap(part=>part.collisionBoxes.map(b=>shift(b,part.cell.map((n,i)=>n+[v.x,v.y,v.z][i]))))}));
 const d=shapes[i];if(d.id!==bp.id||d.unresolved.length||!d.exteriorClear)throw Error('door source mismatch '+bp.id);
 const counts={pack4Door:0,pack4Sweep:0,pack5Door:0,pack5Sweep:0},conflicts=[];
 for(const f of [...a,...b])for(const x of f.boxes){for(const y of d.boxes){counts[f.pack===4?'pack4Door':'pack5Door']++;if(overlap(x,y))conflicts.push({kind:'door',pack:f.pack,at:f.at,fixture:x,door:y})}for(const y of d.sweeps){counts[f.pack===4?'pack4Sweep':'pack5Sweep']++;if(overlap(x,y))conflicts.push({kind:'sweep',pack:f.pack,at:f.at,fixture:x,sweep:y})}}
 return {id:bp.id,version:d.version,pairs:d.pairs,doorBoxes:d.boxes.length,sweeps:d.sweeps.length,counts,conflicts};});
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const shapes=JSON.parse(readFileSync(new URL('../docs/building-pool/builder-c-bastions/session35-door-shapes.json',import.meta.url),'utf8')).results;
test('S32/S33 actual combined door physical clearance',()=>assert.deepEqual(checkDoors(shapes),[{"id":"r2:general-store:snow:medium:04","version":"S32 original","pairs":7,"doorBoxes":168,"sweeps":7,"counts":{"pack4Door":69048,"pack4Sweep":2877,"pack5Door":13104,"pack5Sweep":546},"conflicts":[]},{"id":"r2:magic-shop:temperate:small:03","version":"S32 original","pairs":5,"doorBoxes":120,"sweeps":5,"counts":{"pack4Door":32280,"pack4Sweep":1345,"pack5Door":9360,"pack5Sweep":390},"conflicts":[]},{"id":"r2:general-store:enchanted-forest:small:04","version":"S33 original","pairs":6,"doorBoxes":144,"sweeps":6,"counts":{"pack4Door":38160,"pack4Sweep":1590,"pack5Door":11232,"pack5Sweep":468},"conflicts":[]},{"id":"r2:pet-shop:desert:small:02","version":"S33 original","pairs":5,"doorBoxes":120,"sweeps":5,"counts":{"pack4Door":35160,"pack4Sweep":1465,"pack5Door":6240,"pack5Sweep":260},"conflicts":[]}]));
