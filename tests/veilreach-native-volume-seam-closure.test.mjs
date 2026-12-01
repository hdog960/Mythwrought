import test from 'node:test';
import assert from 'node:assert/strict';
import {solveVeilreachSeamPlane} from '../src/veilreach/native-volume-witnessed-shell.mjs';
test('seam integration recovers signed faces exactly and rejects nonunique, contradictory or impossible solutions',()=>{
 const face=[1,0,-1,0,1,0],w=3,h=2,at=(u,v)=>u*h+v;
 const U=(u,v)=>face[at(u,v)]-face[at(u,v-1)],V=(u,v)=>face[at(u-1,v)]-face[at(u,v)];
 assert.deepEqual(solveVeilreachSeamPlane(w,h,U,V,[1,-1,-1,1,1,-1]),face);
 assert.equal(solveVeilreachSeamPlane(2,2,()=>0,()=>0,[1,1,1,1]),null);
 assert.deepEqual(solveVeilreachSeamPlane(2,2,()=>0,()=>0,[1,-1,1,-1]),[0,0,0,0]);
 assert.equal(solveVeilreachSeamPlane(w,h,(u,v)=>U(u,v)+(u===1?1:0),V,[1,-1,-1,1,1,-1]),null);
 assert.equal(solveVeilreachSeamPlane(w,h,U,V,[-1,-1,-1,1,1,-1]),null);
 assert.equal(solveVeilreachSeamPlane(65,2,()=>0,()=>0,[]),null);
});
