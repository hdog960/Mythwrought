import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder6Session04Originals} from '../src/building-pool/builder-6/session04-bakeries.mjs';
import {getBuilder6Session02Originals} from '../src/building-pool/builder-6/session02-bakeries.mjs';
import {getBuilder6Session03Originals} from '../src/building-pool/builder-6/session03-commerce.mjs';
import {occupiedD4} from '../src/building-pool/builder-c-bastions/session12-d4.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
function checkCommerce(b,assert){
 const cells=new Map(b.voxels.map(v=>[key(v.x,v.y,v.z),v]));assert.equal(cells.size,b.voxels.length);
 const biomes=['temperate','desert','snow','enchanted-forest','mountain'],sizes=['small','medium','large'];assert.equal((b.variation-1+biomes.indexOf(b.biome)+sizes.indexOf(b.size))%4,2);
 const foundations=b.voxels.filter(v=>v.kind==='foundation');
 for(const {x,z} of foundations){assert.equal(cells.get(key(x,1,z))?.kind,'floor');assert.equal(cells.get(key(x,6,z))?.material,'pack2:013');assert.equal(cells.get(key(x,7,z))?.material,'pack3:023');}
 for(const o of b.openings)if(o.type!=='window')for(let y=2;y<=4;y++)assert.ok(!cells.has(key(o.x,y,o.z)));
 const clear=(x,z)=>cells.get(key(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!cells.has(key(x,y,z)));
 const start=b.openings.find(o=>o.type==='entrance'),queue=[[start.x,start.z]],seen=new Set([start.x+','+start.z]);assert.ok(clear(start.x,start.z));
 for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,c=z+dz,id=a+','+c;if(clear(a,c)&&!seen.has(id)){seen.add(id);queue.push([a,c]);}}}
 for(const t of b.routeTargets)assert.ok(seen.has(t.x+','+t.z),'unreachable '+t.name);
 for(const v of b.voxels.filter(v=>v.kind==='fixture'||v.kind==='decor')){assert.equal(cells.get(key(v.x,1,v.z))?.kind,'floor');assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([a,c])=>seen.has((v.x+a)+','+(v.z+c))),'fixture unreachable '+v.role);}
 const connected=new Set([key(foundations[0].x,0,foundations[0].z)]),q=[[foundations[0].x,0,foundations[0].z]];
 for(let i=0;i<q.length;i++){const [x,y,z]=q[i];for(const [a,c,d] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const id=key(x+a,y+c,z+d);if(cells.has(id)&&!connected.has(id)){connected.add(id);q.push([x+a,y+c,z+d]);}}}assert.equal(connected.size,cells.size);
 return {id:b.id,cells:cells.size,foundations:foundations.length,walk:seen.size,rooms:b.rooms.length,windows:b.openings.filter(o=>o.type==='window').length,doors:b.openings.filter(o=>o.type!=='window').length};
}
test('Builder 6 S04 original bakery geometry',()=>{const rows=getBuilder6Session04Originals();for(const bp of rows)checkCommerce(bp,assert);for(let i=0;i<rows.length;i++)for(const b of [...rows.slice(i+1),...getBuilder6Session02Originals(),...getBuilder6Session03Originals()])assert.ok(occupiedD4(rows[i],b)<.85);});
