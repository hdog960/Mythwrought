import test from 'node:test';
import assert from 'node:assert/strict';
import {createVeilreachViewPriority} from '../src/veilreach/native-volume-view-priority.mjs';
import {veilreachProxyRayOwner} from '../src/veilreach/native-volume-close-baseline.mjs';
const quad=(key,x)=>({key,values:[[x,0,0],[x,0,4],[x,4,4],[x,0,0],[x,4,4],[x,4,0]].flatMap(p=>[...p,1,1,1,0,0,513])});
test('bounded row index preserves exact original ray selection and stable ties',()=>{
 const rows=[quad('near',2),quad('tie',2),quad('far',4)],index=createVeilreachViewPriority(rows);
 let n=0;
 for(const mask of [new Set(),new Set(['near']),new Set(['near','tie'])])for(let y=-1;y<=5;y++)for(let z=-1;z<=5;z++){
   const eye=[0,2,2],dir=[1,(y-2)/2,(z-2)/2];
   assert.deepEqual(index.ray(eye,dir,mask),veilreachProxyRayOwner(rows,eye,dir,mask));n++;
 }
 assert.equal(n,147);assert.equal(index.bytes,144);
 assert.deepEqual(index.select([0,2,2],[[1,0,0]]).priorityOwners,['near']);
 assert.throws(()=>index.select([0,2,2],Array.from({length:193},()=>[1,0,0])));
 assert.throws(()=>createVeilreachViewPriority([{key:'x',values:[1]}]));
});

test('source-aware ranking prefers an actual false face over more numerous valid large faces and never samples protected owners',()=>{
  const y=65;
  const face=(key,x,z)=>({key,cx:0,cz:0,section:4,values:[[x,y,z],[x,y,z+4],[x,y+4,z+4],[x,y,z],[x,y+4,z+4],[x,y+4,z]].flatMap(p=>[...p,1,1,1,0,0,513])});
  const rows=[face('valid',2,0),face('wrong',4,4)],index=createVeilreachViewPriority(rows);
  let reads=0;const terrain={rock(x,y,z){reads++;return x===2&&z<4?1:0;}};
  const eye=[0,y+2,2],rays=[[1,0,0],[1,0,0],[1,0,1]],focus={x:0,z:2,feet:y};
  assert.deepEqual(index.select(eye,rays).priorityOwners,['valid','wrong']);
  const result=index.selectSource(eye,rays,new Set(),{terrain,focus});
  assert.deepEqual(result.priorityOwners,['wrong','valid']);assert.equal(result.sourceChecks,6);assert.equal(result.wrongFaces,1);assert.equal(reads,6);
  const protectedResult=index.selectSource(eye,rays,new Set(),{terrain,focus,protectedOwners:new Set(['wrong'])});
  assert.deepEqual(protectedResult.priorityOwners,['valid']);assert.equal(protectedResult.sourceChecks,4);
  const edited=index.selectSource(eye,rays,new Set(),{terrain,focus,editedTiles:new Set(['1,0'])});
  assert.equal(edited.sourceChecks,0);assert.deepEqual(edited.priorityOwners,[]);
  const far=index.selectSource(eye,rays,new Set(),{terrain,focus:{...focus,feet:240}});
  assert.equal(far.sourceChecks,0);assert.deepEqual(far.priorityOwners,[]);
});

test('middle visual selector can prioritize existing distant candidates without widening hybrid authority',()=>{
 const row={...quad('middle',66),cx:4,cz:0,section:4};
 row.values=row.values.map((n,i)=>i%9===1?n+65:n);
 const index=createVeilreachViewPriority([row]),eye=[0,67,2],rays=[[1,0,0]],focus={x:0,z:2,feet:67},terrain={rock:()=>0};
 assert.deepEqual(index.selectSource(eye,rays,new Set(),{terrain,focus}).priorityOwners,[]);
 const middle=index.selectSource(eye,rays,new Set(),{terrain,focus,middleUnderside:true});
 assert.deepEqual(middle.priorityOwners,['middle']);assert.equal(middle.wrongFaces,1);assert.equal(middle.sourceChecks,2);
 assert.deepEqual(index.selectSource(eye,rays,new Set(['middle']),{terrain,focus,middleUnderside:true}).priorityOwners,[]);
 assert.deepEqual(index.selectSource(eye,rays,new Set(),{terrain,focus,middleUnderside:true,editedTiles:new Set(['4,1'])}).priorityOwners,[]);
});
