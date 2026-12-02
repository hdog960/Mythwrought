import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
const out=process.env.VEILREACH_EVIDENCE??'artifacts/ground-water-frustum';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(new URL('tests/',process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/').href);
 await page.setContent('<canvas id="c" width="128" height="96"></canvas>');
 const report=await page.evaluate(async()=>{
  const {FourRegionWorld,fourRegionProfile}=await import('/src/manual-biomes/profile-world.mjs');
  const {VEILREACH_GENERATOR}=await import('/src/environment-ground.mjs');
  const {meshChunk}=await import('/src/voxel.mjs');
  const F=await import('/src/veilreach/native-volume-frustum.mjs'),A=await import('/src/veilreach/native-volume-appearance.mjs');
  const base=new FourRegionWorld(180,fourRegionProfile(180,VEILREACH_GENERATOR));
  const {Pack2LiveWorld}=await import('/src/pack2-world.mjs');
  const {pack2NormalizeState,pack2WaterSectionVertices}=await import('/src/pack2-integration.mjs');
  const {runtimeSectionForY}=await import('/src/world-height.mjs');
  const records=[],waterKeys=new Set();
  for(const [cx,cz] of [[2,1],[3,1],[2,2],[0,3]]){
    const x=cx*16+8,z=cz*16+8;
    for(let y=24;y<=64;y++)if(base.get(x,y,z)===0){
      records.push([x,y,z,76,pack2NormalizeState(76,{})]);waterKeys.add([cx,cz,runtimeSectionForY(y)].join(','));break;
    }
  }
  const world=new Pack2LiveWorld(base,records);
  const gl=document.querySelector('#c').getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
  if(!gl)throw Error('WebGL2 unavailable');
  const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const link=(v,f)=>{const p=gl.createProgram(),vs=compile(gl.VERTEX_SHADER,v),fs=compile(gl.FRAGMENT_SHADER,f);gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;};
  // Production physical position/depth arithmetic, not an atlas VP approximation.
  const program=link(`#version 300 es
precision highp float;
layout(location=0) in vec3 p;layout(location=1) in vec3 rgb;
uniform vec3 eye,forward,right,up;uniform float aspect,tan;
out vec3 c;
void main(){vec3 d=p-eye;float x=dot(d,right),y=dot(d,up),z=dot(d,forward);float pz=p.y>=35.&&z>68.?z-.0481:1.0015*z-.1501;gl_Position=vec4(x/(aspect*tan),y/tan,pz,z);c=rgb;}`,`#version 300 es
precision highp float;in vec3 c;uniform float alpha;out vec4 color;void main(){color=vec4(c,alpha);}`);
  const plane=link(`#version 300 es
void main(){vec2 p[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));gl_Position=vec4(p[gl_VertexID],0.,1.);}`,`#version 300 es
precision highp float;uniform float cut;out vec4 color;void main(){gl_FragDepth=cut;color=vec4(0.,1.,1.,1.);}`);
  const owners=[];let vertices=0;
  const add=(data,water)=>{
    if(!data.length)return;
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    owners.push({buffer,bounds:F.veilreachUploadedBounds(data),count:data.length/9,water});vertices+=data.length/9;
  };
  for(const [cx,cz] of [[2,1],[3,1],[2,2],[0,3]])add(meshChunk(world,cx,cz,0),false);
  for(const key of waterKeys){const [cx,cz,section]=key.split(',').map(Number);add(pack2WaterSectionVertices(world,cx,cz,section),true);}
  if(!owners.some(o=>o.water)||!owners.some(o=>!o.water))throw Error('missing real ground/water geometry');
  const u=Object.fromEntries(['eye','forward','right','up','aspect','tan','alpha'].map(k=>[k,gl.getUniformLocation(program,k)])),cut=gl.getUniformLocation(plane,'cut');
  const vao=gl.createVertexArray(),empty=gl.createVertexArray();
  gl.viewport(0,0,128,96);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.disable(gl.DITHER);gl.disable(gl.BLEND);
  const norm=v=>{const l=Math.hypot(...v);return v.map(n=>n/l);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const poses=[[[42.8,51.2,28.7],[57,103,39]],[[57.7,130.4,39.6],[57,109,39]],[[25,90,22],[50,105,48]],[[72,110,50],[25,85,20]],[[42,75,30],[-30,100,-20]],[[42,27,30],[50,23,25]]];
  const capture=(pose,depth,cull)=>{
    const [eye,target]=pose,forward=norm(target.map((n,i)=>n-eye[i])),right=norm(cross(forward,[0,1,0])),up=cross(right,forward),aspect=128/96,tan=Math.tan(72*Math.PI/360);
    const planes=F.veilreachSideFrustum(A.veilreachProductionVP({eye,forward,right,up,aspect,tan}));
    gl.clearColor(0,0,0,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);gl.bindVertexArray(vao);for(const [k,v] of Object.entries({eye,forward,right,up}))gl.uniform3fv(u[k],v);gl.uniform1f(u.aspect,aspect);gl.uniform1f(u.tan,tan);
    let rejected=0,rejectedVertices=0,waterRejected=0,groundRejected=0;
    for(const o of owners){if(cull&&F.veilreachOutsideSideFrustum(planes,o.bounds)){rejected++;rejectedVertices+=o.count;if(o.water)waterRejected++;else groundRejected++;continue;}
      if(o.water){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);}else{gl.disable(gl.BLEND);gl.depthMask(true);}gl.uniform1f(u.alpha,o.water?.45:1);
      gl.bindBuffer(gl.ARRAY_BUFFER,o.buffer);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,36,12);gl.drawArrays(gl.TRIANGLES,0,o.count);}
    gl.depthMask(true);gl.disable(gl.BLEND);
    if(depth!==null){gl.bindVertexArray(empty);gl.useProgram(plane);gl.uniform1f(cut,depth);gl.drawArrays(gl.TRIANGLES,0,3);}
    const pixels=new Uint8Array(128*96*4);gl.readPixels(0,0,128,96,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError()!==gl.NO_ERROR)throw Error('GL error');
    return {pixels,rejected,rejectedVertices,waterRejected,groundRejected};
  };
  let comparisons=0,differences=0,rejected=0,rejectedVertices=0,nonempty=0,waterRejected=0,groundRejected=0;
  for(const pose of poses)for(const depth of [null,.997,.9995]){
    const a=capture(pose,depth,false),b=capture(pose,depth,true);rejected+=b.rejected;rejectedVertices+=b.rejectedVertices;waterRejected+=b.waterRejected;groundRejected+=b.groundRejected;
    for(let i=0;i<a.pixels.length;i+=4){comparisons++;if(a.pixels.subarray(i,i+4).some((n,j)=>n!==b.pixels[i+j]))differences++;if(depth===null&&(a.pixels[i]||a.pixels[i+1]||a.pixels[i+2]))nonempty++;}
  }
  return {owners:owners.length,vertices,comparisons,differences,rejected,rejectedVertices,nonempty,waterRejected,groundRejected};
 });
 await writeFile(join(out,'report.json'),JSON.stringify({revision:process.env.VEILREACH_SOURCE,errors,...report},null,2));console.log(JSON.stringify(report));
 assert.equal(report.comparisons,221184);assert.equal(report.differences,0);assert.ok(report.waterRejected>0&&report.groundRejected>0&&report.nonempty>0);assert.deepEqual(errors,[]);
}finally{await browser.close();}
