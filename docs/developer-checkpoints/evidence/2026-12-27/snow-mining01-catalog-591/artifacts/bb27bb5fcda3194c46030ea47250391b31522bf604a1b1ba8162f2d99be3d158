import { linkedProgram } from '../gpu-pipeline.mjs';
import { UPPER_SECTION_BYTES } from '../world-height-mesh-pages.mjs';

export function brickRoofStockVertex(terrainVertex) {
 const preimage='in vec3 aPos; in vec3 aColor; in vec2 aUv; in float aMat;';
 const entry='void main(){ vec3 d=aPos-uEye;';
 if(!terrainVertex.startsWith('#version 300 es')||terrainVertex.split(preimage).length!==2||terrainVertex.split(entry).length!==2)
   throw Error('Unexpected stock terrain shader contract');
 return terrainVertex.replace(preimage,
   'in vec3 aBrickLocal; in vec3 aColor; in highp ivec3 aBrickAnchor;')
  .replace(entry,'void main(){ vec3 aPos=aBrickLocal+vec3(aBrickAnchor); vec2 aUv=fract(aPos.xz); const float aMat=0.0; vec3 d=aPos-uEye;');
}
export function createExactBrickRoofGpu(gl, terrainVertex, terrainFragment, uniformNames) {
 const program=linkedProgram(gl,brickRoofStockVertex(terrainVertex),terrainFragment);
 try {
  const attrs=['aBrickLocal','aColor','aBrickAnchor'].map(n=>gl.getAttribLocation(program,n));
  if(attrs.some(a=>a<0))throw Error('Missing exact brick roof attribute');
  return {program,attrs,uniforms:Object.fromEntries(uniformNames.map(n=>[n,gl.getUniformLocation(program,n)]))};
 }catch(error){gl.deleteProgram(program);throw error;}
}
const sizes=g=>g.vertices.byteLength+g.indices.byteLength+g.anchors.byteLength;
export function deleteExactBrickRoof(gl,part){
 for(const g of part?.groups??[]){
  if(g.vao)gl.deleteVertexArray(g.vao);
  for(const b of g.buffers)if(b)gl.deleteBuffer(b);
 }
}
export function uploadExactBrickRoof(gl,gpu,packet,measure=f=>f()){
 if(!packet?.groups?.length||packet.groups.length>4||
   !Number.isSafeInteger(packet.geometryBytes)||packet.geometryBytes>UPPER_SECTION_BYTES||
   packet.groups.some(g=>!(g.vertices instanceof Float32Array)||!g.vertices.length||g.vertices.length%8||
   !(g.indices instanceof Uint16Array)||!g.indices.length||g.indices.length%3||g.indices.some(i=>i>=g.vertices.length/8)||
   !(g.anchors instanceof Int32Array)||!g.anchors.length||g.anchors.length%3)||
   packet.geometryBytes!==packet.groups.reduce((n,g)=>n+sizes(g),0))throw Error('Invalid exact brick roof packet');
 const part={bytes:packet.geometryBytes,vertexCount:packet.vertexCount,bounds:packet.bounds,groups:[]};
 const check=()=>{if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Exact brick roof upload refused');};
 try{
  check();
  for(const g of packet.groups){
   const row={vao:null,buffers:[],elements:g.indices.length,instances:g.anchors.length/3};
   part.groups.push(row);
   row.vao=gl.createVertexArray();if(!row.vao)throw Error('Exact brick roof VAO allocation failed');
   gl.bindVertexArray(row.vao);
   const write=(target,data)=>{
    const b=gl.createBuffer();if(!b)throw Error('Exact brick roof buffer allocation failed');
    row.buffers.push(b);gl.bindBuffer(target,b);measure(()=>gl.bufferData(target,data,gl.STATIC_DRAW));check();
   };
   write(gl.ARRAY_BUFFER,g.vertices);
   for(let i=0;i<2;i++){
    const at=gpu.attrs[i];gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,3,gl.FLOAT,false,32,12*i);
   }
   write(gl.ELEMENT_ARRAY_BUFFER,g.indices);
   // The highest legal world coordinate exactly fits Float32, as proved by the
   // planner. Store anchors in their original 4-byte representation thereafter.
   write(gl.ARRAY_BUFFER,g.anchors);
   gl.enableVertexAttribArray(gpu.attrs[2]);gl.vertexAttribIPointer(gpu.attrs[2],3,gl.INT,12,0);
   gl.vertexAttribDivisor(gpu.attrs[2],1);check();
  }
  return part;
 }catch(error){deleteExactBrickRoof(gl,part);throw error;}
 finally{gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);}
}
export function drawExactBrickRoof(gl,gpu,part,terrainProgram,setUniforms) {
 gl.useProgram(gpu.program);
 try{
  setUniforms?.(gpu.uniforms);
  for(const g of part.groups){
   gl.bindVertexArray(g.vao);gl.drawElementsInstanced(gl.TRIANGLES,g.elements,gl.UNSIGNED_SHORT,0,g.instances);
  }
 }finally{gl.bindVertexArray(null);gl.useProgram(terrainProgram);}
}
