import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {createSkylands,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {WORLD_ASCENSION_LOWEST_STAIR_GENERATOR} from '../src/environment-ground.mjs';
import {GAME_RELEASE} from '../src/app-update.mjs';
import {SELECTED_SEED_KEY} from '../src/seeds.mjs';

const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/';
const out=process.env.VEILREACH_EVIDENCE??'artifacts/mounted-gameplay';
const editReturn=process.env.VEILREACH_EDIT_RETURN==='1';
const stripDiagnostic=process.env.VEILREACH_STRIP_DIAGNOSTIC==='1';
const stripStance=process.env.VEILREACH_STRIP_STANCE==='1';
const stripResident=process.env.VEILREACH_STRIP_RESIDENT==='1';
const stripArtCompare=process.env.VEILREACH_STRIP_ART_COMPARE==='1';
const undersideOnly=process.env.VEILREACH_UNDERSIDE_ONLY==='1';
const closeOnly=process.env.VEILREACH_CLOSE_ONLY==='1';
const editStance=process.env.VEILREACH_EDIT_STANCE==='1';
assert.ok(!editStance||editReturn);
assert.ok(!stripStance||stripDiagnostic&&!editReturn);
assert.ok(!stripResident||stripDiagnostic&&!editReturn);
assert.ok(!stripArtCompare||stripResident);
assert.ok(!undersideOnly||!stripDiagnostic&&!editReturn);
assert.ok(!closeOnly||!undersideOnly&&!stripDiagnostic&&!editReturn);
const seed=180;
const oldKey='mythwrought-v002-world-179';
const oldSave=JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]});
const terrain=createSkylands(seed,VEILREACH_SOURCE_V2),crown=terrain.region(0,0)[0];
const top=terrain.topAt(crown.x,crown.z);
const viewport={width:640,height:300};
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--enable-webgl','--use-gl=angle',
  '--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
await mkdir(out,{recursive:true});
const context=await browser.newContext({viewport,hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block',
  ...(editReturn?{recordVideo:{dir:out,size:viewport}}:{})});
const page=await context.newPage();
page.setDefaultTimeout(20000);
const report={revision:process.env.VEILREACH_SOURCE??execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  seed,crown,viewport,editReturn,editStance,stripStance,stripResident,stripArtCompare,undersideOnly,closeOnly,checks:{},errors:[]};
const accept=(name,value)=>{report.checks[name]=value;console.log(name,JSON.stringify(value));};
const wait=(fn,arg,timeout=120000)=>page.waitForFunction(fn,arg,{timeout,polling:80});
const flight=()=>page.evaluate(()=>window.__mythwroughtTest.flightInfo());
const snapshot=()=>page.evaluate(()=>window.__mythwroughtTest.snapshot());
const stats=()=>page.locator('#scene').evaluate(({dataset:d})=>({
  chunks:Number(d.loadedChunks),distanceVertices:Number(d.veilreachDistanceVertices),
  upperVertices:Number(d.upperMeshVertices),upperBytes:Number(d.upperGpuBytes),
  upperOwners:Number(d.upperGpuOwners),daylight:Number(d.skyDaylight),
  ambient:d.skyAmbient,moons:Number(d.skyMoonCount)
}));
const aim=(x,y,z)=>page.evaluate(args=>window.__mythwroughtTest.aimAt(...args),[x,y,z]);
const screenshotFailures=[];
const cdp=await context.newCDPSession(page);
const shot=async name=>{
  // Chromium's composited screenshot does not wait for Playwright's font
  // or stable-frame machinery while the GPU is saturated. Preserve PNG
  // evidence and fall back to the original capture if CDP fails.
  let timer;
  try{
    const result=await Promise.race([cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false}),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('CDP screenshot timeout')),15000);})]);
    const png=Buffer.from(result.data,'base64');assert.ok(png.length>1000&&png.readUInt32BE(0)===0x89504e47);
    await writeFile(join(out,name),png);return;
  }catch(error){console.log('CDP capture fallback',name,error.message);}
  finally{clearTimeout(timer);}
  try{await page.screenshot({path:join(out,name),timeout:20000});}
  catch(error){if(error.name!=='TimeoutError')throw error;screenshotFailures.push(name);console.log('SCREENSHOT TIMEOUT',name);}
};
const start=()=>wait(()=>Boolean(window.__mythwroughtTest)&&
  Number(document.querySelector('#scene').dataset.loadedChunks)>15);
