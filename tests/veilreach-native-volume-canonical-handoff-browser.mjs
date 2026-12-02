import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/';
const out=process.env.VEILREACH_EVIDENCE??'artifacts/canonical-handoff';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:640,height:480},deviceScaleFactor:1});
const report={revision:process.env.VEILREACH_SOURCE,engine:'Chromium SwiftShader',pageErrors:[]};
page.on('pageerror',e=>report.pageErrors.push(e.message));
// Persist independent completed evidence immediately, even if a later
// physical or depth witness fails. No unqualified stage is marked pass.
await page.exposeFunction('persistVeilreachStage',async(stage,metrics,snapshots)=>{
  if(!['art','physical','depth'].includes(stage))throw Error('invalid evidence stage');
  for(const s of snapshots){
    if(!/^[a-z0-9-]+$/.test(s.name))throw Error('invalid capture name');
    await writeFile(join(out,s.name+'.png'),Buffer.from(s.png.split(',')[1],'base64'));
  }
  await writeFile(join(out,stage+'-stage.json'),JSON.stringify(metrics,null,2)+'\n');
  console.log('STAGE '+stage+' '+JSON.stringify(metrics));
});
try{
  await page.goto(new URL('tests/',origin).href);
  await page.setContent('<html><body style="margin:0"><canvas id="volume" width="128" height="96"></canvas></body></html>');
  const result=await page.evaluate(async()=>{
    const G=await import('/src/veilreach/generation.mjs'),D=await import('/src/veilreach/distance.mjs');
    const H=await import('/src/veilreach/native-volume-host.mjs'),X=await import('/src/veilreach/native-volume-exchange.mjs');
    const C=await import('/src/veilreach/native-volume-close-baseline.mjs');
    const P=await import('/src/veilreach/native-volume-view-priority.mjs');
    const B=await import('/src/veilreach/native-volume-gameplay-bridge.mjs');
    const A=await import('/src/veilreach/native-volume-appearance.mjs');
    const V=await import('/src/veilreach/native-volume.mjs');
    const M=await import('/src/manual-biomes/profile-world.mjs'),Q=await import('/src/voxel.mjs');
    const E=await import('/src/environment-ground.mjs'),Y=await import('/src/world-height.mjs');
    const terrain=G.createSkylands(180,G.VEILREACH_SOURCE_V2),focus={x:24,z:24,feet:120};
    const originalMask=new Set(['sky:0,1,5','sky:1,1,6','sky:2,0,6','sky:1,2,6']);
    let rows;
    const canvas=document.querySelector('#volume'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
    if(!gl)throw Error('WebGL2 required');
    // Compile directly before host catches any error. No textures allocated.
    const shaderProbe=V.createVeilreachVolumeGpu(gl);shaderProbe.dispose();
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

    const vs=compile(gl.VERTEX_SHADER,'#version 300 es\nlayout(location=0) in vec3 aPosition;layout(location=1) in vec3 aRGB;uniform mat4 uVP;uniform vec3 uEye;uniform bool uProduction;out vec3 rgb;out float distanceToEye;void main(){rgb=aRGB;distanceToEye=length(aPosition-uEye);gl_Position=uVP*vec4(aPosition,1.);if(uProduction)gl_Position.z=gl_Position.w>68.?gl_Position.w-.0481:1.0015*gl_Position.w-.1501;}');
    const fs=compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec3 rgb;in float distanceToEye;uniform bool uColor,uProduction;uniform vec3 uSkyLight,uFog;out vec4 outColor;void main(){vec3 c=uProduction?mix(rgb*uSkyLight,uFog,.88*smoothstep(55.,460.,distanceToEye)):rgb;outColor=uColor?vec4(c,1.):vec4(1.);}');
    const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.deleteShader(vs);gl.deleteShader(fs);const uVP=gl.getUniformLocation(program,'uVP'),uColor=gl.getUniformLocation(program,'uColor'),uEye=gl.getUniformLocation(program,'uEye'),uProduction=gl.getUniformLocation(program,'uProduction'),uSkyLight=gl.getUniformLocation(program,'uSkyLight'),uFog=gl.getUniformLocation(program,'uFog');
    gl.disable(gl.BLEND);gl.disable(gl.DITHER);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);
    let exchange=null,allocations=0;
    const makeHost=()=>H.createVeilreachVolumeHost(gl,{makeExchange:()=>{
      if(exchange&&exchange.stats().allocatedBytes!==0)throw Error('duplicate resident atlas');
      exchange=X.createVeilreachHybridExchange(gl);allocations++;return exchange;
    }});
    let sourceIdentity={},revision=1,natural=new Set(originalMask);
    let chunks=new Map([...originalMask].map(k=>[k,{section:1}]));
    let world={upperNaturalOccupied:key=>natural.has(key)};
    const readRevision=()=>revision,readPhysical=()=>({world,chunks});
    const host=B.createVeilreachGameplayBridge(gl,{readRevision,readPhysical,makeHost});
    const clear=()=>{gl.viewport(0,0,128,96);gl.clearColor(0,0,0,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);};
    const read=()=>{const p=new Uint8Array(128*96*4);gl.readPixels(0,0,128,96,gl.RGBA,gl.UNSIGNED_BYTE,p);return p;};
    const eye0=[31.24352078881717,127.591325553,21.535040539716967],target=[57,109,39];
    function draw(eye=eye0,color=false,appearance=null){
      const f=norm(sub(target,eye)),right=norm(cross(f,[0,1,0])),up=cross(right,f);
      const vp=appearance?A.veilreachProductionVP({eye,forward:f,right,up,aspect:128/96,tan:Math.tan(Math.PI/6)}):camera(eye,target,128,96).vp;clear();
      return host.draw({vp,eye,debug:color?0:2,appearance,drawMesh:({ranges,stride})=>{
        gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.useProgram(program);gl.uniformMatrix4fv(uVP,false,vp);gl.uniform1i(uColor,Number(color));gl.uniform3fv(uEye,eye);gl.uniform1i(uProduction,appearance?1:0);if(appearance){gl.uniform3fv(uSkyLight,appearance.skyLight);gl.uniform3fv(uFog,appearance.fog);}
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
    const priorCensus=view.select(close,viewSamples(close),originalMask),priorityOwners=priorCensus.priorityOwners;
    const offer=(nextFocus,eye)=>host.offer({sourceIdentity,terrain,rows,focus:nextFocus,revision,eye,rays:viewSamples(eye)});
    const initial=offer(wanted,close),timings=[],errors=[];let frames=0,missing=0;
    async function frame(eye=close){
      const start=performance.now(),r=host.prepare({maxSteps:16,maxMs:4});
      if(r.reason&&!['gpu-fence','no-volume','protected'].includes(r.reason))throw Error('host preparation: '+JSON.stringify(r));
      if(!draw(eye,true).drawn)missing++;host.finishFrame();timings.push(performance.now()-start);frames++;
      await new Promise(requestAnimationFrame);
    }
    while(host.stats().publications<1&&frames<1200)await frame();
    if(host.stats().publications!==1)throw Error('control bank absent '+JSON.stringify(host.stats()));
    const day={skyLight:[1,1,1],fog:[.66,.77,.87],artQuality:0,fastReject:false},art={...day,artQuality:1},fast={...art,fastReject:true};
    const captureMode=(name,eye,appearance,color=true)=>{const result=draw(eye,color,appearance),pixels=read();return {name,pixels:Array.from(pixels),png:canvas.toDataURL('image/png'),drawn:result.drawn,volumes:result.volume.drawn};};
    const plain=captureMode('economy-16',close,day),decorated=captureMode('material-art-16',close,art),optimized=captureMode('material-art-fast-16',close,fast);
    const far=target.map((v,i)=>v+direction[i]*96),f0=captureMode('material-art-96',far,art),f1=captureMode('material-art-fast-96',far,fast);
    const diff=(a,b)=>{let count=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])count++;return count;};
    const masks=[];for(const eye of [close,far]){
      const a=captureMode('mask',eye,art,false),b=captureMode('mask',eye,fast,false);masks.push(diff(a.pixels,b.pixels));
    }
    const times=[[],[]],summarize=a=>{const s=[...a].sort((a,b)=>a-b);return {samples:s.length,p50:s[Math.ceil(s.length*.5)-1],p95:s[Math.ceil(s.length*.95)-1],max:s.at(-1)};};
    // Interleaved synchronous completion, identical views and art settings.
    // This measures controlled software draw completion, not phone FPS.
    for(let i=0;i<24;i++)for(const mode of i%2?[1,0]:[0,1]){
      const eye=i%3===0?far:close,t=performance.now();draw(eye,true,mode?fast:art);gl.finish();times[mode].push(performance.now()-t);
    }
    const stats=host.stats(),admitted=stats.runtime.last.priorityOutcomes.filter(o=>o.reason==='connected-admitted'||o.reason==='admitted').map(o=>o.key),ownerChecks=rows.filter(r=>host.hasVisual(r.key)).length;
    // Real physical-source handoff in isolation: use the canonical world
    // implementation and meshChunk, not a fabricated natural owner flag.
    // The same seed/profile is used; no edits or save operations.
    const artMetrics={artChanged:diff(plain.pixels,decorated.pixels),fastChanged:diff(decorated.pixels,optimized.pixels),farFastChanged:diff(f0.pixels,f1.pixels),masks,timing:{original:summarize(times[0]),optimized:summarize(times[1])},frames,missing,admitted,ownerChecks,gpu:stats.gpu};
    await window.persistVeilreachStage('art',artMetrics,[plain,decorated,optimized,f0,f1].map(({name,png})=>({name,png})));
    const originalWorld=world,originalChunks=chunks;
    const profile=M.fourRegionProfile(180,E.VEILREACH_GENERATOR);
    world=new M.FourRegionWorld(180,profile);chunks=new Map();
    if(world.upperSourceProfile?.generator!==E.VEILREACH_GENERATOR||world.upperSourceProfile?.sourceVersion!==G.VEILREACH_SOURCE_V2||world.upperSourceProfile?.seed!==180)throw Error('canonical source profile mismatch');
    const key=priorityOwners[0],[cx,cz,physicalSection]=key.slice(4).split(',').map(Number),section=physicalSection+1;
    if(Y.runtimeMeshKey(cx,cz,section)!==key)throw Error('runtime owner key mismatch');
    const expectedOccupied=Boolean(terrain.sectionMask(cx,cz)&(1<<physicalSection));
    if(!expectedOccupied||world.upperNaturalOccupied(key)!==expectedOccupied)throw Error('canonical physical owner mismatch '+JSON.stringify({key,section,expectedOccupied,profile:world.upperSourceProfile}));
    // Cross-check all 4096 exact source cells, including vegetation,
    // against the canonical physical provider before its mesh is drawn.
    const bounds=Y.runtimeSectionBounds(section);let sourceCells=0,sourceSolid=0;
    for(let x=cx*16;x<cx*16+16;x++)for(let z=cz*16;z<cz*16+16;z++)for(let y=bounds.minY;y<=bounds.maxY;y++){
      const id=terrain.get(x,y,z),actual=world.get(x,y,z);sourceCells++;sourceSolid+=Number(id!==0);
      if(id!==actual)throw Error('physical source mismatch '+JSON.stringify({x,y,z,id,actual}));
    }
    const physical=Q.meshChunk(world,cx,cz,section);
    if(!(physical instanceof Float32Array)||!physical.length||physical.length%27)throw Error('invalid canonical physical mesh');
    const realBefore=captureMode('real-owner-before',close,art),physicalBuffer=gl.createBuffer(),physicalVao=gl.createVertexArray();
    gl.bindVertexArray(physicalVao);gl.bindBuffer(gl.ARRAY_BUFFER,physicalBuffer);gl.bufferData(gl.ARRAY_BUFFER,physical,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,36,12);
    gl.bindVertexArray(null);
    chunks.set(key,{section});const pending=captureMode('real-owner-pending',close,art);
    chunks.set(key,{section,buffer:physicalBuffer,count:physical.length/9});const masked=draw(close,true,art);
    const maskedPixels=Array.from(read());
    const f=norm(sub(target,close)),right=norm(cross(f,[0,1,0])),up=cross(right,f),vp=A.veilreachProductionVP({eye:close,forward:f,right,up,aspect:128/96,tan:Math.tan(Math.PI/6)});
    gl.bindVertexArray(physicalVao);gl.useProgram(program);gl.uniformMatrix4fv(uVP,false,vp);gl.uniform3fv(uEye,close);gl.uniform1i(uProduction,1);gl.uniform1i(uColor,1);gl.uniform3fv(uSkyLight,art.skyLight);gl.uniform3fv(uFog,art.fog);
    gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.drawArrays(gl.TRIANGLES,0,physical.length/9);
    const realPhysical={name:'real-owner-physical',pixels:Array.from(read()),png:canvas.toDataURL('image/png')};
    gl.bindVertexArray(null);chunks.delete(key);const realRestored=captureMode('real-owner-restored',close,art);
    const handoff={key,section,physicalSection,sourceCells,sourceSolid,profile:world.upperSourceProfile,physicalVertices:physical.length/9,physicalBytes:physical.byteLength,editCount:world.edits.size,sourceRevision:world.upperNaturalRevision,before:realBefore.volumes,pending:pending.volumes,masked:masked.volume.drawn,restored:realRestored.volumes,physicalChanged:diff(maskedPixels,realPhysical.pixels),restoredChanged:diff(realBefore.pixels,realRestored.pixels)};
    await window.persistVeilreachStage('physical',handoff,[realBefore,pending,realPhysical,realRestored].map(({name,png})=>({name,png})));
    gl.deleteBuffer(physicalBuffer);gl.deleteVertexArray(physicalVao);world=originalWorld;chunks=originalChunks;
    const snapshots=[plain,decorated,optimized,f0,f1,realBefore,pending,realPhysical,realRestored].map(({name,png})=>({name,png}));
    host.dispose();const final=exchange.stats();
    // Independent planar depth witness: direct occupied box and exact
    // conventional front quad, same game clip-Z, near/far branches. No
    // simultaneous second atlas: the repaired exchange is disposed.
    const cells=new Uint8Array(2048).fill(0x11),colors=new Uint8Array(64);colors.set([120,120,120,255],4);
    const bank=V.packVeilreachVolumeBank([{key:'plane',origin:[0,0,0],cells,colors,patchTop:0}]),gpu=V.createVeilreachVolumeGpu(gl);
    gpu.upload(bank);
    const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,0,16,0,0,16,16,0,0,0,0,16,16,0,0,16,0]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);gl.disableVertexAttribArray(1);gl.vertexAttrib3f(1,1,1,1);
    const qvs=compile(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}'),qfs=compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;uniform float uDepth;out vec4 c;void main(){gl_FragDepth=uDepth;c=vec4(1,0,0,1);}');
    const probe=gl.createProgram();gl.attachShader(probe,qvs);gl.attachShader(probe,qfs);gl.linkProgram(probe);if(!gl.getProgramParameter(probe,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(probe));gl.deleteShader(qvs);gl.deleteShader(qfs);
    const uDepth=gl.getUniformLocation(probe,'uDepth'),depthChecks=[];
    gl.disable(gl.CULL_FACE);
    for(const distance of [16,67.5,68.5,96]){
      const eye=[8,8,-distance],vp=A.veilreachProductionVP({eye,forward:[0,0,1],right:[1,0,0],up:[0,1,0],aspect:128/96,tan:Math.tan(Math.PI/6)}),expected=.5+.5*A.veilreachSkyClipZ(distance)/distance;
      for(const offset of [-.000002,.000002]){
        const observed=[];
        for(const mode of ['mesh','volume']){
          clear();gl.bindVertexArray(vao);gl.disable(gl.CULL_FACE);
          if(mode==='mesh'){
            gl.useProgram(program);gl.uniformMatrix4fv(uVP,false,vp);gl.uniform3fv(uEye,eye);gl.uniform1i(uProduction,1);gl.uniform1i(uColor,0);gl.drawArrays(gl.TRIANGLES,0,6);
          }else gpu.draw(vp,eye,2,new Set(),true,day);
          gl.useProgram(probe);gl.uniform1f(uDepth,expected+offset);gl.drawArrays(gl.TRIANGLES,0,3);
          const p=new Uint8Array(4);gl.readPixels(64,48,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);observed.push(p[0]===255&&p[1]===0&&p[2]===0);
        }
        depthChecks.push({distance,offset,expected,mesh:observed[0],volume:observed[1],pass:observed.every(v=>v===(offset<0))});
      }
    }
    await window.persistVeilreachStage('depth',{depthChecks},[]);
    gpu.dispose();gl.deleteBuffer(buf);gl.deleteVertexArray(vao);gl.deleteProgram(probe);gl.deleteProgram(program);const error=gl.getError();
    return {initial,priorityOwners,admitted,frames,missing,errors,stats,ownerChecks,rows:rows.length,allocations,artChanged:diff(plain.pixels,decorated.pixels),fastChanged:diff(decorated.pixels,optimized.pixels),farFastChanged:diff(f0.pixels,f1.pixels),masks,depthChecks,handoff,timing:{original:summarize(times[0]),optimized:summarize(times[1])},drawn:[plain,decorated,optimized,f0,f1].every(x=>x.drawn),final,error,snapshots};
  });
  const {snapshots,...metrics}=result;Object.assign(report,metrics);console.log(JSON.stringify(metrics));
  for(const s of snapshots)await writeFile(join(out,s.name+'.png'),Buffer.from(s.png.split(',')[1],'base64'));
  assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.errors,[]);assert.equal(report.error,0);
  assert.equal(report.missing,0);assert.equal(report.ownerChecks,report.rows);assert.equal(report.allocations,1);assert.ok(report.drawn);
  assert.deepEqual(report.admitted,report.priorityOwners);assert.equal(report.stats.gpu.allocatedBytes,883440);assert.ok(report.stats.gpu.peakCpu<=2097152);
  assert.ok(report.artChanged>0);assert.equal(report.fastChanged,0);assert.equal(report.farFastChanged,0);assert.deepEqual(report.masks,[0,0]);assert.equal(report.depthChecks.length,8);assert.ok(report.depthChecks.every(c=>c.pass));assert.equal(report.final.allocatedBytes,0);
  assert.equal(report.handoff.before-report.handoff.pending,1);assert.equal(report.handoff.pending,report.handoff.masked);assert.equal(report.handoff.before,report.handoff.restored);assert.equal(report.handoff.restoredChanged,0);assert.ok(report.handoff.physicalChanged>0);assert.equal(report.handoff.editCount,0);assert.equal(report.handoff.sourceCells,4096);assert.ok(report.handoff.sourceSolid>0);
  report.pass=true;
}finally{await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await browser.close();}
