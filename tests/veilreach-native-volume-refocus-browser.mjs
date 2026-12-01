import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/';
const out=process.env.VEILREACH_EVIDENCE??'artifacts/refocus';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:640,height:480},deviceScaleFactor:1});
const report={revision:process.env.VEILREACH_SOURCE,engine:'Chromium SwiftShader',pageErrors:[]};
page.on('pageerror',e=>report.pageErrors.push(e.message));
try{
  await page.goto(new URL('tests/',origin).href);
  await page.setContent('<html><body style="margin:0"><canvas id="volume" width="128" height="96"></canvas></body></html>');
  const result=await page.evaluate(async()=>{
    const G=await import('/src/veilreach/generation.mjs'),D=await import('/src/veilreach/distance.mjs');
    const H=await import('/src/veilreach/native-volume-host.mjs'),X=await import('/src/veilreach/native-volume-exchange.mjs');
    const terrain=G.createSkylands(180,G.VEILREACH_SOURCE_V2),focus={x:24,z:24,feet:120};
    const originalMask=new Set(['sky:0,1,5','sky:1,1,6','sky:2,0,6','sky:1,2,6']);
    const gen=D.prepareAtlas(terrain,8,8,undefined,120,{},()=>({...focus,masked:originalMask}));
    let r;do{r=gen.next()}while(!r.done);const rows=r.value;
    const canvas=document.querySelector('#volume'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
    if(!gl)throw Error('WebGL2 required');
    const norm=a=>{const l=Math.hypot(...a);return a.map(n=>n/l);};
    const sub=(a,b)=>a.map((n,i)=>n-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const mul=(a,b)=>Array.from({length:16},(_,i)=>{const row=i%4,col=Math.floor(i/4);let n=0;for(let k=0;k<4;k++)n+=a[k*4+row]*b[col*4+k];return n;});
    const transform=(m,p)=>Array.from({length:4},(_,i)=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]*p[3]);
    function camera(eye,target,w,h){
      const f=norm(sub(target,eye)),right=norm(cross(f,[0,1,0])),up=cross(right,f);
      const view=[right[0],up[0],-f[0],0,right[1],up[1],-f[1],0,right[2],up[2],-f[2],0,-dot(right,eye),-dot(up,eye),dot(f,eye),1];
      const tan=Math.tan(Math.PI/6),aspect=w/h,near=.5,far=256;
      const projection=[1/(tan*aspect),0,0,0,0,1/tan,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0];
      const vp=new Float32Array(mul(projection,view));
      // Derive the independent CPU reference from the actual Float32
      // projection rows submitted to WebGL, not the pre-rounding camera.
      const R=[vp[0],vp[4],vp[8]],U=[vp[1],vp[5],vp[9]],F=[vp[3],vp[7],vp[11]];
      const ray=(x,y)=>norm(F.map((v,i)=>v+R[i]*(2*x/w-1)/dot(R,R)+U[i]*(2*y/h-1)/dot(U,U)));
      const depth=p=>{const c=transform(vp,[...p,1]);return .5+.5*c[2]/c[3];};
      return {vp,ray,depth,f};
    }
    const compile=(type,source)=>{const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;};

    const vs=compile(gl.VERTEX_SHADER,'#version 300 es\nlayout(location=0) in vec3 aPosition;layout(location=1) in vec3 aRGB;uniform mat4 uVP;out vec3 rgb;void main(){rgb=aRGB;gl_Position=uVP*vec4(aPosition,1.);}');
    const fs=compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec3 rgb;uniform bool uColor;out vec4 outColor;void main(){outColor=uColor?vec4(rgb,1.):vec4(1.);}');
    const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.deleteShader(vs);gl.deleteShader(fs);const uVP=gl.getUniformLocation(program,'uVP'),uColor=gl.getUniformLocation(program,'uColor');
    gl.disable(gl.BLEND);gl.disable(gl.DITHER);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);
    let exchange=null,allocations=0;
    const host=H.createVeilreachVolumeHost(gl,{makeExchange:()=>{
      if(exchange&&exchange.stats().allocatedBytes!==0)throw Error('duplicate resident atlas');
      exchange=X.createVeilreachHybridExchange(gl);allocations++;return exchange;
    }});
    let sourceIdentity={},revision=1,natural=new Set(originalMask);
    let chunks=new Map([...originalMask].map(k=>[k,{section:1}]));
    const world={upperNaturalOccupied:key=>natural.has(key)};
    const readRevision=()=>revision,readPhysical=()=>({world,chunks});
    const offer=(nextFocus=focus)=>host.offer({sourceIdentity,terrain,rows,focus:nextFocus,revision,readRevision,readPhysical});
    const clear=()=>{gl.viewport(0,0,128,96);gl.clearColor(0,0,0,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);};
    const read=()=>{const p=new Uint8Array(128*96*4);gl.readPixels(0,0,128,96,gl.RGBA,gl.UNSIGNED_BYTE,p);return p;};
    const eye0=[31.24352078881717,127.591325553,21.535040539716967],target=[57,109,39];
    function draw(eye=eye0,color=false){
      const {vp}=camera(eye,target,128,96);clear();
      return host.draw({vp,eye,debug:color?0:2,drawMesh:({ranges,stride})=>{
        gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.useProgram(program);gl.uniformMatrix4fv(uVP,false,vp);gl.uniform1i(uColor,Number(color));
        gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride,0);
        gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.UNSIGNED_BYTE,true,stride,20);
        for(const r of ranges)gl.drawElements(gl.TRIANGLES,r.count,gl.UNSIGNED_SHORT,r.first*2);
      }});
    }
    // The first publication is necessary setup, not a new R18 result.
    const direction=norm(sub(eye0,target)),pose=d=>target.map((n,i)=>n+direction[i]*d);
    const atFocus=eye=>({x:eye[0],z:eye[2],feet:eye[1]-1.55});
    const capture=(eye,name)=>{const info=draw(eye,true),pixels=read();return {name,drawn:info.drawn,volumes:info.volume.drawn,
      pixels:Array.from(pixels),png:canvas.toDataURL('image/png')};};
    const initial=offer();let setupFrames=0;
    while(host.stats().publications<1&&setupFrames<1500){
      const r=host.prepare({maxSteps:16,maxMs:4});if(r.reason&&r.reason!=='gpu-fence')throw Error(JSON.stringify(r));
      if(!draw(eye0).drawn)throw Error('missing setup draw');host.finishFrame();setupFrames++;
      if(r.reason==='gpu-fence')await new Promise(requestAnimationFrame);
    }
    if(host.stats().publications!==1)throw Error('first publication absent');
    const old=host.stats(),before=capture(pose(16),'prior-focus-16');
    let frames=0,missing=0,settled=0,arrivedFrame=null;const samples=[],errors=[];
    // Real camera movement across 48 blocks, then hold exact close pose.
    // Offer actual camera-relative focus at every frame until the latest
    // target is genuinely committed, not merely queued/accepted.
    const close=pose(16),wanted=atFocus(close),same=(a,b)=>a&&a.x===b.x&&a.z===b.z&&a.feet===b.feet;
    while(frames<2500){
      const d=Math.max(16,64-frames*.5),eye=pose(d),f=atFocus(eye);if(d===16&&arrivedFrame===null)arrivedFrame=frames;
      const start=performance.now(),o=offer(f),r=host.prepare({maxSteps:16,maxMs:4});
      if(r.reason&&r.reason!=='gpu-fence'&&r.reason!=='no-volume'&&r.reason!=='protected')errors.push(r);
      if(!o.accepted)errors.push(o);if(!draw(eye,true).drawn)missing++;host.finishFrame();samples.push(performance.now()-start);frames++;
      if(o.reason==='already-settled'&&same(host.stats().committedFocus,wanted))settled++;else settled=0;
      if(settled>=60)break;
      if(r.reason==='gpu-fence')await new Promise(requestAnimationFrame);
    }
    const finalFocus=host.stats(),after=capture(close,'close-focus-16');let changed=0;
    for(let i=0;i<before.pixels.length;i+=4)if(before.pixels[i]!==after.pixels[i]||before.pixels[i+1]!==after.pixels[i+1]||before.pixels[i+2]!==after.pixels[i+2])changed++;
    const percentile=p=>[...samples].sort((a,b)=>a-b)[Math.ceil(samples.length*p)-1];
    const snapshots=[before,after].map(({name,png})=>({name,png}));
    const ownerChecks=rows.filter(r=>host.hasVisual(r.key)).length;host.dispose();const final=exchange.stats();gl.deleteProgram(program);const error=gl.getError();
    return {initial,old,setupFrames,frames,missing,settled,arrivedFrame,errors,finalFocus,wanted,changed,ownerChecks,owners:rows.length,allocations,
      beforeVolumes:before.volumes,afterVolumes:after.volumes,timing:{p95:percentile(.95),p99:percentile(.99),max:Math.max(...samples)},snapshots,final,error};
  });
  const {snapshots,...metrics}=result;Object.assign(report,metrics);console.log(JSON.stringify(metrics));
  for(const s of snapshots)await writeFile(join(out,s.name+'.png'),Buffer.from(s.png.split(',')[1],'base64'));
  assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.errors,[]);assert.equal(report.error,0);
  assert.ok(report.initial.accepted);assert.equal(report.old.publications,1);
  assert.equal(report.missing,0);assert.equal(report.settled,60);assert.deepEqual(report.finalFocus.committedFocus,report.wanted);
  assert.ok(report.finalFocus.publications>=2);assert.equal(report.finalFocus.runtime.canceled,0);
  assert.equal(report.ownerChecks,report.owners);assert.equal(report.allocations,1);
  assert.equal(report.finalFocus.gpu.allocatedBytes,883440);assert.ok(report.finalFocus.gpu.peakCpu<=2097152);
  assert.ok(report.beforeVolumes>0&&report.afterVolumes>0);assert.equal(report.final.allocatedBytes,0);
  report.pass=true;
}finally{await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await browser.close();}