const openMenu=()=>page.locator('#menu').click();
const closeMenu=()=>page.locator('#closeHelp').click();
const hold=async(key,condition,arg)=>{
  await page.keyboard.down(key);
  try{await wait(condition,arg);}finally{await page.keyboard.up(key);}
};
page.on('pageerror',e=>{console.error(e);report.errors.push(e.message);});
report.webglWarnings=[];page.on('console',msg=>{const s=msg.text();if(/WebGL.*(?:INVALID_|error|invalid)/i.test(s)){report.webglWarnings.push(s);console.log('WEBGL WARNING',s);}});
page.on('dialog',d=>d.accept());
try{
  await page.addInitScript(({key,save,selection})=>{
    if(localStorage.getItem(key)===null){
      localStorage.setItem(key,save);
      localStorage.setItem(selection,'179');
    }
  },{key:oldKey,save:oldSave,selection:SELECTED_SEED_KEY});
  if(stripDiagnostic)await page.addInitScript(()=>{
    // Test-only source instrumentation. No physical or proxy ownership,
    // draw order, depth, scene state or production shader file changes.
    const proto=WebGL2RenderingContext.prototype,source=proto.shaderSource,
      use=proto.useProgram,loc=proto.getUniformLocation,uniform=proto.uniform1i,poll=proto.clientWaitSync;
    const locations=new WeakMap(),counts={terrain:0,native:0,artComparison:0};
    const diagnostic=window.__veilreachStripDiagnostic={mode:0,holdBank:false,counts};
    proto.clientWaitSync=function(fence,flags,timeout){
      const status=poll.call(this,fence,flags,timeout);
      if(diagnostic.holdBank&&(status===this.ALREADY_SIGNALED||status===this.CONDITION_SATISFIED))return this.TIMEOUT_EXPIRED;
      return status;
    };
    proto.shaderSource=function(shader,code){
      if(code.includes('int farOwner=int(aMat>=')&&code.includes('vVeilreachSky')){
        code=code.replace('void main(){','out vec3 vDiagnosticWorld; flat out int vDiagnosticFar;\nvoid main(){')
          .replace('vVeilreachSky=int(','vDiagnosticWorld=aPos; vDiagnosticFar=farOwner; vVeilreachSky=int(');
      }else if(code.includes('float veilreachArtFilter(')&&code.includes('vVeilreachSky')){
        const grain='if(uArtQuality>=.5&&vVeilreachSky==1&&vMat==19){';
        if(code.includes(grain)){
          code=code.replace(grain,grain.replace('){','&&uStripDiagnostic!=4){'));
          counts.artComparison++;
        }
        code=code.replace('void main(){','in vec3 vDiagnosticWorld; flat in int vDiagnosticFar; uniform int uStripDiagnostic;\nvoid main(){'+
          'if(vVeilreachSky==1 && uStripDiagnostic>=1 && uStripDiagnostic<=3 && vMat!=20){'+
          'if(uStripDiagnostic==1){outColor=vec4(vDiagnosticFar==1?vec3(.12,.85,.20):vec3(.85,.12,.12),1.);return;}'+
          'if(uStripDiagnostic==2){vec3 n=normalize(cross(dFdx(vDiagnosticWorld),dFdy(vDiagnosticWorld)));outColor=vec4(.20+.65*abs(n),1.);return;}'+
          'if(uStripDiagnostic==3){outColor=vec4(mix(vColor*uSkyLight,uFog,worldFog(vDistance)),1.);return;}'+
          '}');
        counts.terrain++;
      }else if(code.includes('bool retainedFace(')&&code.includes('gl_FragDepth=depth;')){
        code=code.replace('out vec4 outColor;','out vec4 outColor; uniform int uStripDiagnostic;')
          .replace('gl_FragDepth=depth;','gl_FragDepth=depth;'+
            'if(uStripDiagnostic==1){outColor=vec4(.12,.25,.95,1.);return;}'+
            'if(uStripDiagnostic==2){vec3 n=vec3(0.);n[axis]=1.;outColor=vec4(.20+.65*n,1.);return;}')
          .replace('if(uArtQuality==1&&tag>0','if(uStripDiagnostic!=3&&uArtQuality==1&&tag>0');
        counts.native++;
      }
      return source.call(this,shader,code);
    };
    proto.useProgram=function(program){
      use.call(this,program);
      if(!program)return;
      if(!locations.has(program))locations.set(program,loc.call(this,program,'uStripDiagnostic'));
      const l=locations.get(program);
      if(l!==null)uniform.call(this,l,window.__veilreachStripDiagnostic.mode);
    };
  });
  await page.goto(new URL('?production-ui=1',origin).href,{waitUntil:'domcontentloaded'});
  await start();
  await openMenu();
  await page.locator('#skySetDay').click();
  await closeMenu();
  await wait(()=>Number(document.querySelector('#scene').dataset.skyDaylight)===1);
  const legacy=await stats();
  assert.equal(legacy.distanceVertices,0);
  await openMenu();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').click();
  await wait(g=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===g,WORLD_ASCENSION_LOWEST_STAIR_GENERATOR);
  await start();
  const oldAfterAdmission=await page.evaluate(key=>localStorage.getItem(key),oldKey);
  assert.equal(oldAfterAdmission,oldSave);
  accept('normalNewWorld',{profile:await page.evaluate(()=>window.__mythwroughtTest.fourBiomeProfile()),
    historicalSaveUnchanged:true});
  await openMenu();
  await page.locator('#skySetDay').click();
  await page.locator('#advancedMenu summary').click();
  await page.locator('#startRendererCapture').click();
  await closeMenu();
  await page.locator('#g2bFlightEnable').check();
  await aim(crown.x,crown.y-15,crown.z);
  await wait(()=>Number(document.querySelector('#scene').dataset.veilreachDistanceVertices)>0&&
    Number(document.querySelector('#scene').dataset.skyDaylight)===1&&
    window.__mythwroughtTest.flightInfo().resident);
  const ground=await stats();
  assert.equal(ground.daylight,legacy.daylight);
  assert.equal(ground.ambient,legacy.ambient);
  assert.equal(ground.moons,3);
  assert.equal(ground.upperBytes,0);
  accept('ground',ground);
  await shot('01-distant.png');

  const doubleTap=async()=>{
    const b=await page.locator('#jump').boundingBox(),t=Date.now()/1000;
    for(let i=0;i<2;i++){
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',
        touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:i+1}],timestamp:t+i*.3});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[],timestamp:t+i*.3+.075});
    }
  };
  const flyTo=async(x,z,y)=>{
    const start=(await flight()).position;
    const target={x:x+.5,z:z+.5};
    await aim(x,y,z);
    try{
      await hold('w',({start,target})=>{
        const p=window.__mythwroughtTest.flightInfo().position;
        const dx=p.x-target.x,dz=p.z-target.z;
        return Math.hypot(dx,dz)<.72||dx*(target.x-start.x)+dz*(target.z-start.z)>=0;
      },{start,target});
    }catch(error){
      const progress=await page.evaluate(()=>{
        const d=document.querySelector('#scene').dataset;
        return {flight:window.__mythwroughtTest.flightInfo(),stream:JSON.parse(d.veilreachPhysicalStream??'null'),
          center:d.chunkCenter,pending:Number(d.pendingChunks),rendered:Number(d.renderedFrames)};
      });
      accept('flightLegFailure',{start,target,progress});
      throw error;
    }
    const p=(await flight()).position;
    assert.ok(Math.hypot(p.x-target.x,p.z-target.z)<3,'flight passed the target at an unexpected offset');
  };
  const mounted=()=>page.locator('#scene').evaluate(e=>JSON.parse(e.dataset.veilreachMounted??'null'));
  const priority=()=>page.locator('#scene').evaluate(e=>JSON.parse(e.dataset.veilreachMountedPriority??'[]'));
  const attempt=()=>page.locator('#scene').evaluate(e=>JSON.parse(e.dataset.veilreachMountedAttempt??'null'));
  const waitMount=()=>wait(()=>{
    const d=document.querySelector('#scene').dataset,s=JSON.parse(d.veilreachMounted??'null'),p=window.__mythwroughtTest.flightInfo().position;
    // Require a current settled bank, not a cumulative publication from
    // an earlier altitude. No claim of close native detail while only a
    // fallback is drawing or every volume is physically masked.
    return s?.mode==='native-v2'&&s.drawable&&!s.pending&&s.volumes>0&&s.visibleVolumes>0&&
      s.anchor&&Math.max(Math.abs(s.anchor.x-p.x),Math.abs(s.anchor.z-p.z),Math.abs(s.anchor.feet-p.y))<=24;
  },undefined,240000);
  // Ground can legitimately have no near volumes. Require the mounted
  // canonical baseline here; hybrid publication is required at close range.
  const initialMount=await mounted();assert.equal(initialMount.mode,'native-v2');assert.ok(initialMount.drawable);
  accept('mountedGround',initialMount);
  if(stripStance){
    // Move along the ground before Creative flight takes ownership.
    await page.evaluate(()=>window.__mythwroughtTest.teleport(42,28));
    await wait(()=>{
      const f=window.__mythwroughtTest.flightInfo();
      return f.resident&&f.bodyClear&&Math.abs(f.position.x-42.5)<1&&Math.abs(f.position.z-28.5)<1;
    });
  }
  if(closeOnly){
    // Start at the stock ascent's clear endpoint to isolate the crown leg.
    await page.evaluate(y=>window.__mythwroughtTest.teleportCave(0,y,0),top+11);
    await wait(()=>window.__mythwroughtTest.flightInfo().resident);
  }
  await doubleTap();await wait(()=>window.__mythwroughtTest.flightInfo().active);await page.locator('#scene').focus();
  // Actual continuous controls, same accepted underside route. Measure
  // RAF intervals separately from bounded prepare/draw CPU time.
  await page.evaluate(()=>{const samples=[];window.__veilreachFlightSamples=samples;let last=performance.now();
    function sample(now){if(samples.length>=3600)return;const d=document.querySelector('#scene').dataset,s=JSON.parse(d.veilreachMounted??'null');
      if(s)samples.push({dt:now-last,deferredFrames:Number(d.veilreachDeferredFrames??0),prepare:s.prepareMs,draw:s.drawMs,mesh:s.meshMs,volume:s.volumeMs,state:s.stateMs,upstream:s.upstreamMs,meshCulled:s.meshCulled,meshCulledVertices:s.meshCulledVertices,volumeCulled:s.volumeCulled,physicalCulled:Number(d.veilreachPhysicalCulled??0),physicalCulledVertices:Number(d.veilreachPhysicalCulledVertices??0),groundCulled:Number(d.veilreachGroundCulled??0),groundCulledVertices:Number(d.veilreachGroundCulledVertices??0),waterCulled:Number(d.veilreachWaterCulled??0),waterCulledVertices:Number(d.veilreachWaterCulledVertices??0),sourceChecks:s.sourceChecks,sourceWrongFaces:s.sourceWrongFaces,sourceExcluded:s.sourceExcluded,drawable:s.drawable,owners:s.owners,volumes:s.volumes,visibleVolumes:s.visibleVolumes,masked:s.maskedCount,bytes:s.allocatedBytes,upperOwners:Number(d.upperGpuOwners),upperBytes:Number(d.upperGpuBytes),chunks:Number(d.loadedChunks),error:s.lastError,lastFailure:s.lastFailure,baselineFailures:s.baselineFailures,upstreamErrors:s.upstreamErrors,triangleVertices:s.triangleVertices,peakCpu:s.peakCpu,anchor:s.anchor,publications:s.publications});last=now;requestAnimationFrame(sample);}
    requestAnimationFrame(sample);
  });
  const undersideHeight=49;
  let undersideStart=0,undersideEnd=0,undersideSettled=false;
  if(!closeOnly){
  await hold('e',height=>window.__mythwroughtTest.flightInfo().position.y>=height,undersideHeight);
  if(!stripStance)await flyTo(42,28,undersideHeight);
  await aim(crown.x,103,crown.z);
  await wait(()=>Number(document.querySelector('#scene').dataset.upperMeshVertices)>0);
  accept('underside',{position:(await flight()).position,...await stats(),mount:await mounted()});await shot('02-mounted-underside.png');
  // Distinguish the moving arrival from the same-camera bounded detail
  // settling interval. Keep the original flight route and all strict gates.
  undersideStart=await page.evaluate(()=>window.__veilreachFlightSamples.length);
  if(!stripResident)try{await wait(()=>{
    const d=document.querySelector('#scene').dataset,s=JSON.parse(d.veilreachMounted??'null'),p=window.__mythwroughtTest.flightInfo().position;
    const attempt=JSON.parse(d.veilreachMountedAttempt??'null');
    return s?.drawable&&!s.pending&&s.anchor&&attempt?.focus?.underside===true&&attempt.outcome==='published'&&
      Math.max(Math.abs(attempt.focus.x-p.x),Math.abs(attempt.focus.z-p.z),Math.abs(attempt.focus.feet-p.y))<=8&&
      Math.max(Math.abs(s.anchor.x-p.x),Math.abs(s.anchor.z-p.z),Math.abs(s.anchor.feet-p.y))<=24;
  },undefined,60000);undersideSettled=true;}catch(error){if(error.name!=='TimeoutError')throw error;}
  undersideEnd=await page.evaluate(()=>window.__veilreachFlightSamples.length);
  accept('undersideDetail',{settled:undersideSettled,arrivalSample:undersideStart,endSample:undersideEnd,position:(await flight()).position,mount:await mounted(),priority:await priority(),attempt:await attempt()});
  await shot('02b-mounted-underside-detail.png');
  }
  if(stripDiagnostic){
    assert.ok(undersideSettled||stripResident,'diagnostic requires settled detail or an explicit resident-bank capture');
    if(stripResident)await page.evaluate(()=>{window.__veilreachStripDiagnostic.holdBank=true;});
    const initial=await flight(),initialMount=await mounted(),initialStats=await stats();
    const captures=[];
    const stripModes=[[1,'strip-01-ownership.png'],[2,'strip-02-orientation.png'],[3,'strip-03-base-color.png']];
    if(stripArtCompare)stripModes.push([4,'strip-storybook-art.png']);
    stripModes.push([0,'strip-04-restored.png']);
    for(const [mode,name] of stripModes){
      const before=await page.evaluate(mode=>{window.__veilreachStripDiagnostic.mode=mode;return JSON.parse(document.querySelector('#scene').dataset.veilreachMounted).drawnFrames;},mode);
      await wait(n=>JSON.parse(document.querySelector('#scene').dataset.veilreachMounted).drawnFrames>=n+3,before);
      await shot(name);
      const now=await flight(),mount=await mounted();
      assert.deepEqual(now.position,initial.position);
      assert.equal(mount.publications,initialMount.publications);
      assert.equal(mount.allocatedBytes,initialMount.allocatedBytes);
      assert.equal(mount.triangleVertices,initialMount.triangleVertices);
      assert.equal(mount.visibleVolumes,initialMount.visibleVolumes);
      const currentStats=await stats();
      assert.equal(currentStats.upperBytes,initialStats.upperBytes);
      assert.equal(currentStats.upperVertices,initialStats.upperVertices);
      captures.push({mode,name,position:now.position,publications:mount.publications});
    }
    if(stripResident)await page.evaluate(()=>{window.__veilreachStripDiagnostic.holdBank=false;});
    const counts=await page.evaluate(()=>window.__veilreachStripDiagnostic.counts);
    assert.ok(counts.terrain>0&&counts.native>0);
    if(stripArtCompare)assert.ok(counts.artComparison>0);
    assert.deepEqual(report.errors,[]);assert.deepEqual(report.webglWarnings,[]);
    assert.deepEqual(screenshotFailures,[]);
    accept('stripDiagnostic',{captures,counts,settled:undersideSettled,residentVisibleVolumes:initialMount.visibleVolumes,
      legend:{ownership:{red:'physical',green:'proxy mesh',blue:'native volume'},orientation:{red:'X',green:'Y',blue:'Z'},baseColor:'material art bypassed, source colors and fog retained'}});
    report.pass=true;
  }else if(undersideOnly){
    assert.ok(undersideSettled,'underside detail did not settle within bounded interval');
    assert.deepEqual(report.errors,[]);
    assert.deepEqual(report.webglWarnings,[]);
    assert.deepEqual(screenshotFailures,[]);
    report.pass=true;
  }else{
  if(!closeOnly){
    await flyTo(0,0,undersideHeight);
    await hold('e',height=>window.__mythwroughtTest.flightInfo().position.y>=height,top+11);
  }
  await flyTo(crown.x,crown.z,top);await aim(crown.x+4,top-4,crown.z+3);
  await waitMount();
  const close={position:(await flight()).position,...await stats(),mount:await mounted(),priority:await priority(),attempt:await attempt()};
  accept('close',close);await shot('03-mounted-close.png');
  const samples=await page.evaluate(()=>window.__veilreachFlightSamples.slice());
  const movingSamples=samples.filter((_,i)=>i<undersideStart||i>=undersideEnd);
  const summary=key=>{const v=movingSamples.map(s=>s[key]).filter(Number.isFinite).sort((a,b)=>a-b);return {count:v.length,p95:v[Math.ceil(v.length*.95)-1],p99:v[Math.ceil(v.length*.99)-1],max:v.at(-1)};};
  accept('performance',{raf:summary('dt'),prepare:summary('prepare'),draw:summary('draw'),mesh:summary('mesh'),volume:summary('volume'),state:summary('state'),upstream:summary('upstream'),meshCulled:summary('meshCulled'),meshCulledVertices:summary('meshCulledVertices'),volumeCulled:summary('volumeCulled'),physicalCulled:summary('physicalCulled'),physicalCulledVertices:summary('physicalCulledVertices'),groundCulled:summary('groundCulled'),groundCulledVertices:summary('groundCulledVertices'),waterCulled:summary('waterCulled'),waterCulledVertices:summary('waterCulledVertices'),drawable:samples.filter(s=>s.drawable).length,frames:samples.length,physicalMasks:samples.filter(s=>s.masked>0).length});
  await writeFile(join(out,'flight-samples.json'),JSON.stringify(samples));
  assert.ok(samples.length>0);assert.ok(samples.every(s=>s.bytes<=884736&&s.upperOwners<=8&&s.upperBytes<=7077888&&s.chunks<=25));assert.ok(samples.some(s=>s.masked>0));assert.ok(samples.some(s=>s.volumes>0));assert.ok(samples.every(s=>s.drawable),'drawable proxy continuity lost');const flightErrors=samples.filter(s=>s.error||s.lastFailure||s.upstreamErrors||s.baselineFailures).length;
  accept('flightErrorGate',{failedFrames:flightErrors});assert.ok(samples.every(s=>s.triangleVertices<=36864&&s.peakCpu<=2097152));
  assert.equal(close.mount.mode,'native-v2');assert.ok(close.mount.drawable);assert.equal(close.mount.allocatedBytes,883440);assert.ok(close.mount.peakCpu<=2097152);
  // Exercise actual context loss on the already-mounted game, rather
  // than replaying a standalone renderer. Preserve the old save and
  // compare the real world profile and physical cell across recovery.
  const beforeLoss=await page.evaluate(()=>{const g=window.__mythwroughtTest;return {profile:g.fourBiomeProfile(),flight:g.flightInfo(),block:g.block(57,118,39)};});
  await page.evaluate(()=>{const gl=document.querySelector('#scene').getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context');if(!ext)throw Error('context-loss extension unavailable');window.__veilreachLossExt=ext;ext.loseContext();});
  await wait(()=>!document.querySelector('#scene').dataset.veilreachMounted);
  await page.evaluate(()=>window.__veilreachLossExt.restoreContext());
  await wait(()=>{const s=JSON.parse(document.querySelector('#scene').dataset.veilreachMounted??'null');return s?.mode==='native-v2'&&s.drawable;},undefined,240000);
  const afterLoss=await page.evaluate(()=>{const g=window.__mythwroughtTest;return {profile:g.fourBiomeProfile(),flight:g.flightInfo(),block:g.block(57,118,39)};});
  assert.deepEqual(afterLoss.profile,beforeLoss.profile);assert.equal(afterLoss.block,beforeLoss.block);assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
  const restored=await mounted();assert.ok(restored.allocatedBytes<=884736&&restored.peakCpu<=2097152);assert.equal(restored.lastFailure,null);
  assert.deepEqual(afterLoss.flight.position,beforeLoss.flight.position);assert.equal(afterLoss.flight.active,beforeLoss.flight.active);
  accept('contextRecovery',{before:beforeLoss,after:afterLoss,mount:restored});await shot('04-mounted-context-restored.png');
  await waitMount();
  const restoredDetail=await mounted();assert.ok(restoredDetail.allocatedBytes<=884736&&restoredDetail.triangleVertices<=36864&&restoredDetail.peakCpu<=2097152);
  assert.equal(restoredDetail.lastFailure,null);assert.equal(restoredDetail.upstreamErrors,0);
  accept('contextNativeDetail',{mount:restoredDetail,priority:await priority(),attempt:await attempt()});await shot('05-mounted-context-native.png');
  await doubleTap();
  await wait(()=>!window.__mythwroughtTest.flightInfo().active&&window.__mythwroughtTest.m5ObservedPose().onGround);
  const landing=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
  assert.ok(landing.feet>=100);
  accept('landing',landing);
  await openMenu();
  await page.locator('#advancedMenu summary').click();
  await page.locator('#runAudit').click();
  await wait(()=>document.querySelector('#auditReport').value.includes('VEILREACH FLIGHT CAPTURE'));
  const deviceText=await page.locator('#auditReport').inputValue();
  assert.ok(deviceText.includes('Build '+GAME_RELEASE));
  const capture=JSON.parse(deviceText.split('\nVEILREACH FLIGHT CAPTURE · FOREGROUND SUBMITTED FRAMES\n').at(-1));
  assert.ok(capture.mountedFrames>0&&capture.uploadedBytes>0);
  assert.ok(capture.foregroundFrameIntervals.p99Ms>0&&capture.peaks.visibleVolumes>0);
  assert.equal(capture.contextLosses,1);
  accept('deviceCapture',capture);
  assert.equal(flightErrors,0,'renderer failure recorded during flight');
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.webglWarnings,[]);report.screenshotFailures=screenshotFailures;
  assert.deepEqual(screenshotFailures,[],'required gameplay screenshots missing');
  assert.ok(closeOnly||undersideSettled,'underside detail did not settle within bounded interval');report.pass=true;
  }
}finally{
  // Save partial flight samples on timeout or a later assertion failure.
  try{const samples=await page.evaluate(()=>window.__veilreachFlightSamples??[]);if(samples.length)await writeFile(join(out,'flight-samples.json'),JSON.stringify(samples));}catch{}
  report.screenshotFailures=screenshotFailures;
  await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await browser.close();
}
