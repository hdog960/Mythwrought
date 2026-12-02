import {chromium} from 'playwright';
import {originalPerspectiveShaders as shaders} from '../src/age-of-integration/aw-perspective-diagnostic.mjs';
export async function openPerspectiveGpu(){
 const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await browser.newPage();await page.goto('about:blank');
 return {close:()=>browser.close(),async draw(vertices,cameras){
 return page.evaluate(({vertices,cameras,shaders})=>{
  const N=16,c=document.createElement('canvas');c.width=c.height=N;const gl=c.getContext('webgl2',{antialias:false,alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true,depth:true});if(!gl)throw Error('WebGL2');
  const make=(vs,fs)=>{const p=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;};
  const ps=[make(shaders.vertex,shaders.fragment),make(shaders.selectionVertex,shaders.selectionFragment)],buffer=gl.createBuffer(),data=new Float32Array(vertices);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  gl.viewport(0,0,N,N);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.DITHER);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
  const draw=(p,cam,quality)=>{gl.useProgram(p);const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   for(const [name,n,offset] of [['aPos',3,0],['aColor',3,12],['aUv',2,24],['aMat',1,32],['aKind',1,36]]){const l=gl.getAttribLocation(p,name);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,40,offset);}}
   const v=(n,x)=>gl.uniform3fv(gl.getUniformLocation(p,n),x),f=(n,x)=>gl.uniform1f(gl.getUniformLocation(p,n),x);
   v('uEye',cam.eye);v('uForward',cam.forward);v('uRight',cam.right);v('uUp',cam.up);f('uAspect',cam.aspect);f('uTan',cam.tan);v('uFog',[.17,.23,.31]);v('uSkyLight',[1,1,1]);f('uCaveHaze',.4);f('uArtQuality',quality);
   gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,data.length/10);const bytes=new Uint8Array(N*N*4);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,bytes);gl.deleteVertexArray(vao);return Array.from(bytes);};
  const results=cameras.map(cam=>({art:draw(ps[0],cam,1),economy:draw(ps[0],cam,0),pick:draw(ps[1],cam,0)}));if(gl.getError()!==gl.NO_ERROR)throw Error('GL error');gl.deleteBuffer(buffer);ps.forEach(p=>gl.deleteProgram(p));return {results,bytes:data.byteLength,subpixel:gl.getParameter(gl.SUBPIXEL_BITS)};
 },{vertices:Array.from(vertices),cameras,shaders});}};
}
