import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn07RoofRepairSuccessors} from '../src/building-pool/builder-d-enlightenment/en07-roof-repair.mjs';
import {getEn10DeckSuccessors} from '../src/building-pool/builder-d-enlightenment/en10-deck-repairs.mjs';
test('EN10 commercial full-deck successors preserve lower coordinate geometry and prior repair provenance',()=>{
 const old=getEn07RoofRepairSuccessors().filter(b=>b.category!=='theater'), next=getEn10DeckSuccessors();
 assert.equal(next.length,4);
 for(let i=0;i<old.length;i++){
 const a=old[i],b=next[i];assert.equal(a.id,b.id);assert.deepEqual(b.openings,a.openings);assert.deepEqual(b.rooms,a.rooms);assert.deepEqual(b.routeTargets,a.routeTargets);assert.deepEqual(b.circulation,a.circulation);assert.deepEqual(b.repairProvenance,a.repairProvenance);
 const map=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));assert.equal(map.size,b.voxels.length);
 let cover=0;
 for(const v of a.voxels){const q=map.get([v.x,v.y,v.z].join(','));assert.ok(q);assert.equal(q.kind,v.kind);
 if(v.kind==='wall'){assert.equal(q.material,'pack2:013');}else if(v.kind==='roof'){assert.equal(q.material,'pack2:013');const top=map.get([v.x,v.y+1,v.z].join(','));assert.equal(top.material,v.material);assert.equal(top.kind,'roof');cover++;}else assert.deepEqual(q,v);}
 assert.equal(b.voxels.length,a.voxels.length+cover);
 }
});
