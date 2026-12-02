// Bounded isolated WebGL2 color-ID and depth readback. One active vertex buffer per batch.
// No global renderer registration or authority grant.
export function createSectionGpuProbe(gl){
 if(!gl||typeof gl.createVertexArray!=='function')throw Error('WebGL2 required');
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const vs=compile(gl.VERTEX_SHADER,`#version 300 es
 in vec3 p;in float id;uniform vec3 origin;uniform int axis;uniform float direction;uniform float span;uniform float range;flat out highp float face;
 void main(){vec3 q=p-origin;float a=q[axis];float u=q[(axis+1)%3];float v=q[(axis+2)%3];gl_Position=vec4(2.0*u/span-1.0,2.0*v/span-1.0,2.0*a*direction/range-1.0,1.0);face=id;}`);
 const fs=compile(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;flat in highp float face;out vec4 c;
 void main(){float z=floor(gl_FragCoord.z*65535.0+0.5);c=vec4(floor(face/256.0),mod(face,256.0),floor(z/256.0),mod(z,256.0))/255.0;}`);
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.deleteShader(vs);gl.deleteShader(fs);
 const buffer=gl.createBuffer(),vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(const [name,n,offset] of [['p',3,0],['id',1,12]]){const l=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,16,offset);}
 const uniforms=Object.fromEntries(['origin','axis','direction','span','range'].map(k=>[k,gl.getUniformLocation(program,k)]));
 let count=0,closed=false,peakBytes=0,draws=0,uploads=0;
 function upload(mesh){if(closed||!(mesh instanceof Float32Array)||mesh.length%24||mesh.length>196608*24||mesh.some((v,i)=>!Number.isFinite(v)||(i%4===3&&(!Number.isInteger(v)||v<1||v>65535))))throw Error('GPU mesh boundary');gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STREAM_DRAW);count=mesh.length/4;peakBytes=Math.max(peakBytes,mesh.byteLength);uploads++;}
 function draw({origin,axis,direction,span,range,width}){
  if(closed||!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isFinite)||![0,1,2].includes(axis)||![-1,1].includes(direction)||!Number.isFinite(span)||span<=0||!Number.isFinite(range)||range<=0||![1,8].includes(width))throw Error('GPU view boundary');
  gl.useProgram(program);gl.bindVertexArray(vao);gl.viewport(0,0,width,width);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.DITHER);
  gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform3fv(uniforms.origin,origin);gl.uniform1i(uniforms.axis,axis);gl.uniform1f(uniforms.direction,direction);gl.uniform1f(uniforms.span,span);gl.uniform1f(uniforms.range,range);
  gl.drawArrays(gl.TRIANGLES,0,count);const bytes=new Uint8Array(width*width*4);gl.readPixels(0,0,width,width,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
  if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error');draws++;return Array.from(bytes);
 }
 return Object.freeze({upload,draw,stats:()=>({peakBytes,draws,uploads,closed}),close(){if(closed)return;closed=true;gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);gl.deleteProgram(program);count=0;}});
}
export function packFaceIds(vertices,idForFace){
 if(!(vertices instanceof Float32Array)||vertices.length%18||typeof idForFace!=='function')throw Error('mesh format');
 const out=new Float32Array(vertices.length/3*4);for(let i=0,j=0;i<vertices.length;i+=3,j+=4){out[j]=vertices[i];out[j+1]=vertices[i+1];out[j+2]=vertices[i+2];out[j+3]=idForFace(Math.floor(i/18));}return out;
}
