import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolveHearthCell} from '../../src/civilization/hearth-materializer.mjs';
import {deriveGuardPost} from '../../src/civilization/barracks-guard-post.mjs';
import {originalModulePlacement} from './original-module-placement.mjs';
const digest=v=>createHash('sha256').update(v).digest('hex');
const previous='019c2b825a161a4fad2230606985c357606da7547188f540089176005ea41a7d';
export function deriveReviewedBarracksStructuralSuccessor(raw){
assert.equal(digest(raw),previous);
const old=JSON.parse(raw);assert.deepEqual([old.id,old.type,old.biome,old.size],['r3:barracks:temperate:small:1','barracks','temperate','small']);
const next=structuredClone(old),idx=new Map(),writes=[];
const key=at=>at.join(',');
for(const [m,module] of old.modules.entries())for(const [r,row] of module.cells.entries()){
 const a=row.slice(0,3),k=key(a);assert(!idx.has(k));idx.set(k,{m,r,a,row,role:module.role});
}
const expected=[['18,32',2],['0,3',3],['32,25',4],['2,22',2],['26,9',3]];
const shape=(asset,variant)=>resolveHearthCell({asset,variant});
const minY=q=>Math.min(...q.collisionBoxes.map(b=>b[1])),maxY=q=>Math.max(...q.collisionBoxes.map(b=>b[4]));
const plinth=shape('pack2:013'),post=shape('pack2:022'),paired=shape('pack1:007','paired-stone-slab');
assert.deepEqual([minY(plinth),maxY(plinth),minY(post),maxY(post),minY(paired),maxY(paired)],[0,1,0,1,0,1]);
const touch=(lower,upper)=>lower.collisionBoxes.some(a=>a[4]===1&&upper.collisionBoxes.some(b=>
 b[1]===0&&a[0]<b[3]&&a[3]>b[0]&&a[2]<b[5]&&a[5]>b[2]));
assert(touch(post,post)&&touch(plinth,post)&&touch(paired,shape('pack1:002')));
const guardCells=new Set(deriveGuardPost(old).course.map(([x,y,z])=>key([Math.floor(x),y-1,Math.floor(z)])));
const doors=new Set(old.openings.flatMap(o=>Array.from({length:o.width},(_,i)=>
 key([o.x+(['north','south'].includes(o.facing)?i:0),o.y-1,o.z+(['east','west'].includes(o.facing)?i:0)]))));
function set(o,value,reason){
 assert(o);assert(!guardCells.has(key(o.a))&&!doors.has(key(o.a)));
 assert(!writes.some(q=>key(q.at)===key(o.a)));
 assert.deepEqual(value.slice(0,3),o.a);
 next.modules[o.m].cells[o.r]=value;
 writes.push({at:o.a,before:o.row.slice(3),after:value.slice(3),reason});
}
const bases=[...idx.values()].filter(o=>o.role==='wall'&&o.a[1]===2&&o.row[3]==='pack1:002');
assert.equal(bases.length,151);
for(const {a:[x,y,z]} of bases){
 const below=idx.get(key([x,y-1,z]));
 assert.deepEqual([below?.role,below?.row[3],below?.row.length],['floor','pack1:007',4]);
 set(below,[x,y-1,z,'pack1:007',{orientation:'north',variant:'paired-stone-slab'}],'fill only exact .5-block exterior wall bearing seam');
}
const piers=[...idx.values()].filter(o=>o.role==='regional-eave-pier');
assert.equal(piers.length,14);
for(const [xz,count] of expected){
 const [x,z]=xz.split(',').map(Number),stack=piers.filter(o=>o.a[0]===x&&o.a[2]===z).toSorted((a,b)=>a.a[1]-b.a[1]);
 assert.deepEqual(stack.map(o=>[o.a[1],o.row[3],o.row.length]),Array.from({length:count},(_,i)=>[8+i,'pack2:015',4]));
 const contact=idx.get(key([x,7,z])),bearing=idx.get(key([x,6,z]));
 assert.equal(contact?.row[3],'pack3:023');assert.equal(bearing?.row[3],'pack1:002');
 assert(touch(shape(bearing.row[3]),plinth));
 set(contact,[x,7,z,'pack2:013'],'five stock solid wood bearing plinths; untouched shale/wood shingles outside these cells');
 for(const o of stack)set(o,[...o.a,'pack2:022'],'exact vertical authored pier, not horizontal beam');
}
assert.equal(writes.length,170);
assert.deepEqual(next.envelope,old.envelope);assert.deepEqual(next.openings,old.openings);
assert.deepEqual(next.navigation,old.navigation);assert.deepEqual(next.clearances,old.clearances);
assert.deepEqual(deriveGuardPost(next),deriveGuardPost(old));
const bytes=Buffer.from(JSON.stringify(next)),version=digest(bytes);
const oldContract=originalModulePlacement(old,previous,'temperate'),newContract=originalModulePlacement(next,version,'temperate');
assert.deepEqual({...newContract,sourceVersion:previous},oldContract);
assert.equal(old.modules.reduce((n,m)=>n+m.cells.length,0),next.modules.reduce((n,m)=>n+m.cells.length,0));
const summary={schema:'mythwrought.detached-original-structural-successor.v1',parent:previous,sourceVersion:version,canonicalId:old.id,
 corrected:{sameMaterialExteriorWallBase:151,exactVerticalPierCells:14,solidWoodPierSeats:5},
 unchanged:{footprint:true,entrances:true,guardRoute:true,rowCount:4499,clearance:true},writes,
 requiresFreshVisual:true,doesNotAuthorizeRuntimeOrCatalog:true};
return {bytes,version,summary,placement:newContract};
}
