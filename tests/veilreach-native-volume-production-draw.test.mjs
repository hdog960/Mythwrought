import test from 'node:test';
import assert from 'node:assert/strict';
import {withVeilreachProductionDrawState} from '../src/veilreach/native-volume-exchange.mjs';
import {createVeilreachProductionDraw} from '../src/veilreach/native-volume-production-draw.mjs';
test('production draw binds exact packed attributes and forwards resolved camera without allocating another renderer',()=>{
 const calls=[],gl={FLOAT:1,UNSIGNED_BYTE:2,UNSIGNED_SHORT:3,TRIANGLES:4,useProgram:(...a)=>calls.push(['program',...a]),enableVertexAttribArray:(...a)=>calls.push(['enable',...a]),vertexAttribPointer:(...a)=>calls.push(['pointer',...a]),drawElements:(...a)=>calls.push(['draw',...a])};
 let request;
 const draw=createVeilreachProductionDraw(gl,{draw:r=>{request=r;r.drawMesh({ranges:[{first:6,count:12}],stride:28});return {drawn:true}}});
 const program={},attributes={atPos:3,atColor:1,atUv:2,atMat:0},camera={eye:[0,0,0],forward:[0,0,1],right:[1,0,0],up:[0,1,0],aspect:2,tan:.5},appearance={skyLight:[1,1,1],fog:[0,0,0],artQuality:1};
 assert.ok(draw({program,attributes,camera,appearance}).drawn);assert.equal(request.productionState,true);assert.equal(request.vp.length,16);assert.equal(request.appearance.artQuality,1);
 assert.deepEqual(calls.filter(c=>c[0]==='pointer'),[['pointer',3,3,1,false,28,0],['pointer',1,3,2,true,28,20],['pointer',2,2,1,false,28,12],['pointer',0,1,3,false,28,24]]);
 assert.deepEqual(calls.at(-1),['draw',4,12,3,12]);assert.throws(()=>draw({program,attributes:{...attributes,atMat:3},camera,appearance}));assert.throws(()=>draw({program,attributes,camera}));
});

test('narrow production state restores only touched bindings and preserves untouched state even on failure',()=>{
  const state={program:'caller',vao:'caller-vao',array:'caller-array',active:103,cull:true,unpack:8,front:17,depth:true,textures:Array.from({length:4},(_,i)=>['2d'+i,'array'+i])};
  const initial=JSON.stringify(state);let queries=0,binds=0;
  const gl={CURRENT_PROGRAM:1,VERTEX_ARRAY_BINDING:2,ARRAY_BUFFER_BINDING:3,ACTIVE_TEXTURE:4,CULL_FACE:5,TEXTURE_BINDING_2D:6,TEXTURE_BINDING_2D_ARRAY:7,TEXTURE_2D:8,TEXTURE_2D_ARRAY:9,TEXTURE0:100,ARRAY_BUFFER:10,
    getParameter(k){queries++;return k===1?state.program:k===2?state.vao:k===3?state.array:k===4?state.active:k===6?state.textures[state.active-100][0]:k===7?state.textures[state.active-100][1]:undefined;},
    isEnabled(){queries++;return state.cull;},activeTexture:n=>state.active=n,useProgram:p=>state.program=p,bindVertexArray:v=>state.vao=v,bindBuffer:(_,a)=>state.array=a,
    bindTexture(t,v){binds++;state.textures[state.active-100][t===8?0:1]=v;},enable:()=>state.cull=true,disable:()=>state.cull=false};
  const mesh=()=>{gl.useProgram('terrain');gl.bindVertexArray('private');gl.bindBuffer(gl.ARRAY_BUFFER,'mesh');};
  const mixed=()=>{mesh();gl.disable(gl.CULL_FACE);for(let i=0;i<3;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(i===2?gl.TEXTURE_2D:gl.TEXTURE_2D_ARRAY,'native'+i);}};
  assert.equal(withVeilreachProductionDrawState(gl,false,()=>{mesh();return 1;}),1);assert.equal(JSON.stringify(state),initial);assert.equal(queries,3);assert.equal(binds,0);
  queries=binds=0;assert.throws(()=>withVeilreachProductionDrawState(gl,true,()=>{mixed();throw Error('draw failure');}),/draw failure/);
  assert.equal(JSON.stringify(state),initial);assert.equal(queries,8);assert.equal(binds,6);
});
