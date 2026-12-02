import {getBuilderCSession28Commerce} from '../src/building-pool/builder-c-bastions/session28-commerce.mjs';
import {getBuilderCSession29Commerce} from '../src/building-pool/builder-c-bastions/session29-commerce.mjs';
import {getFrostdenDoorSuccessor} from '../src/building-pool/builder-c-bastions/session31-frostden-door.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
const overlap=(a,b)=>a[3]>b[0]+1e-7&&a[0]<b[3]-1e-7&&a[4]>b[1]+1e-7&&a[1]<b[4]-1e-7&&a[5]>b[2]+1e-7&&a[2]<b[5]-1e-7,shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
export function checkDoors(shapes){
 const rows=[...getBuilderCSession28Commerce(),...getBuilderCSession29Commerce().slice(0,2),getFrostdenDoorSuccessor()];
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
const shapes=JSON.parse(readFileSync(new URL('../docs/building-pool/builder-c-bastions/session32-door-shapes.json',import.meta.url),'utf8')).results;
test('S28 and S29 effective door physical clearance',()=>assert.deepEqual(checkDoors(shapes),[{"id":"r2:market-square:enchanted-forest:large:02","version":"original","pairs":9,"doorBoxes":216,"sweeps":9,"counts":{"pack4Door":134568,"pack4Sweep":5607,"pack5Door":16848,"pack5Sweep":702},"conflicts":[]},{"id":"r2:market-square:mountain:large:01","version":"original","pairs":6,"doorBoxes":144,"sweeps":6,"counts":{"pack4Door":84816,"pack4Sweep":3534,"pack5Door":11232,"pack5Sweep":468},"conflicts":[]},{"id":"r2:theater:enchanted-forest:large:02","version":"original","pairs":9,"doorBoxes":216,"sweeps":9,"counts":{"pack4Door":128304,"pack4Sweep":5346,"pack5Door":11232,"pack5Sweep":468},"conflicts":[]},{"id":"r2:general-store:mountain:medium:02","version":"original","pairs":6,"doorBoxes":144,"sweeps":6,"counts":{"pack4Door":57312,"pack4Sweep":2388,"pack5Door":11232,"pack5Sweep":468},"conflicts":[]},{"id":"r2:magic-shop:desert:small:02","version":"original","pairs":8,"doorBoxes":192,"sweeps":8,"counts":{"pack4Door":54720,"pack4Sweep":2280,"pack5Door":9984,"pack5Sweep":416},"conflicts":[]},{"id":"r2:pet-shop:snow:medium:04","version":"S31 doorway successor","pairs":8,"doorBoxes":192,"sweeps":8,"counts":{"pack4Door":92544,"pack4Sweep":3856,"pack5Door":9984,"pack5Sweep":416},"conflicts":[]}]));
