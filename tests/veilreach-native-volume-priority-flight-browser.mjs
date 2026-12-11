import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/';
const out=process.env.VEILREACH_EVIDENCE??'artifacts/priority-flight';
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
    const C=await import('/src/veilreach/native-volume-close-baseline.mjs');
    const P=await import('/src/veilreach/native-volume-view-priority.mjs');
    const W=await import('/src/veilreach/native-volume-witnessed-shell.mjs');
    const terrain=G.createSkylands(180,G.VEILREACH_SOURCE_V2),focus={x:24,z:24,feet:120};
    const originalMask=new Set(['sky:0,1,5','sky:1,1,6','sky:2,0,6','sky:1,2,6']);
    let rows;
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
    const offer=(nextFocus=focus,priorityOwners=[])=>host.offer({sourceIdentity,terrain,rows,focus:nextFocus,revision,readRevision,readPhysical,priorityOwners});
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
    const direction=norm(sub(eye0,target)),close=target.map((n,i)=>n+direction[i]*16);
    const wanted={x:close[0],z:close[2],feet:close[1]-1.55};
    const capture=name=>{const info=draw(close,true),pixels=read();return {name,drawn:info.drawn,volumes:info.volume.drawn,pixels:Array.from(pixels),png:canvas.toDataURL('image/png')};};
    const census=rows=>{
      const c=camera(close,target,128,96),hits=new Map();let missing=0;
      for(let y=4;y<96;y+=8)for(let x=4;x<128;x+=8){
        const h=C.veilreachProxyRayOwner(rows,close,c.ray(x+.5,y+.5),originalMask);
        if(!h){missing++;continue;}
        const k=hits.get(h.key)??{key:h.key,hits:0,largeFaces:0,maxArea:0,nativeSectionShell:h.nativeSectionShell};
        k.hits++;if(h.area>=16)k.largeFaces++;k.maxArea=Math.max(k.maxArea,h.area);hits.set(h.key,k);
      }
      return {samples:192,missing,owners:[...hits.values()].sort((a,b)=>b.hits-a.hits)};
    };
    // Exact R20 final anchor/pose as necessary setup for the new policy.
    const build=C.prepareVeilreachCloseBaseline({terrain,world:{edits:new Map()},focus:wanted,revision,readRevision,readMasked:()=>originalMask});
    let next;do{next=build.next()}while(!next.done);if(!next.value.accepted)throw Error('baseline');rows=next.value.rows;
    const view=P.createVeilreachViewPriority(rows),viewSamples=eye=>{const c=camera(eye,target,128,96),rays=[];for(let y=4;y<96;y+=8)for(let x=4;x<128;x+=8)rays.push(c.ray(x+.5,y+.5));return rays;};
    const oldCensus=census(rows),priorCensus=view.select(close,viewSamples(close),originalMask),priorityOwners=priorCensus.priorityOwners;
    if(JSON.stringify(oldCensus.owners)!==JSON.stringify(priorCensus.owners)||oldCensus.missing!==priorCensus.missing)throw Error('indexed priority census changed');
    const initial=offer(wanted,priorityOwners),timings=[],errors=[];let frames=0,missing=0;
    async function frame(eye=close){
      const start=performance.now(),r=host.prepare({maxSteps:16,maxMs:4});
      if(r.reason&&!['gpu-fence','no-volume','protected'].includes(r.reason))errors.push(r);
      if(!draw(eye,true).drawn)missing++;host.finishFrame();timings.push(performance.now()-start);frames++;
      await new Promise(requestAnimationFrame);
    }
    while(host.stats().publications<1&&frames<1200)await frame();
    if(host.stats().publications!==1)throw Error('control bank absent');
    const before=capture('repaired-close-start'),old=host.stats(),startFrame=frames;
    const flight=[],selectionTimes=[];let lastOffer=null,outbound=null;
    // Actual camera moves from 16 to 40 and back. Sample current visual
    // intent at bounded 12-frame cadence; retain exact baseline identity.
    for(let i=0;i<=96;i++){
      const distance=16+24*(1-Math.abs(i-48)/48),eye=target.map((n,j)=>n+direction[j]*distance);
      if(i%12===0){
        const t=performance.now(),sample=view.select(eye,viewSamples(eye),originalMask);selectionTimes.push(performance.now()-t);
        const f={x:eye[0],z:eye[2],feet:eye[1]-1.55};lastOffer=offer(f,sample.priorityOwners);flight.push({i,distance,priority:sample.priorityOwners,offer:lastOffer});
      }
      await frame(eye);
      if(i===12){
        // Let a different camera position publish before the round trip returns to the resident bank.
        const holdStart=frames;
        while(host.stats().publications===old.publications&&frames-holdStart<1800)await frame(eye);
        const {publications,committedFocus}=host.stats();
        if(publications===old.publications||committedFocus?.x!==eye[0]||committedFocus?.z!==eye[2]||committedFocus?.feet!==eye[1]-1.55)
          throw Error('outbound camera did not publish');
        outbound={frames:frames-holdStart,publications,committedFocus};
      }
    }
    const offerNew=offer(wanted,priorityOwners),arrival=frames;
    while((host.stats().queued||host.stats().runtime.pending||host.stats().runtime.ready||host.stats().committedFocus?.x!==wanted.x)&&frames-arrival<1800)await frame();
    const after=capture('repaired-close-return'),finalStats=host.stats();
    const equalPixels=(a,b)=>a.every((v,i)=>v===b[i]);
    // Mask the four newly repaired owners with the actual host physical
    // predicate (simulated stream entries). No proxy is drawn for them.
    const beforeMask=read(),maskedBefore=draw(close,true),unmaskedPixels=read();
    for(const key of priorityOwners){natural.add(key);chunks.set(key,{section:1});}
    const maskedDraw=draw(close,true),maskedPixels=read();
    for(const key of priorityOwners){if(!originalMask.has(key)){natural.delete(key);chunks.delete(key);}}
    const restoredDraw=draw(close,true),restoredPixels=read();
    let maskChanged=0;for(let i=0;i<maskedPixels.length;i+=4)if(maskedPixels[i]!==unmaskedPixels[i]||maskedPixels[i+1]!==unmaskedPixels[i+1]||maskedPixels[i+2]!==unmaskedPixels[i+2])maskChanged++;
    const mask={before:maskedBefore.volume.drawn,masked:maskedDraw.volume.drawn,restored:restoredDraw.volume.drawn,changed:maskChanged,restoredExact:equalPixels(unmaskedPixels,restoredPixels)};
    const ownerChecks=rows.filter(r=>host.hasVisual(r.key)).length,snapshots=[before,after].map(({name,png})=>({name,png}));
    const summarize=values=>{const samples=[...values].sort((a,b)=>a-b),pct=p=>samples[Math.max(0,Math.ceil(samples.length*p)-1)];return {samples:samples.length,p95:pct(.95),p99:pct(.99),max:samples.at(-1)};};
    const admitted=finalStats.runtime.last.priorityOutcomes.filter(o=>o.reason==='connected-admitted'||o.reason==='admitted').map(o=>o.key);
    const initialAdmitted=old.runtime.last.priorityOutcomes.filter(o=>o.reason==='connected-admitted'||o.reason==='admitted').map(o=>o.key);
    host.dispose();const final=exchange.stats();gl.deleteProgram(program);const error=gl.getError();
    return {initial,old,outbound,offerNew,priorityOwners,priorCensus,anchor:next.value.anchor,rows:rows.length,frames,flight,arrivalFrames:frames-arrival,missing,errors,admitted,initialAdmitted,mask,returnExact:equalPixels(before.pixels,after.pixels),finalStats,ownerChecks,allocations,viewBytes:view.bytes,
      timing:summarize(timings.slice(startFrame)),selectionTiming:summarize(selectionTimes),snapshots,final,error};
  });
  const {snapshots,...metrics}=result;Object.assign(report,metrics);console.log(JSON.stringify(metrics));
  for(const s of snapshots)await writeFile(join(out,s.name+'.png'),Buffer.from(s.png.split(',')[1],'base64'));
  assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.errors,[]);assert.equal(report.error,0);
  assert.ok(report.initial.accepted&&report.offerNew.accepted);assert.equal(report.old.publications,1);assert.ok(report.finalStats.publications>=2);
  assert.equal(report.missing,0);assert.equal(report.ownerChecks,report.rows);assert.equal(report.allocations,1);
  assert.equal(report.finalStats.gpu.allocatedBytes,883440);assert.ok(report.finalStats.gpu.peakCpu<=2097152);
  assert.equal(report.priorCensus.samples,192);assert.deepEqual(report.initialAdmitted,report.priorityOwners);assert.deepEqual(report.admitted,report.priorityOwners);
  assert.equal(report.final.allocatedBytes,0);assert.equal(report.mask.before-report.mask.masked,4);assert.equal(report.mask.before,report.mask.restored);
  assert.ok(report.mask.changed>0&&report.mask.restoredExact);assert.ok(report.returnExact,'return view changed after flight');
  report.pass=true;
}finally{await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await browser.close();}
