import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/';
const out=process.env.VEILREACH_EVIDENCE??'artifacts/flight-host';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:640,height:480},deviceScaleFactor:1});
const report={revision:process.env.VEILREACH_SOURCE,engine:'Chromium SwiftShader',errors:[]};
page.on('pageerror',e=>report.errors.push(e.message));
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

    const vs=compile(gl.VERTEX_SHADER,'#version 300 es\nlayout(location=0) in vec3 aPosition;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aPosition,1.);}');
    const fs=compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 outColor;void main(){outColor=vec4(1.);}');
    const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.deleteShader(vs);gl.deleteShader(fs);const uVP=gl.getUniformLocation(program,'uVP');
    gl.disable(gl.BLEND);gl.disable(gl.DITHER);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);
    let exchange=null,allocations=0;
    const host=H.createVeilreachVolumeHost(gl,{makeExchange:()=>{
      if(exchange&&exchange.stats().allocatedBytes!==0)throw Error('duplicate resident atlas');
      exchange=X.createVeilreachHybridExchange(gl);allocations++;return exchange;
    }});
    let sourceIdentity={},revision=1,natural=new Set(originalMask);
    let chunks=new Map([...originalMask].map(k=>[k,{section:1}]));
    const world={upperNaturalOccupied:key=>natural.has(key)};
    const offer=(nextFocus=focus)=>host.offer({sourceIdentity,terrain,rows,focus:nextFocus,revision,readRevision:()=>revision,
      readPhysical:()=>({world,chunks})});
    const clear=()=>{gl.viewport(0,0,128,96);gl.clearColor(0,0,0,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);};
    const read=()=>{const p=new Uint8Array(128*96*4);gl.readPixels(0,0,128,96,gl.RGBA,gl.UNSIGNED_BYTE,p);return p;};
    const eye0=[31.24352078881717,127.591325553,21.535040539716967],target=[57,109,39];
    function draw(eye=eye0){
      const {vp}=camera(eye,target,128,96);clear();
      return host.draw({vp,eye,debug:2,drawMesh:({ranges,stride})=>{
        gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.useProgram(program);gl.uniformMatrix4fv(uVP,false,vp);
        gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride,0);
        for(const r of ranges)gl.drawElements(gl.TRIANGLES,r.count,gl.UNSIGNED_SHORT,r.first*2);
      }});
    }
    const initial=offer();let frames=0,missing=0,frameErrors=[],result=null;const prepareTimes=[],drawTimes=[],frameTimes=[],offers=[];
    while(frames<1500){
      const frameStart=performance.now();const phase=Math.min(frames/80,1),eye=eye0.map((n,i)=>n+[3,1,2][i]*phase);
      if(frames>0)offers.push(offer({x:eye[0],z:eye[2],feet:eye[1]-1.55}));
      const start=performance.now();result=host.prepare({maxSteps:16,maxMs:4});prepareTimes.push(performance.now()-start);
      if(result.reason&&!['gpu-fence'].includes(result.reason)){frameErrors.push(result);break;}
      const drawStart=performance.now();const info=draw(eye);drawTimes.push(performance.now()-drawStart);if(!info.drawn)missing++;
      host.finishFrame();frames++;frameTimes.push(performance.now()-frameStart);
      if(host.stats().publications===1)break;
      if(result.reason==='gpu-fence')await new Promise(requestAnimationFrame);
    }
    const upgraded=host.stats(),ownerChecks=rows.filter(r=>host.hasVisual(r.key)).length;
    const percentile=(values,p)=>[...values].sort((a,b)=>a-b)[Math.max(0,Math.ceil(values.length*p)-1)];
    const timing=Object.fromEntries(Object.entries({prepare:prepareTimes,draw:drawTimes,hostCpu:frameTimes}).map(([k,v])=>[k,{samples:v.length,p95:percentile(v,.95),p99:percentile(v,.99),max:Math.max(...v)}]));
    const first=draw(),visible=read();
    const occupied=visible.filter((n,i)=>i%4===0&&n!==0).length;
    // Every row is excluded using the exact host predicate, half natural
    // occupied and half physical buffered. No stale volume or mesh survives.
    natural=new Set(rows.filter((_,i)=>i%2===0).map(r=>r.key));
    chunks=new Map(rows.map((r,i)=>[r.key,i%2?{section:r.section,buffer:{},count:6}:{section:r.section}]));
    const masked=draw(),maskedPixels=read(),black=maskedPixels.every((n,i)=>i%4===3||n===0);
    const maskedCoverage=rows.filter(r=>host.hasVisual(r.key)).length;
    natural=new Set(originalMask);chunks=new Map([...originalMask].map(k=>[k,{section:1}]));
    const restored=draw(),same=read().every((n,i)=>n===visible[i]);
    // Source revision invalidates coverage before a new baseline can publish.
    revision++;
    const staleDraw=draw(),staleOwners=rows.filter(r=>host.hasVisual(r.key)).length;
    const next=offer(),deferred=host.prepare({maxSteps:1,maxMs:4}),fence=host.finishFrame();
    let nextResult=null;
    for(let i=0;i<100;i++){
      await new Promise(requestAnimationFrame);
      nextResult=host.prepare({maxSteps:1,maxMs:4});
      if(host.stats().accepted===2)break;
      if(nextResult.reason&&nextResult.reason!=='gpu-fence')break;
    }
    const freshOwners=rows.filter(r=>host.hasVisual(r.key)).length,newBaseline=draw();
    // Real GL resources are disposed before creating the next world bank.
    sourceIdentity={};const replaced=offer(),oldDisposed=exchange.stats().allocatedBytes;
    const replacement=host.prepare({maxSteps:1,maxMs:4}),newWorldDraw=draw(),worldOwners=rows.filter(r=>host.hasVisual(r.key)).length;
    host.dispose();const final=exchange.stats();gl.deleteProgram(program);const error=gl.getError();
    return {initial,frames,missing,frameErrors,result,upgraded,ownerChecks,owners:rows.length,first,occupied,masked,black,maskedCoverage,restored,same,timing,offers:offers.length,coalesced:offers.filter(o=>o.reason==='focus-coalesced').length,
      staleDraw,staleOwners,next,deferred,fence,nextResult,freshOwners,newBaseline,replaced,oldDisposed,replacement,newWorldDraw,worldOwners,allocations,final,error};
  });
  Object.assign(report,result);console.log(JSON.stringify(result));
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.frameErrors,[]);assert.equal(report.error,0);assert.ok(report.initial.accepted);
  assert.ok(report.frames>1&&report.upgraded.publications===1&&report.upgraded.fences>0);
  assert.equal(report.missing,0);assert.ok(report.offers>0&&report.coalesced>0);assert.equal(report.upgraded.runtime.requests,1);assert.equal(report.upgraded.runtime.canceled,0);assert.equal(report.upgraded.runtime.last.owners,32);
  assert.equal(report.upgraded.gpu.allocatedBytes,883440);assert.ok(report.upgraded.gpu.peakCpu<=2097152);
  assert.equal(report.ownerChecks,report.owners);assert.equal(report.first.volume.drawn,32);assert.ok(report.occupied>0);
  assert.equal(report.masked.volume.drawn,0);assert.equal(report.masked.meshRanges,0);assert.ok(report.black&&report.same);
  assert.equal(report.maskedCoverage,report.owners);assert.equal(report.staleDraw.drawn,false);assert.equal(report.staleOwners,0);
  assert.ok(report.next.accepted);assert.equal(report.deferred.reason,'gpu-fence');assert.ok(report.fence);
  assert.equal(report.freshOwners,report.owners);assert.ok(report.newBaseline.drawn);
  assert.ok(report.replaced.accepted&&report.newWorldDraw.drawn);assert.equal(report.oldDisposed,0);
  assert.equal(report.worldOwners,report.owners);assert.equal(report.allocations,2);assert.equal(report.final.allocatedBytes,0);
  report.pass=true;
}finally{await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await browser.close();}
