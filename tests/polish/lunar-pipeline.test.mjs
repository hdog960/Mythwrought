import test from 'node:test';
import assert from 'node:assert/strict';
import {buildGpuPipeline} from '../../src/gpu-pipeline.mjs';
import {SKY_VERTEX_SHADER,SKY_FRAGMENT_SHADER} from '../../src/sky.mjs';
import {refineLunarShader} from '../../src/polish/sky/lunar-shader.mjs';
function mockGl({brokenShader=false,brokenLink=false,brokenBuffer=false}={}){
 let shaderNum=0,programNum=0,bufferNum=0,deletedShaders=0,deletedPrograms=0;
 const gl={
  VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,COMPILE_STATUS:35713,
  LINK_STATUS:35714,DEPTH_TEST:2929,LEQUAL:515,CULL_FACE:2884,
  createShader:type=>({type,id:++shaderNum}),
  shaderSource:()=>{},compileShader:()=>{},
  getShaderParameter:()=>!brokenShader,
  getShaderInfoLog:()=>brokenShader?'Injected compile failure':'',
  deleteShader:()=>{deletedShaders++;},
  createProgram:()=>({id:++programNum}),
  attachShader:()=>{},linkProgram:()=>{},
  getProgramParameter:()=>!brokenLink,
  getProgramInfoLog:()=>brokenLink?'Injected link failure':'',
  deleteProgram:()=>{deletedPrograms++;},
  useProgram:()=>{},getAttribLocation:(_,name)=>({aPos:0,aColor:1,aUv:2,aMat:3})[name],
  enableVertexAttribArray:()=>{},getUniformLocation:(_,name)=>({name}),
  createBuffer:()=>brokenBuffer?null:{id:++bufferNum},
  deleteBuffer:()=>{},enable:()=>{},depthFunc:()=>{},disable:()=>{}
 };
 return {gl,counts:()=>({shaderNum,programNum,bufferNum,deletedShaders,deletedPrograms})};
}
const shaderSources={terrainVertex:'void main(){}',terrainFragment:'void main(){}',
 skyVertex:'void main(){}',skyFragment:'void main(){}'};

const realSources={...shaderSources,skyVertex:SKY_VERTEX_SHADER,skyFragment:SKY_FRAGMENT_SHADER,skyFragmentOverride:refineLunarShader(SKY_FRAGMENT_SHADER,{enabled:true})};
test('actual refined shader source enters the original pipeline without an extra terrain program',()=>{const {gl,counts}=mockGl();assert.notEqual(realSources.skyFragment,realSources.skyFragmentOverride);const p=buildGpuPipeline(gl,realSources);assert.equal(p.skyRefined,true);assert.equal(counts().programNum,2);assert.equal(counts().deletedShaders,4);});
test('refined sky compile rejection falls back to original and preserves terrain program',()=>{const {gl,counts}=mockGl();gl.shaderSource=(shader,source)=>{shader.source=source;};gl.getShaderParameter=shader=>shader.source!==realSources.skyFragmentOverride;const p=buildGpuPipeline(gl,realSources);assert.equal(p.skyRefined,false);assert.equal(counts().programNum,2);assert.equal(counts().deletedShaders,6);});
test('original failure still fails closed, not hidden by optional fallback',()=>{const {gl}=mockGl({brokenShader:true});assert.throws(()=>buildGpuPipeline(gl,realSources),/Shader compile failed/);});
