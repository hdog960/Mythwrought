import {chromium} from 'playwright';
export async function openGpuProbe(){
 const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage();
 await page.goto('about:blank');
 return {close:()=>browser.close(),async verify(triangles,rays){
 return page.evaluate(({triangles,rays})=>{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
 const gl=canvas.getContext('webgl2',{antialias:false,depth:true,preserveDrawingBuffer:true});if(!gl)throw Error('no WebGL2');
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'#version 300 es\nin vec3 p;void main(){gl_Position=vec4(p,1.0);}'));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;uniform float kind;out vec4 c;void main(){float z=floor(gl_FragCoord.z*65535.0+0.5);c=vec4(kind/255.0,floor(z/256.0)/255.0,mod(z,256.0)/255.0,1.0);}'));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const buffer=gl.createBuffer(),loc=gl.getAttribLocation(program,'p'),kind=gl.getUniformLocation(program,'kind');gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.DITHER);gl.viewport(0,0,1,1);
 const draw=(a,k)=>{gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STREAM_DRAW);gl.uniform1f(kind,k);gl.drawArrays(gl.TRIANGLES,0,a.length/3);};
 const bytes=new Uint8Array(4),out={rays:0,guard:0,terrain:0,miss:0,ties:0,maxDepthError:0};
 for(const r of rays){
  const {o,axis,sign,range,expected,terrain}=r,u=(axis+1)%3,v=(axis+2)%3;
  const vertices=[];for(const tri of triangles)for(const p of tri)vertices.push((p[u]-o[u])*32,(p[v]-o[v])*32,(p[axis]-o[axis])*(-sign)*2/range-1);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);draw(vertices,1);
  if(terrain!==null){const z=terrain*2/range-1;draw([-1,-1,z,1,-1,z,1,1,z,-1,-1,z,1,1,z,-1,1,z],2);}
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,bytes);const k=bytes[0],t=(bytes[1]*256+bytes[2])*range/65535;
  if(!expected.k.includes(k))throw Error('GPU selection mismatch '+JSON.stringify({r,k,t}));
  if(k){const e=Math.abs(t-expected.t);if(e>range*2/65535)throw Error('GPU depth mismatch '+JSON.stringify({r,k,t,e}));out.maxDepthError=Math.max(out.maxDepthError,e);}
  out.rays++;if(k===1)out.guard++;else if(k===2)out.terrain++;else out.miss++;if(expected.k.length>1)out.ties++;
 }
 const error=gl.getError();if(error!==gl.NO_ERROR)throw Error('GL error '+error);gl.deleteBuffer(buffer);gl.deleteProgram(program);return out;
 },{triangles,rays});}};
}
