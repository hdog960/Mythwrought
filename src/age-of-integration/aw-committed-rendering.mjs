// S79 committed AW stage projection: bounded local cube mesh, not global renderer.
import {createPackedSectionResidency} from './aw-packed-section-residency.mjs';
const CAP=2097152, RESERVE=65536, MESH=24576;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fields=['revision','stageRevision','primary','open','returns','room','puzzle','frontierComplete'],project=s=>Object.fromEntries(fields.map(k=>[k,s[k]]));
const D=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],F=[[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],[[0,0,1],[0,1,1],[0,1,0],[0,0,0]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[1,0,1],[1,1,1],[0,1,1],[0,0,1]],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]],K=(...p)=>p.join(',');
export function mountCommittedAWRendering({gl,world,bridge,controller,baseCell,materials,identity,siteId,sourceCommit,verifyCurrent,patchOrigin}={}){
 if(!gl||!world||!bridge||!controller||typeof baseCell!=='function'||!Array.isArray(materials)||!Array.isArray(patchOrigin)||patchOrigin.length!==3||!patchOrigin.every(Number.isSafeInteger)||typeof verifyCurrent!=='function')throw Error('Invalid AW render owner');
 identity=Object.freeze({...identity});patchOrigin=Object.freeze([...patchOrigin]);
 const colors=new Map(materials.filter(m=>m.solid===true&&/^#[0-9a-f]{6}$/i.test(m.palette?.[0])).map(m=>[m.id,[1,3,5].map(i=>parseInt(m.palette[0].slice(i,i+2),16)/255)]));
 let ticket=null,closed=false,busy=false,mesh=null,vao=null,program=null,vertices=0,meshBytes=0,maxCombined=0,stage=null;
 const valid=t=>{try{return !closed&&world.isCurrent()===true&&!gl.isContextLost()&&!!t&&controller.pending()===null&&same(project(controller.snapshot()),t.progress)&&verifyCurrent(t)===true;}catch{return false;}};
 let gpu=createPackedSectionResidency(gl,{byteCap:CAP-RESERVE,verifyCurrent:f=>ticket===f&&valid(f)});
 const clearMesh=()=>{if(mesh)gl.deleteBuffer(mesh);if(vao)gl.deleteVertexArray(vao);mesh=null;vao=null;vertices=0;meshBytes=0;stage=null;};
 function dispose(){if(closed)return;closed=true;ticket=null;clearMesh();gpu.dispose();if(program)gl.deleteProgram(program);program=null;}
 function shader(type,source){const sh=gl.createShader(type);if(!sh)throw Error('shader');gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){gl.deleteShader(sh);throw Error('compile');}return sh;}
 function makeProgram(){let a,b,p;try{a=shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 pos;layout(location=1) in vec3 color;
 uniform vec3 eye;uniform vec3 right;uniform vec3 up;uniform vec3 forward;out vec3 c;
 void main(){vec3 d=pos-eye;float z=dot(d,forward);gl_Position=vec4(dot(d,right)*1.15,dot(d,up)*1.15,1.02*z-.21,z);c=color;}`);
 b=shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;in vec3 c;out vec4 pixel;void main(){pixel=vec4(c,1.);}`);
 p=gl.createProgram();gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('link');return p;
 }catch(e){if(p)gl.deleteProgram(p);throw e;}finally{if(a)gl.deleteShader(a);if(b)gl.deleteShader(b);}}
 function build(packed){
  const [ox,oy,oz]=patchOrigin,edits=new Map();
  for(const row of packed.buffers){const [sx,sy,sz]=row.id.split(',').map(Number);if(sx*16>ox+5||sx*16+15<ox-1||sy*16>oy+5||sy*16+15<oy-1||sz*16>oz+5||sz*16+15<oz-1)continue;
   for(let i=0;i<row.data.length;i+=3){const n=row.data[i],x=sx*16+n%16,y=sy*16+Math.floor(n/16)%16,z=sz*16+Math.floor(n/256);
    if(x<ox-1||x>ox+5||y<oy-1||y>oy+5||z<oz-1||z>oz+5)continue;
    if(baseCell(x,y,z)!==packed.palette[row.data[i+1]])throw Error('source changed');edits.set(K(x,y,z),packed.palette[row.data[i+2]]);
   }}
  const read=(x,y,z)=>edits.get(K(x,y,z))??baseCell(x,y,z);
  function visit(fn){let count=0;for(let x=ox;x<ox+5;x++)for(let y=oy;y<oy+5;y++)for(let z=oz;z<oz+5;z++){
   const m=read(x,y,z);if(m==='aw:air')continue;const c=colors.get(m);if(!c)throw Error('unknown or noncube material');
   for(let i=0;i<6;i++){const d=D[i];if(read(x+d[0],y+d[1],z+d[2])!=='aw:air')continue;count++;fn?.(x,y,z,i,c);}
  }return count;}
  const size=visit()*144;if(size>MESH)throw Error('mesh budget');const data=new Float32Array(size/4);let i=0;
  visit((x,y,z,f,c)=>{const shade=[.83,.76,1,.62,.9,.72][f];for(const j of [0,1,2,0,2,3]){const q=F[f][j];data.set([x-ox+q[0],y-oy+q[1],z-oz+q[2],c[0]*shade,c[1]*shade,c[2]*shade],i);i+=6;}});return data;
 }
 const stats=()=>({...gpu.stats(),meshBytes,vertices,accountedPeakBytes:maxCombined,totalGPUBytes:gpu.stats().gpuBytes+meshBytes,closed});
 async function refresh(){
  if(closed||busy)return null;busy=true;ticket=null;
  try{
   const first=await bridge.inspect(world),s=controller.snapshot();
   if(!first||!same(first.record.identity,identity)||first.record.siteId!==siteId||first.record.sourceCommit!==sourceCommit||!same(first.record.progress,project(s))||controller.pending()!==null)return null;
   const f=Object.freeze({revision:s.stageRevision,canonicalRevision:first.revision,progress:project(s),identity,siteId,sourceCommit,lastRequestId:first.record.lastRequestId,sourcePeakBytes:s.peakBytes,sourceSectionPeak:s.maxSection});
   if(!valid(f))return null;const after=await bridge.inspect(world);if(!same(first,after)||!valid(f))return null;
   ticket=f;if(stage===s.stageRevision&&mesh)return {unchanged:true,...stats()};
   const packed=controller.inspect(s);if(!packed){ticket=null;return null;}
   clearMesh();const r=gpu.publish(packed,f);if(!r){ticket=null;return null;}
   const data=build(packed),oldBuffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING),oldVAO=gl.getParameter(gl.VERTEX_ARRAY_BINDING);
   try{
    if(!program)program=makeProgram();mesh=gl.createBuffer();vao=gl.createVertexArray();if(!mesh||!vao)throw Error('allocation');
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
    if(gl.getError()!==gl.NO_ERROR||!valid(f))throw Error('mesh invalid');
    meshBytes=data.byteLength;vertices=data.length/6;stage=s.stageRevision;maxCombined=Math.max(maxCombined,r.peakBytes+2*meshBytes);
    if(maxCombined>CAP)throw Error('combined budget');return {...r,...stats()};
   }finally{gl.bindVertexArray(oldVAO);gl.bindBuffer(gl.ARRAY_BUFFER,oldBuffer);}
  }catch{ticket=null;clearMesh();gpu.dispose();gpu=createPackedSectionResidency(gl,{byteCap:CAP-RESERVE,verifyCurrent:f=>ticket===f&&valid(f)});return null;}finally{busy=false;}
 }
 async function draw(camera){
  if(closed||busy||!ticket||!mesh)return false;busy=true;const f=ticket;
  try{
   const now=await bridge.inspect(world);
   if(!now||now.revision!==f.canonicalRevision||now.record.lastRequestId!==f.lastRequestId||!same(now.record.progress,f.progress)||!same(now.record.identity,identity)||!valid(f)){ticket=null;return false;}
   if(!['eye','right','up','forward'].every(k=>Array.isArray(camera?.[k])&&camera[k].length===3&&camera[k].every(Number.isFinite)))return false;
   const old=gl.getParameter(gl.CURRENT_PROGRAM),oldVAO=gl.getParameter(gl.VERTEX_ARRAY_BINDING),depth=gl.isEnabled(gl.DEPTH_TEST),cull=gl.isEnabled(gl.CULL_FACE);
   try{gl.useProgram(program);gl.bindVertexArray(vao);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
    for(const k of ['eye','right','up','forward'])gl.uniform3fv(gl.getUniformLocation(program,k),k==='eye'?camera[k].map((v,i)=>v-patchOrigin[i]):camera[k]);
    gl.drawArrays(gl.TRIANGLES,0,vertices);return gl.getError()===gl.NO_ERROR;
   }finally{gl.useProgram(old);gl.bindVertexArray(oldVAO);if(!depth)gl.disable(gl.DEPTH_TEST);if(cull)gl.enable(gl.CULL_FACE);}
  }catch{ticket=null;return false;}finally{busy=false;}
 }
 return Object.freeze({refresh,draw,stats,dispose});
}
