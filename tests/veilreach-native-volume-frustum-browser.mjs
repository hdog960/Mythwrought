import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
const out=process.env.VEILREACH_EVIDENCE??'artifacts/frustum';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:320,height:240}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(new URL('tests/',process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/').href);
 await page.setContent('<canvas id="c" width="128" height="96"></canvas>');
 const report=await page.evaluate(async()=>{
  const G=await import('/src/veilreach/generation.mjs'),D=await import('/src/veilreach/distance.mjs'),H=await import('/src/veilreach/native-volume-hybrid.mjs'),X=await import('/src/veilreach/native-volume-exchange.mjs'),A=await import('/src/veilreach/native-volume-appearance.mjs');
  const terrain=G.createSkylands(180,G.VEILREACH_SOURCE_V2),focus={x:24,z:24,feet:120},masked=new Set(['sky:0,1,5','sky:1,1,6','sky:2,0,6','sky:1,2,6']);
  const finish=g=>{let r;do{r=g.next();}while(!r.done);return r.value;};
  const rows=finish(D.prepareAtlas(terrain,8,8,undefined,120,{},()=>({...focus,masked}))),bank=finish(H.prepareVeilreachHybridBank(terrain,rows,focus,{masked,maxVolumes:X.VEILREACH_FIXED_VOLUME_CAPACITY}));
  if(!bank.volumes.length)throw Error('missing native bank');
  const gl=document.querySelector('#c').getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
  if(!gl)throw Error('WebGL2 unavailable');
  const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const link=(v,f)=>{const vs=compile(gl.VERTEX_SHADER,v),fs=compile(gl.FRAGMENT_SHADER,f),p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;};
  const mesh=link('#version 300 es\nlayout(location=0) in vec3 p;layout(location=1) in vec3 rgb;uniform mat4 vp;out vec3 c;void main(){gl_Position=vp*vec4(p,1.);float w=gl_Position.w;gl_Position.z=w>68.?w-.0481:1.0015*w-.1501;c=rgb;}','#version 300 es\nprecision highp float;in vec3 c;out vec4 color;void main(){color=vec4(c,1.);}');
  const plane=link('#version 300 es\nvoid main(){vec2 p[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));gl_Position=vec4(p[gl_VertexID],0.,1.);}','#version 300 es\nprecision highp float;uniform float cut;out vec4 color;void main(){gl_FragDepth=cut;color=vec4(0.,1.,1.,1.);}');
  const matrix=gl.getUniformLocation(mesh,'vp'),cut=gl.getUniformLocation(plane,'cut'),exchange=X.createVeilreachHybridExchange(gl);
  const result=exchange.commit(bank,{revision:1,readRevision:()=>1,expectedOwners:new Set(rows.map(r=>r.key)),masked});
  if(!result.accepted)throw Error(JSON.stringify(result));
  gl.viewport(0,0,128,96);gl.disable(gl.BLEND);gl.disable(gl.DITHER);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
  const norm=a=>{const l=Math.hypot(...a);return a.map(n=>n/l);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const center=bank.volumes[0].origin.map(n=>n+8),poses=[
   {eye:[42.8,51.2,28.7],target:[57,103,39]},
   {eye:[57.7,130.4,39.6],target:[57,109,39]},
   {eye:center.map((n,i)=>n+[27,-5,-19][i]),target:center},
   {eye:center.map((n,i)=>n+[-22,14,21][i]),target:center}
  ];
  const appearance={skyLight:[1,1,1],fog:[.66,.77,.87],artQuality:1,fastReject:true};
  const capture=(pose,depth,productionState,mask)=>{
   const forward=norm(pose.target.map((n,i)=>n-pose.eye[i])),right=norm(cross(forward,[0,1,0])),up=cross(right,forward),vp=A.veilreachProductionVP({eye:pose.eye,forward,right,up,aspect:128/96,tan:.72});
   gl.clearColor(0,0,0,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   const info=exchange.draw({vp,eye:pose.eye,revision:1,masked:mask,appearance,productionState,drawMesh:({ranges,stride})=>{
    gl.useProgram(mesh);gl.uniformMatrix4fv(matrix,false,vp);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.UNSIGNED_BYTE,true,stride,20);
    for(const r of ranges)gl.drawElements(gl.TRIANGLES,r.count,gl.UNSIGNED_SHORT,r.first*2);
   }});
   if(!info.drawn||info.upstreamGlError)throw Error('draw error');
   if(depth!==null){gl.useProgram(plane);gl.drawArrays;gl.uniform1f(cut,depth);gl.drawArrays(gl.TRIANGLES,0,3);}
   const pixels=new Uint8Array(128*96*4);gl.readPixels(0,0,128,96,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   if(gl.getError()!==gl.NO_ERROR)throw Error('GL error');
   return {pixels,info};
  };
  let comparisons=0,differences=0,meshCulled=0,volumeCulled=0,nonempty=0;const cases=[];
  for(const mask of [masked,new Set([...masked,bank.volumes[0].key])])for(const pose of poses)for(const depth of [null,.997,.9995]){
   const a=capture(pose,depth,false,mask),b=capture(pose,depth,true,mask);let changed=0;
   for(let i=0;i<a.pixels.length;i+=4){if(a.pixels.subarray(i,i+4).some((n,j)=>n!==b.pixels[i+j]))changed++;if(depth===null&&(a.pixels[i]||a.pixels[i+1]||a.pixels[i+2]))nonempty++;}
   comparisons+=a.pixels.length/4;differences+=changed;meshCulled+=b.info.meshCulled;volumeCulled+=b.info.volumeCulled;
   cases.push({depth,changed,meshCulled:b.info.meshCulled,volumeCulled:b.info.volumeCulled,referenceVolumes:a.info.volume.drawn,culledVolumes:b.info.volume.drawn});
  }
  const stats=exchange.stats();exchange.dispose();gl.deleteProgram(mesh);gl.deleteProgram(plane);
  return {comparisons,differences,meshCulled,volumeCulled,nonempty,cases,stats,error:gl.getError()};
 });
 await writeFile(join(out,'report.json'),JSON.stringify({revision:process.env.VEILREACH_SOURCE,errors,...report},null,2));console.log(JSON.stringify(report));
 assert.equal(report.comparisons,294912);assert.equal(report.differences,0);assert.ok(report.meshCulled>0&&report.volumeCulled>0&&report.nonempty>0);assert.equal(report.error,0);assert.deepEqual(errors,[]);
}finally{await browser.close();}
