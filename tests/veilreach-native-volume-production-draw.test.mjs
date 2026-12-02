import test from 'node:test';
import assert from 'node:assert/strict';
import {createVeilreachProductionDraw} from '../src/veilreach/native-volume-production-draw.mjs';
test('production draw binds exact packed attributes and forwards resolved camera without allocating another renderer',()=>{
 const calls=[],gl={FLOAT:1,UNSIGNED_BYTE:2,UNSIGNED_SHORT:3,TRIANGLES:4,useProgram:(...a)=>calls.push(['program',...a]),enableVertexAttribArray:(...a)=>calls.push(['enable',...a]),vertexAttribPointer:(...a)=>calls.push(['pointer',...a]),drawElements:(...a)=>calls.push(['draw',...a])};
 let request;
 const draw=createVeilreachProductionDraw(gl,{draw:r=>{request=r;r.drawMesh({ranges:[{first:6,count:12}],stride:28});return {drawn:true}}});
 const program={},attributes={atPos:3,atColor:1,atUv:2,atMat:0},camera={eye:[0,0,0],forward:[0,0,1],right:[1,0,0],up:[0,1,0],aspect:2,tan:.5},appearance={skyLight:[1,1,1],fog:[0,0,0],artQuality:1};
 assert.ok(draw({program,attributes,camera,appearance}).drawn);assert.equal(request.vp.length,16);assert.equal(request.appearance.artQuality,1);
 assert.deepEqual(calls.filter(c=>c[0]==='pointer'),[['pointer',3,3,1,false,28,0],['pointer',1,3,2,true,28,20],['pointer',2,2,1,false,28,12],['pointer',0,1,3,false,28,24]]);
 assert.deepEqual(calls.at(-1),['draw',4,12,3,12]);assert.throws(()=>draw({program,attributes:{...attributes,atMat:3},camera,appearance}));assert.throws(()=>draw({program,attributes,camera}));
});
