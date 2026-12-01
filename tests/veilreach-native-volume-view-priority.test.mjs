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
