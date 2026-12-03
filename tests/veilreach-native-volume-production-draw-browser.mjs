import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/';
const out=process.env.VEILREACH_EVIDENCE??'artifacts/production-draw';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:640,height:480},deviceScaleFactor:1});
const report={revision:process.env.VEILREACH_SOURCE,engine:'Chromium SwiftShader',pageErrors:[]};
page.on('pageerror',e=>report.pageErrors.push(e.message));
// Persist independent completed evidence immediately, even if a later
// physical or depth witness fails. No unqualified stage is marked pass.
await page.exposeFunction('persistVeilreachStage',async(stage,metrics,snapshots)=>{
  if(!['production','handoff','cache'].includes(stage))throw Error('invalid evidence stage');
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
    const PD=await import('/src/veilreach/native-volume-production-draw.mjs'),S=await import('/src/storybook-materials.mjs'),nonblockGeometry=await import('/src/nonblock/candidate-scene.mjs');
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

    // Compile the literal VS/FS expressions from the pinned real main,
    // not a diagnostic approximation. No execution of main or its state.
    const mainSource=await (await fetch('/src/main.mjs')).text(),startShader=mainSource.indexOf('  const VS=['),endShader=mainSource.indexOf('  let program,skyProgram',startShader);
    if(startShader<0||endShader<=startShader)throw Error('main shader extraction failed');
    const {VEILREACH_DEEPSTONE_ART}=await import('/src/veilreach/native-volume-material-art.mjs');
    const shaders=new Function('VEILREACH_DISTANCE_OFFSET','STORYBOOK_MATERIAL_FRAGMENT_SHADER','nonblockGeometry','VEILREACH_DEEPSTONE_ART',
      mainSource.slice(startShader,endShader)+'\nreturn {VS,FS};')(D.VEILREACH_DISTANCE_OFFSET,S.STORYBOOK_MATERIAL_FRAGMENT_SHADER,nonblockGeometry,VEILREACH_DEEPSTONE_ART);
    const vs=compile(gl.VERTEX_SHADER,shaders.VS),fs=compile(gl.FRAGMENT_SHADER,shaders.FS),program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.deleteShader(vs);gl.deleteShader(fs);
    const attributes=Object.fromEntries([['atPos','aPos'],['atColor','aColor'],['atUv','aUv'],['atMat','aMat']].map(([k,name])=>[k,gl.getAttribLocation(program,name)]));
    const U=Object.fromEntries(['uEye','uForward','uRight','uUp','uAspect','uTan','uVeilreachWorld','uSkyLight','uFog','uCaveHaze','uArtQuality'].map(k=>[k,gl.getUniformLocation(program,k)]));
    gl.disable(gl.BLEND);gl.disable(gl.DITHER);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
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
    const drawProduction=PD.createVeilreachProductionDraw(gl,host);
    const appearance={skyLight:[1,1,1],fog:[.66,.77,.87],artQuality:1,fastReject:true};
    function cameraState(eye){
      const f=norm(sub(target,eye)),right=norm(cross(f,[0,1,0])),up=cross(right,f);
      return {eye,forward:f,right,up,aspect:128/96,tan:Math.tan(Math.PI/6)};
    }
    function bindTerrain(c,app){
      gl.useProgram(program);
      for(const [name,value] of [['uEye',c.eye],['uForward',c.forward],['uRight',c.right],['uUp',c.up],['uSkyLight',app.skyLight],['uFog',app.fog]])gl.uniform3fv(U[name],value);
      for(const [name,value] of [['uAspect',c.aspect],['uTan',c.tan],['uVeilreachWorld',1],['uCaveHaze',0],['uArtQuality',app.artQuality]])gl.uniform1f(U[name],value);
    }
    function draw(eye=eye0,color=true,app=appearance){
      const c=cameraState(eye);clear();bindTerrain(c,app);
      return drawProduction({program,attributes,camera:c,appearance:app});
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
    const policy={terrain,focus:wanted},rays=viewSamples(close);
    const sourceCensus=view.selectSource(close,rays,originalMask,policy),priorityOwners=sourceCensus.priorityOwners;
    if(!sourceCensus.sourceChecks)throw Error('Missing actual terrain source sample');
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
    const captureMode=(name,eye=close,app=appearance)=>{const result=draw(eye,true,app),pixels=read();return {name,pixels:Array.from(pixels),png:canvas.toDataURL('image/png'),drawn:result.drawn,volumes:result.volume.drawn};};
    const diff=(a,b)=>{let count=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])count++;return count;};
    const production=captureMode('actual-terrain-program-16'),far=target.map((v,i)=>v+direction[i]*96),productionFar=captureMode('actual-terrain-program-96',far);
    const stats=host.stats(),admitted=stats.runtime.last.priorityOutcomes.filter(o=>o.reason==='connected-admitted'||o.reason==='admitted').map(o=>o.key);
    const ownerChecks=rows.filter(r=>host.hasVisual(r.key)).length;
    const productionMetrics={attributes,frames,missing,admitted,ownerChecks,gpu:stats.gpu,drawn:production.drawn&&productionFar.drawn};
    await window.persistVeilreachStage('production',productionMetrics,[production,productionFar].map(({name,png})=>({name,png})));
    // Same camera samples as the actual bridge. Compare repeated exact
    // view selection with direct selection on the same resident rows.
    const request={sourceIdentity,terrain,rows,focus:wanted,revision,eye:close,rays};
    const cacheBefore=host.stats(),selectionTimes=[],offerTimes=[],equal=[];
    for(let i=0;i<32;i++){
      const one=()=>{const start=performance.now(),r=view.selectSource(close,rays,originalMask,policy);selectionTimes.push(performance.now()-start);return r.priorityOwners;};
      const two=()=>{const start=performance.now(),r=host.offer(request);offerTimes.push(performance.now()-start);return r.priorityOwners;};
      const a=i%2?two():one(),b=i%2?one():two();equal.push(JSON.stringify(a)===JSON.stringify(b));
    }
    const summarize=a=>{const s=[...a].sort((a,b)=>a-b);return {samples:s.length,p50:s[Math.ceil(s.length*.5)-1],p95:s[Math.ceil(s.length*.95)-1],total:a.reduce((n,v)=>n+v,0)};};
    const cacheAfter=host.stats(),cache={hits:cacheAfter.viewHits-cacheBefore.viewHits,misses:cacheAfter.viewMisses-cacheBefore.viewMisses,bytes:cacheAfter.viewCacheBytes,equal:equal.every(Boolean),uncached:summarize(selectionTimes),cachedOffer:summarize(offerTimes),publications:cacheAfter.publications,requests:cacheAfter.runtime.requests};
    await window.persistVeilreachStage('cache',cache,[]);
    // Mirror the actual production streamer's separate pending map and
    // synchronous upload-before-resident-publication contract. Historical
    // natural-owner mask remains unchanged, including zero-count owners.
    const originalWorld=world,originalChunks=chunks;
    world=new M.FourRegionWorld(180,M.fourRegionProfile(180,E.VEILREACH_GENERATOR));chunks=new Map();
    if(world.upperSourceProfile?.sourceVersion!==G.VEILREACH_SOURCE_V2)throw Error('canonical source profile mismatch');
    const key=priorityOwners[0],[cx,cz,physicalSection]=key.slice(4).split(',').map(Number),section=physicalSection+1;
    if(Y.runtimeMeshKey(cx,cz,section)!==key||!world.upperNaturalOccupied(key))throw Error('canonical owner mismatch');
    const physical=Q.meshChunk(world,cx,cz,section);
    if(!(physical instanceof Float32Array)||!physical.length||physical.length%27)throw Error('invalid canonical physical mesh');
    const before=captureMode('atomic-before'),pending=new Map([[key,[cx,cz,section]]]);
    const waiting=captureMode('atomic-pending-private');
    const physicalBuffer=gl.createBuffer(),physicalVao=gl.createVertexArray();
    gl.bindVertexArray(physicalVao);gl.bindBuffer(gl.ARRAY_BUFFER,physicalBuffer);gl.bufferData(gl.ARRAY_BUFFER,physical,gl.STATIC_DRAW);
    for(const [loc,size,offset] of [[attributes.atPos,3,0],[attributes.atColor,3,12],[attributes.atUv,2,24],[attributes.atMat,1,32]]){
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,36,offset);
    }
    gl.bindVertexArray(null);
    if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('physical upload failed');
    const uploaded=captureMode('atomic-uploaded-private');
    // Publish only after upload validated, as pinned main does. Then draw
    // the physical owner and proxy in the same frame/depth buffer.
    pending.delete(key);chunks.set(key,{x:cx,z:cz,section,buffer:physicalBuffer,count:physical.length/9,waterCount:0});
    const c=cameraState(close);clear();bindTerrain(c,appearance);gl.bindVertexArray(physicalVao);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.drawArrays(gl.TRIANGLES,0,physical.length/9);
    gl.bindVertexArray(null);
    const maskDraw=drawProduction({program,attributes,camera:c,appearance});
    const loaded={name:'atomic-physical-loaded',pixels:Array.from(read()),png:canvas.toDataURL('image/png'),volumes:maskDraw.volume.drawn};
    chunks.delete(key);const restored=captureMode('atomic-restored');
    const handoff={key,section,physicalVertices:physical.length/9,physicalBytes:physical.byteLength,editCount:world.edits.size,sourceRevision:world.upperNaturalRevision,before:before.volumes,pending:waiting.volumes,uploaded:uploaded.volumes,loaded:loaded.volumes,restored:restored.volumes,pendingChanged:diff(before.pixels,waiting.pixels),uploadedChanged:diff(before.pixels,uploaded.pixels),loadedChanged:diff(before.pixels,loaded.pixels),restoredChanged:diff(before.pixels,restored.pixels),pendingSize:pending.size,residentSize:chunks.size};
    await window.persistVeilreachStage('handoff',handoff,[before,waiting,uploaded,loaded,restored].map(({name,png})=>({name,png})));
    gl.deleteBuffer(physicalBuffer);gl.deleteVertexArray(physicalVao);world=originalWorld;chunks=originalChunks;
    const snapshots=[production,productionFar,before,waiting,uploaded,loaded,restored].map(({name,png})=>({name,png}));
    host.dispose();const final=exchange.stats();gl.deleteProgram(program);const error=gl.getError();
    return {initial,priorityOwners,admitted,frames,missing,errors,stats,ownerChecks,rows:rows.length,allocations,production:productionMetrics,cache,handoff,final,error,snapshots};
  });
  const {snapshots,...metrics}=result;Object.assign(report,metrics);console.log(JSON.stringify(metrics));
  for(const s of snapshots)await writeFile(join(out,s.name+'.png'),Buffer.from(s.png.split(',')[1],'base64'));
  assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.errors,[]);assert.equal(report.error,0);
  assert.equal(report.missing,0);assert.equal(report.ownerChecks,report.rows);assert.equal(report.allocations,1);assert.ok(report.production.drawn);
  assert.deepEqual(report.admitted,report.priorityOwners);assert.equal(report.stats.gpu.allocatedBytes,883440);assert.ok(report.stats.gpu.peakCpu<=2097152);
  assert.equal(report.cache.hits,32);assert.equal(report.cache.misses,0);assert.ok(report.cache.equal);assert.equal(report.cache.publications,1);assert.equal(report.cache.requests,1);
  assert.equal(report.handoff.before,report.handoff.pending);assert.equal(report.handoff.before,report.handoff.uploaded);assert.equal(report.handoff.before-report.handoff.loaded,1);assert.equal(report.handoff.before,report.handoff.restored);
  assert.equal(report.handoff.pendingChanged,0);assert.equal(report.handoff.uploadedChanged,0);assert.equal(report.handoff.restoredChanged,0);assert.ok(report.handoff.loadedChanged>0);assert.equal(report.handoff.editCount,0);assert.equal(report.final.allocatedBytes,0);
  report.pass=true;
}finally{await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await browser.close();}
