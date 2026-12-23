import {CAPACITY} from './pool.mjs';
// Same near-terrain projection as main; host supplies the actual render camera.
export const PARTICLE_VERTEX=`#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aColor;
layout(location=2) in float aDiameter;
layout(location=3) in float aAlpha;
uniform vec3 uEye,uForward,uRight,uUp;
uniform vec2 uResolution;
uniform float uTan;
out vec3 vColor; out float vAlpha; out vec2 vCorner;
void main(){
 vec2 corners[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(-1,1),vec2(-1,1),vec2(1,-1),vec2(1,1));
 vec3 d=aPosition-uEye; float z=dot(d,uForward); vCorner=corners[gl_VertexID];
 vColor=aColor; vAlpha=aAlpha;
 if(z<=.075){gl_Position=vec4(2,2,2,1);return;}
 vec2 clip=vec2(dot(d,uRight)/(uResolution.x/uResolution.y*uTan),dot(d,uUp)/uTan);
 clip+=vCorner*clamp(aDiameter,1.0,16.0)/uResolution*z;
 gl_Position=vec4(clip,1.0015*z-.1501,z);
}`;
export const PARTICLE_FRAGMENT=`#version 300 es
precision highp float;
in vec3 vColor; in float vAlpha; in vec2 vCorner;
out vec4 outColor;
void main(){float a=(1.0-smoothstep(.55,1.0,length(vCorner)))*clamp(vAlpha,0.0,1.0);if(a<.01)discard;outColor=vec4(vColor,a);}`;
const vec=(v,n)=>v?.length===n&&Array.from(v).every(Number.isFinite);
export function createParticleRenderer(gl,pool){
 if(!gl||typeof gl.drawArraysInstanced!=='function'||typeof pool?.writeBatch!=='function')throw new TypeError('WebGL2 and particle pool required');
 const batch=new Float32Array(CAPACITY*8);let resources=null,disposed=false;
 const lost=()=>gl.isContextLost();
 function destroy(r){if(!r||lost())return;gl.deleteVertexArray(r.vao);gl.deleteBuffer(r.buffer);gl.deleteProgram(r.program);}
 function initialize(){
  if(disposed||lost())return false;if(resources)return true;
  const oldVao=gl.getParameter(gl.VERTEX_ARRAY_BINDING),oldBuffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING);let program,vao,buffer,vs,fs;
  function shader(type,code){const s=gl.createShader(type);if(!s)throw Error('shader allocation');gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(message);}return s;}
  try{vs=shader(gl.VERTEX_SHADER,PARTICLE_VERTEX);fs=shader(gl.FRAGMENT_SHADER,PARTICLE_FRAGMENT);program=gl.createProgram();if(!program)throw Error('program allocation');gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));vao=gl.createVertexArray();buffer=gl.createBuffer();if(!vao||!buffer)throw Error('buffer allocation');gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,batch.byteLength,gl.DYNAMIC_DRAW);for(const [i,n,offset] of [[0,3,0],[1,3,12],[2,1,24],[3,1,28]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,offset);gl.vertexAttribDivisor(i,1);}const u=Object.fromEntries(['Eye','Forward','Right','Up','Resolution','Tan'].map(k=>[k,gl.getUniformLocation(program,'u'+k)]));if(Object.values(u).some(v=>v===null))throw Error('missing uniform');resources={program,vao,buffer,u};return true;
  }catch{if(!lost()){if(vao)gl.deleteVertexArray(vao);if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);}return false;}
  finally{if(!lost()){if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);gl.bindVertexArray(oldVao);gl.bindBuffer(gl.ARRAY_BUFFER,oldBuffer);}}
 }
 function draw(camera,{enabled=true}={}){
  if(disposed||lost()||!enabled||!camera||!vec(camera.eye,3)||!vec(camera.forward,3)||!vec(camera.right,3)||!vec(camera.up,3)||!vec(camera.resolution,2)||camera.resolution.some(v=>v<=0)||!Number.isFinite(camera.tan)||camera.tan<=0)return 0;
  const n=pool.writeBatch(batch);if(!Number.isInteger(n)||n<1||n>CAPACITY||!initialize())return 0;
  for(let i=0;i<n*8;i++)if(!Number.isFinite(batch[i]))return 0;
  const r=resources,p=k=>gl.getParameter(gl[k]);const state={program:p('CURRENT_PROGRAM'),vao:p('VERTEX_ARRAY_BINDING'),buffer:p('ARRAY_BUFFER_BINDING'),blend:gl.isEnabled(gl.BLEND),depth:gl.isEnabled(gl.DEPTH_TEST),cull:gl.isEnabled(gl.CULL_FACE),mask:p('DEPTH_WRITEMASK'),func:p('DEPTH_FUNC'),srcRGB:p('BLEND_SRC_RGB'),dstRGB:p('BLEND_DST_RGB'),srcAlpha:p('BLEND_SRC_ALPHA'),dstAlpha:p('BLEND_DST_ALPHA'),eqRGB:p('BLEND_EQUATION_RGB'),eqAlpha:p('BLEND_EQUATION_ALPHA')};
  const enable=(cap,on)=>on?gl.enable(cap):gl.disable(cap);
  try{gl.useProgram(r.program);gl.bindVertexArray(r.vao);gl.bindBuffer(gl.ARRAY_BUFFER,r.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,batch,0,n*8);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendEquationSeparate(gl.FUNC_ADD,gl.FUNC_ADD);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);for(const [k,v] of [['Eye',camera.eye],['Forward',camera.forward],['Right',camera.right],['Up',camera.up]])gl.uniform3fv(r.u[k],v);gl.uniform2fv(r.u.Resolution,camera.resolution);gl.uniform1f(r.u.Tan,camera.tan);gl.drawArraysInstanced(gl.TRIANGLES,0,6,n);return n;
  }finally{if(!lost()){gl.useProgram(state.program);gl.bindVertexArray(state.vao);gl.bindBuffer(gl.ARRAY_BUFFER,state.buffer);enable(gl.BLEND,state.blend);enable(gl.DEPTH_TEST,state.depth);enable(gl.CULL_FACE,state.cull);gl.depthMask(state.mask);gl.depthFunc(state.func);gl.blendFuncSeparate(state.srcRGB,state.dstRGB,state.srcAlpha,state.dstAlpha);gl.blendEquationSeparate(state.eqRGB,state.eqAlpha);}}
 }
 // Host calls these on the existing context lifecycle, not a second canvas.
 function contextLost(){resources=null;pool.clear?.();}
 function contextRestored(){if(disposed||lost())return false;return initialize();}
 function dispose(){if(disposed)return;disposed=true;destroy(resources);resources=null;}
 return Object.freeze({draw,contextLost,contextRestored,dispose});
}
