// Genuine original-game, no mocked media input: WebGL2 canvas -> MediaRecorder ->
// Manual stop and the configured automatic stop produce playable files.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {spawnSync,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {CAPTURE_FPS,MAX_CAPTURE_BYTES,MAX_CAPTURE_MS} from '../src/gameplay-recorder.mjs';
import {recorderManualLimits,recorderManualWindow} from './helpers/gameplay-recorder-manual-timing.mjs';
import {summarizeCanvasReadback} from './helpers/gameplay-recorder-canvas-readback.mjs';

const captureSeconds=MAX_CAPTURE_MS/1000;
const manualCaptureMaxMs=recorderManualLimits.maximumActiveMs;
const offline=process.argv.includes('--offline');
const traceGraphicsStartup=process.argv.includes('--trace-graphics-startup')||process.env.RECORDER_TRACE_GRAPHICS_STARTUP==='1';
const traceStartup=traceGraphicsStartup||process.argv.includes('--trace-startup')||process.env.RECORDER_TRACE_STARTUP==='1';
const defaultGpu=process.argv.includes('--default-gpu');
const firstRecorderGesture=process.argv.includes('--first-rec-gesture');
const verifyStageOnly=process.argv.includes('--verify-stage');
const {RECORDER_ORIGIN:origin='http://127.0.0.1:4173/',RECORDER_EXPECTED_RELEASE:expectedRelease,
  RECORDER_EXPECTED_MANIFEST_SHA256:expectedManifest}=process.env;
const sha256Of=raw=>createHash('sha256').update(raw).digest('hex');
const recorderSha256=sha256Of(await readFile(new URL('../src/gameplay-recorder.mjs',import.meta.url)));
let stageProof;
if(verifyStageOnly||expectedRelease||expectedManifest){
  assert.ok(expectedRelease&&/^[a-f0-9]{64}$/.test(expectedManifest??''), 'Exact Recorder stage requires release and manifest SHA-256');
  const base=new URL(origin);
  assert.ok(base.protocol==='http:'&&['localhost','127.0.0.1'].includes(base.hostname), 'Use the authorized loopback stage');
  async function served(path){
    const response=await fetch(new URL(path,base),{signal:AbortSignal.timeout(15000)});
    assert.ok(response.ok,path+' HTTP '+response.status);
    return Buffer.from(await response.arrayBuffer());
  }
  const manifest=await served('nonblock-stage-assets.json');
  assert.equal(sha256Of(manifest),expectedManifest);
  const {version,assets}=JSON.parse(manifest);
  const checkedAssets=['./src/main.mjs','./src/gameplay-recorder.mjs'];
  const [checkedMain,checkedRecorder]=await Promise.all(checkedAssets.map(async path=>{
    const actual=sha256Of(await served(path));
    assert.equal(actual,assets[path],path);
    return actual;
  }));
  assert.equal(checkedRecorder,recorderSha256,'Served Recorder differs from the run source checkout');
  const [shell,worker]=await Promise.all(['index.html','sw-m5.js'].map(served));
  assert.ok(shell.toString().includes('data-mw-release="'+expectedRelease+'"'));
  assert.ok(worker.toString().includes("const CACHE_NAME=CACHE_PREFIX+'"+expectedRelease+"'"));
  stageProof={origin,release:expectedRelease,manifestVersion:version,manifestSha256:expectedManifest,
    mainSha256:checkedMain,recorderSha256:checkedRecorder};
}
if(verifyStageOnly){
  console.log(JSON.stringify(stageProof));
  process.exit(0);
}
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:[
  '--enable-webgl',...(defaultGpu?[]:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
]});
const context=await browser.newContext({
  viewport:{width:932,height:430},deviceScaleFactor:1,hasTouch:true,isMobile:true,
  acceptDownloads:true
});
const page=await context.newPage();
await page.addInitScript({content:'globalThis.__recorderManualWindow='+recorderManualWindow.toString()});
const OUT=process.env.RECORDER_ARTIFACT_DIR||'artifacts/gameplay-recorder';
const sourceHead=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const report={
  kind:'MYTHWROUGHT_ACTUAL_ORIGINAL_GAME_REC',
  sourceHead,browser:browser.version(),graphicsMode:defaultGpu?'browser-default':'forced-swiftshader',
  manualSetup:firstRecorderGesture?'REC as first trusted input':'REC during admitted gameplay',
  captureSeconds,requestedFramesPerSecond:CAPTURE_FPS,byteLimit:MAX_CAPTURE_BYTES,
  recorderSha256,...(stageProof?{stageProof}:{}),
  physicalIphone:false,productionDeployed:false,
  canonicalSchema1SavePreserved:false,
  clips:[],errors:[],status:'INCOMPLETE'
};
const errors=[],badResponses=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',r=>{if(r.status()>=400)badResponses.push(r.status()+' '+r.url());});
const saved=()=>page.evaluate(()=>localStorage.getItem('mythwrought-v002-world-179'));
const canvasSize=()=>page.locator('#scene').evaluate(({width,height})=>[width,height]);
function checkVideoSize(clip,canvas){
  // Encoders may preserve the odd last row/column or align a coded frame
  // down to even dimensions. Check each output against its actual canvas.
  for(const [index,pixels] of [clip.width,clip.height].entries()){
    const source=canvas[index],even=source-source%2;
    assert.ok(pixels===source||pixels===even,`Unexpected video dimension ${pixels} from canvas ${source}`);
  }
}
async function beginCapture(){
  const button=page.locator('#captureToggle');
  await button.click();
  await page.waitForFunction(()=>{
    const active=document.querySelector('#captureToggle')?.getAttribute('aria-pressed')==='true';
    return active||document.querySelector('#capturePanel')?.hidden===false;
  },null,{timeout:15000});
  assert.equal(await button.getAttribute('aria-pressed'),'true',
    'Recorder did not start: '+await page.locator('#captureInfo').textContent());
  await page.locator('#scene').focus();
}
async function settleOriginalGameplay(){
  const scene=page.locator('#scene');
  const snapshot=()=>page.evaluate(()=>{
    const game=window.__mythwroughtTest, canvas=document.querySelector('#scene');
    return {
      atMs:performance.now(),player:game.m5ObservedPose(),
      frames:Number(canvas.dataset.renderedFrames),pending:Number(canvas.dataset.pendingChunks),
      loaded:Number(canvas.dataset.loadedChunks),
      recorderPressed:document.querySelector('#captureToggle').getAttribute('aria-pressed')
    };
  });
  const audio=await context.newCDPSession(page);
  const audioStates=new Map(), audioEvents=[];
  const enter=event=>({context:state})=>{
    const record={event,state:state.contextState,kind:state.contextType};
    audioStates.set(state.contextId,record.state);
    audioEvents.push(record);
  };
  audio.on('WebAudio.contextCreated',enter('created'));
  audio.on('WebAudio.contextChanged',enter('changed'));
  const prep={audioEvents};
  report.manualGameplayPreflight=prep;
  try{
    try{await audio.send('WebAudio.enable');}
    catch(error){prep.audioObservationError=String(error.message||error);}
    prep.before=await snapshot();
    prep.audioBefore=[...audioStates.values()];
    assert.equal(prep.before.recorderPressed,'false');
    await scene.focus();
    await page.keyboard.down('ArrowLeft');
    try{
      await page.waitForFunction(({yaw,frames})=>{
        const game=window.__mythwroughtTest, canvas=document.querySelector('#scene');
        return game.m5ObservedPose().yaw!==yaw&&Number(canvas.dataset.renderedFrames)>frames;
      },{yaw:prep.before.player.yaw,frames:prep.before.frames},{timeout:15000,polling:'raf'});
    }finally{await page.keyboard.up('ArrowLeft');}
    const afterControls=await snapshot();
    await page.waitForFunction(frames=>{
      const canvas=document.querySelector('#scene');
      return Number(canvas.dataset.renderedFrames)>=frames+3&&
        Number(canvas.dataset.loadedChunks)===25&&Number(canvas.dataset.pendingChunks)===0;
    },afterControls.frames,{timeout:15000,polling:'raf'});
    const audioDeadline=performance.now()+2000;
    const audioStillSuspended=()=>[...audioStates.values()].includes('suspended')&&
      ![...audioStates.values()].includes('running');
    while(audioStillSuspended()&&performance.now()<audioDeadline)
      await new Promise(resolve=>setTimeout(resolve,50));
    prep.after=await snapshot();
    prep.audioAfter=[...audioStates.values()];
    assert.equal(prep.after.recorderPressed,'false');
    assert.notEqual(prep.after.player.yaw,prep.before.player.yaw);
  }finally{await audio.detach();}
}

async function runManualCapture(){
  await page.evaluate(({limits,requestCapMs})=>{
    const button=document.querySelector('#captureToggle');
    const scene=document.querySelector('#scene');
    const active=()=>button.getAttribute('aria-pressed')==='true';
    const minimumLiveFrames=3;
    const timing={targetMs:limits.targetActiveMs,limitMs:limits.maximumActiveMs,
      minimumActiveMs:limits.minimumActiveMs,minimumLiveFrames,startupLimitMs:limits.startupMs};
    const listeners=new AbortController();
    const options={capture:true,signal:listeners.signal};
    let allowMovement;
    const movementTarget=new Promise(resolve=>{allowMovement=resolve;});
    const stopTarget=new Promise(resolve=>{
      let deadlineTimer,watchdog,offered=false;
      function refuse(reason){
        if(timing.stopClickedAtMs!==undefined||timing.refusal)return;
        timing.refusal=reason;
        timing.deadlineExpiredAtMs=performance.now();
        clearTimeout(deadlineTimer);
        clearTimeout(watchdog);
        observer.disconnect();
        listeners.abort();
        allowMovement(false);
        resolve(null);
      }
      function offerStop(){
        const now=performance.now();
        if(timing.activatedAtMs===undefined||offered||timing.refusal)return;
        if(!active())return refuse('Recorder ended before the trusted manual stop');
        if(now>timing.latestStopAtMs)return refuse('Manual stop window expired before enough live movement frames');
        if(now<timing.deadlineAtMs){
          deadlineTimer=setTimeout(offerStop,Math.ceil(timing.deadlineAtMs-now));
          return;
        }
        if(timing.framesAtMovement===undefined||Number(scene.dataset.renderedFrames)-timing.framesAtMovement<minimumLiveFrames){
          requestAnimationFrame(offerStop);
          return;
        }
        const {left,top,width,height}=button.getBoundingClientRect();
        const x=left+width/2,y=top+height/2;
        if(button.disabled||document.elementFromPoint(x,y)!==button)
          return refuse('Active Recorder Stop was not the pointer hit target');
        offered=true;
        timing.deadlineReadyAtMs=now;
        resolve({x,y});
      }
      const observer=new MutationObserver(()=>{
        if(timing.requestedAtMs===undefined||timing.stopClickedAtMs!==undefined)return;
        if(timing.activatedAtMs!==undefined){
          if(!active())refuse('Recorder ended before the trusted manual stop');
          return;
        }
        if(!active())return;
        const window=globalThis.__recorderManualWindow(timing.requestedAtMs,performance.now(),requestCapMs,limits);
        if(!window.ok)return refuse('Cannot schedule trusted manual stop: '+window.reason);
        clearTimeout(watchdog);
        timing.activatedAtMs=window.activatedAtMs;
        timing.startupMs=window.startupMs;
        timing.deadlineAtMs=window.targetAtMs;
        timing.latestStopAtMs=window.latestStopAtMs;
        timing.framesAtActivation=Number(scene.dataset.renderedFrames);
        scene.focus({preventScroll:true});
        allowMovement(document.activeElement===scene);
        watchdog=setTimeout(()=>refuse('Manual stop window expired before the trusted click'),
          Math.max(0,Math.ceil(timing.latestStopAtMs-performance.now())));
        offerStop();
      });
      observer.observe(button,{attributes:true,attributeFilter:['aria-pressed']});
      button.addEventListener('click',event=>{
        if(!event.isTrusted)return;
        const now=performance.now();
        if(timing.requestedAtMs===undefined){
          timing.requestedAtMs=now;
          timing.framesAtRequest=Number(scene.dataset.renderedFrames);
          watchdog=setTimeout(()=>refuse('Recorder did not activate within its stock encoder-startup window'),limits.startupMs);
          return;
        }
        if(!offered||!active())return refuse('Recorder ended before the trusted manual stop');
        timing.stopClickedAtMs=now;
        timing.stopElapsedMs=now-timing.requestedAtMs;
        timing.stopElapsedFromActivationMs=now-timing.activatedAtMs;
        timing.framesAtStop=Number(scene.dataset.renderedFrames);
        clearTimeout(watchdog);
        observer.disconnect();
        listeners.abort();
      },options);
    });
    document.addEventListener('keydown',event=>{
      if(!event.isTrusted||event.target!==scene||event.code!=='ArrowRight'||event.repeat)return;
      timing.movementStartedAtMs=performance.now();
      timing.framesAtMovement=Number(scene.dataset.renderedFrames);
    },options);
    window.__recorderManualCaptureTest={timing,stopTarget,movementTarget};
  },{limits:recorderManualLimits,requestCapMs:MAX_CAPTURE_MS});
  try{
    await Promise.all([
      (async()=>{
        const target=await page.evaluate(()=>window.__recorderManualCaptureTest.stopTarget);
        if(!target)throw Error(await page.evaluate(()=>window.__recorderManualCaptureTest.timing.refusal));
        const stillActive=await page.evaluate(({x,y})=>{
          const {timing}=window.__recorderManualCaptureTest;
          const button=document.querySelector('#captureToggle');
          return !timing.refusal&&performance.now()<=timing.latestStopAtMs&&
            button.getAttribute('aria-pressed')==='true'&&!button.disabled&&document.elementFromPoint(x,y)===button;
        },target);
        assert.ok(stillActive,'Recorder ended or Stop ceased to be the pointer target before the trusted click');
        // Dispatch a trusted pointer without another locator actionability cycle.
        await page.mouse.click(target.x,target.y);
      })(),
      (async()=>{
        await page.locator('#captureToggle').click();
        if(await page.evaluate(()=>window.__recorderManualCaptureTest.movementTarget))
          await page.keyboard.down('ArrowRight');
      })()
    ]);
  }finally{
    report.manualCaptureTiming=await page.evaluate(()=>window.__recorderManualCaptureTest.timing).catch(()=>null);
    await page.keyboard.up('ArrowRight');
  }
  const timing=report.manualCaptureTiming;
  assert.ok(!timing?.refusal,timing?.refusal);
  assert.ok(timing?.activatedAtMs>=timing?.requestedAtMs&&timing?.stopClickedAtMs>=timing?.deadlineAtMs&&
    timing.stopClickedAtMs<=timing.latestStopAtMs&&timing.stopElapsedFromActivationMs>=timing.minimumActiveMs&&
    timing.framesAtStop-timing.framesAtMovement>=timing.minimumLiveFrames,
    'Trusted manual stop did not reach the active Recorder with live frames inside the original capture window');
  assert.ok(timing.movementStartedAtMs>=timing.activatedAtMs&&timing.movementStartedAtMs<timing.stopClickedAtMs,
    'Trusted gameplay movement did not begin during the manual recording');
}
async function traceManualCapture(){
  if(!traceStartup){
    await runManualCapture();
    return getClip();
  }
  const prefix='mythwrought-recorder-startup:';
  const categories=['blink.user_timing','media',...(traceGraphicsStartup?['blink','gpu','devtools.timeline']:[])];
  await browser.startTracing(page,{categories});
  try{
    await page.evaluate(prefix=>{
      const canvas=document.querySelector('#scene'),button=document.querySelector('#captureToggle');
      const captureStream=canvas.captureStream,recorderStart=MediaRecorder.prototype.start;
      const streams=new WeakSet(),events=[],listeners=new AbortController();
      const options={signal:listeners.signal};
      const mark=(name,detail={})=>{
        const atMs=performance.now(),renderedFrames=Number(canvas.dataset.renderedFrames);
        events.push({name,atMs,renderedFrames,...detail});
        performance.mark(prefix+name,{startTime:atMs});
      };

      let frameMarks=0;
      const frameObserver=new MutationObserver(()=>{
        if(++frameMarks>144){frameObserver.disconnect();return;}
        mark('scene-counter');
      });
      frameObserver.observe(canvas,{attributes:true,attributeFilter:['data-rendered-frames']});
      button.addEventListener('click',event=>{
        if(event.isTrusted)mark(button.getAttribute('aria-pressed')==='true'?'trusted-stop':'trusted-rec');
      },{...options,capture:true});

      canvas.captureStream=function(...args){
        mark('capture-stream-call',{fps:args[0],width:this.width,height:this.height});
        const stream=Reflect.apply(captureStream,this,args);
        streams.add(stream);
        mark('capture-stream-return',{videoTracks:stream.getVideoTracks().length,audioTracks:stream.getAudioTracks().length});
        return stream;
      };
      MediaRecorder.prototype.start=function(...args){
        if(!streams.has(this.stream))return Reflect.apply(recorderStart,this,args);
        this.addEventListener('start',()=>mark('native-start-event',{mime:this.mimeType,state:this.state}),
          {...options,once:true});
        this.addEventListener('dataavailable',function firstNonemptyData(event){
          if(!event.data?.size)return;
          mark('first-nonempty-data',{bytes:event.data.size,mime:event.data.type,timecode:event.timecode});
          event.currentTarget.removeEventListener('dataavailable',firstNonemptyData);
        },options);
        this.addEventListener('stop',()=>mark('native-stop-event'),{...options,once:true});
        this.addEventListener('error',event=>mark('native-error',{message:event.error?.message}),
          {...options,once:true});
        mark('native-start-call',{timeslice:args[0],mime:this.mimeType});
        const value=Reflect.apply(recorderStart,this,args);
        mark('native-start-return',{state:this.state});
        return value;
      };
      window.__recorderStartupTrace=()=>{
        frameObserver.disconnect();
        listeners.abort();
        delete canvas.captureStream;
        MediaRecorder.prototype.start=recorderStart;
        delete window.__recorderStartupTrace;
        return {events,frameMarksTruncated:frameMarks>144};
      };
    },prefix);
    await runManualCapture();
    return await getClip();
  }finally{
    const pageTimeline=await page.evaluate(()=>window.__recorderStartupTrace?.())
      .catch(error=>({error:String(error?.message||error)}));
    try{
      const raw=await browser.stopTracing(), path=OUT+'/original-video-startup-trace.json';
      await writeFile(path,raw);
      const {traceEvents=[]}=JSON.parse(raw);
      const request=traceEvents.find(event=>event.name===prefix+'trusted-rec');
      const nativeEvents=new Set([
        'VideoTrackRecorderImpl::VideoTrackRecorderImpl','VideoTrackRecorderImpl::OnEncoderSupportKnown',
        'VideoTrackRecorderImpl::OnVideoFrame','VideoTrackRecorderImpl::InitializeEncoder',
        'HTMLCanvasElement::NotifyListenersCanvasChanged','VideoTrackAdapter::DeliverFrameOnVideoTaskRunner',
        'Encoder::StartFrameEncode','PreEncodeFrame',
        'MediaRecorderEncoderWrapper::OutputEncodeData','OnEncodedVideo',
      ]);
      const relevant=traceEvents.filter(event=>request&&event.pid===request.pid&&
        Number.isFinite(event.ts)&&event.ts>=request.ts&&event.ph!=='E'&&event.ph!=='e'&&
        (nativeEvents.has(event.name)||event.name?.startsWith(prefix)));
      const first={};
      for(const event of relevant.toSorted((a,b)=>a.ts-b.ts)){
        const row=first[event.name]??={count:0,fromTrustedRecMs:(event.ts-request.ts)/1000};
        row.count++;
      }
      report.manualRecorderStartupTrace={path,sha256:sha256Of(raw),bytes:raw.length,pageTimeline,categories,
        alignedTrustedRequest:Boolean(request),events:first,canvasReadback:summarizeCanvasReadback(traceEvents,request)};
    }catch(error){
      report.manualRecorderStartupTrace={error:String(error?.message||error),pageTimeline,categories};
    }
  }
}

async function getClip(){
  await page.waitForFunction(()=>{
    const panel=document.querySelector('#capturePanel');
    return panel&&!panel.hidden;
  },null,{timeout:MAX_CAPTURE_MS+15000});
  assert.ok(await page.locator('#captureSave').getAttribute('href'),
    'No usable recorder output: '+await page.locator('#captureInfo').textContent());
  await page.waitForFunction(()=>document.querySelector('#capturePreview')?.videoWidth>0,
    null,{timeout:12000});
  return page.evaluate(async()=>{
    const v=document.querySelector('#capturePreview');
    const a=document.querySelector('#captureSave');
    const blob=await(await fetch(a.href)).blob();
    return {bytes:blob.size,type:blob.type,name:a.download,width:v.videoWidth,
      height:v.videoHeight,duration:v.duration,controls:v.controls,
      info:document.querySelector('#captureInfo').textContent,sourceMime:document.querySelector('#capturePreview').currentSrc};
  });
}
async function preserveVerifiedClip(label,metadata,{manual=false}={}){
  if(Number.isFinite(metadata.duration)&&metadata.duration>0){
    assert.ok(metadata.info.startsWith('Recorded '+metadata.duration.toFixed(1)+' seconds'),
      'Preview label did not reflect the decoded duration: '+metadata.info);
  }
  assert.match(metadata.name,/\.((mp4)|(webm))$/);
  const format=metadata.name.endsWith('.mp4')?'mp4':'webm';
  const target=OUT+'/real-original-game-'+label+'-second.'+format;
  const [download]=await Promise.all([
    page.waitForEvent('download',{timeout:15000}),
    page.locator('#captureSave').click()
  ]);
  await download.saveAs(target);
  const encoded=await readFile(target);
  assert.equal(encoded.byteLength,metadata.bytes,
    'Downloaded genuine recorder output differs from original in-memory Blob');
  assert.ok(encoded.length>2048,'Actual encoded clip is empty');
  assert.ok(encoded.length<=MAX_CAPTURE_BYTES,'Actual encoded clip exceeded the original 24 MiB budget');
  if(format==='mp4')
    assert.equal(encoded.toString('ascii',4,8),'ftyp','MP4 source does not contain valid ftyp');
  else
    assert.equal(encoded.subarray(0,4).toString('hex'),'1a45dfa3',
      'WebM source lacks genuine EBML header');
  const probe=spawnSync('ffprobe',['-v','error','-select_streams','v:0',
    '-show_entries','stream=codec_name,width,height,duration,avg_frame_rate:format=duration,format_name',
    '-of','json',target],{encoding:'utf8',timeout:30000});
  assert.equal(probe.status,0,'Actual video ffprobe failed: '+String(probe.stderr||probe.error));
  const info=JSON.parse(probe.stdout),stream=info.streams?.[0];
  assert.ok(stream,'Actual encoded file has no video stream');
  assert.equal(stream.width,metadata.width,'Encoded video width differs from actual decoded preview');
  // The actual original H.264 MP4 encoder rounds a 369px decoded preview
  // down to 368 coded rows; require the exact same width and permit ONLY
  // that proven odd-to-even one-pixel H.264 case. Full ffmpeg frame decode,
  // both real clip durations and independent SHA256 are still required.
  assert.ok(stream.height===metadata.height ||
    (format==='mp4'&&stream.codec_name==='h264'&&
     metadata.height%2===1&&stream.height===metadata.height-1),
    'Encoded video height differs from actual decoded preview beyond proven H.264 alignment');
  const duration=Number(info.format?.duration??stream.duration);
  assert.ok(Number.isFinite(duration),'Actual video duration not measurable');
  assert.ok(manual?duration>=2.3&&duration<=manualCaptureMaxMs/1000:
    duration>=captureSeconds-2&&duration<=captureSeconds+1.5,'Genuine '+label+' seconds duration invalid: '+duration);
  const decode=spawnSync('ffmpeg',['-v','error','-i',target,'-vf','scale=16:16','-f','framemd5','-'],
    {encoding:'utf8',timeout:45000});
  assert.equal(decode.status,0,'Real captured WebGL2 video frames could not decode: '+
    String(decode.stderr||decode.error));
  const frames=decode.stdout.split('\n').filter(line=>/^\d+,/.test(line)).map(line=>line.split(',').at(-1).trim());
  assert.ok(frames.length>1,'Decoded clip has too few frames');
  if(!manual){
    for(let third=0;third<3;third++){
      const start=Math.floor(third*frames.length/3),end=Math.floor((third+1)*frames.length/3);
      assert.ok(new Set(frames.slice(start,end)).size>1,'Decoded gameplay froze in part '+(third+1));
    }
  }
  const record={label,filename:target.split('/').at(-1),mime:metadata.type,
    sha256:sha256Of(encoded),bytes:encoded.length,duration,codec:stream.codec_name,
    dimensions:[stream.width,stream.height],frames:frames.length,averageFramesPerSecond:frames.length/duration,
    encodedRate:stream.avg_frame_rate,distinctFrameSamples:new Set(frames).size,ffmpegDecoded:true};
  report.clips.push(record);
  console.log('GENUINE_SOURCE_VIDEO_FILE_PASS',JSON.stringify(record));
  return record;
}
try{
  await mkdir(OUT,{recursive:true});
  await page.goto(origin,{waitUntil:'networkidle',timeout:30000});
  if(stageProof||offline){
    report.loadedRelease=await page.locator('meta[data-mw-release]').getAttribute('data-mw-release');
    if(stageProof)assert.equal(report.loadedRelease,stageProof.release);
  }
  if(offline){
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:60000,polling:200});
    await context.setOffline(true);
    const documentResponse=await page.reload({waitUntil:'domcontentloaded'});
    report.documentFromServiceWorker=documentResponse?.fromServiceWorker()===true;
    assert.ok(report.documentFromServiceWorker,'Disconnected Recorder document did not come from the installed service worker');
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    assert.equal(await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),report.loadedRelease);
    report.installedOffline=true;
  }
  await page.waitForFunction(()=>Number(document.querySelector('#scene')?.dataset.loadedChunks)===25,
    null,{timeout:30000});
  const available=await page.evaluate(()=>({
    media:typeof MediaRecorder==='function',
    stream:typeof document.querySelector('#scene').captureStream==='function',
    webgl:!!document.querySelector('#scene').getContext('webgl2')
  }));
  assert.deepEqual(available,{media:true,stream:true,webgl:true},
    'Real Chromium capture APIs and WebGL2 required');
  report.graphicsRenderer=await page.locator('#scene').evaluate(canvas=>{
    const gl=canvas.getContext('webgl2');
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    return gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);
  });
  const rec=page.getByRole('button',{name:/^Record \d+ seconds of gameplay$/});
  assert.equal(await rec.count(),1,'Expected exactly one REC option');
  assert.equal(await rec.getAttribute('aria-label'),'Record '+captureSeconds+' seconds of gameplay');
  const beforeSave=await saved();
  const firstFrame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
  const shortCanvas=await canvasSize();
  if(!firstRecorderGesture)await settleOriginalGameplay();
  const short=await traceManualCapture();
  assert.ok(short.bytes>2048,'3-second recording has no encoded video bytes');
  assert.ok(short.width>200&&short.height>100,'3-second recording is missing actual scene pixels');
  checkVideoSize(short,shortCanvas);
  assert.ok(short.controls,'Inline video preview has no playback controls');
  assert.match(short.name,/^mythwrought-.+\.(mp4|webm)$/);
  assert.ok(Number(await page.locator('#scene').getAttribute('data-rendered-frames'))>firstFrame);
  const shotPath=OUT+'/real-game-932x430.png';
  await page.screenshot({path:shotPath});
  const bytes=await readFile(shotPath);
  assert.ok(bytes.length>15000,'Real 3D viewport screenshot is suspiciously small');
  const sha256=createHash('sha256').update(bytes).digest('hex');
  const originalThree=await preserveVerifiedClip('three',short,{manual:true});
  console.log('PASS REAL 3s VIDEO',short,'frame screenshot SHA256',sha256);
  await page.locator('#captureClose').click();
  assert.ok(await page.locator('#capturePanel').isHidden());
  const fullCanvas=await canvasSize();
  assert.deepEqual(fullCanvas,shortCanvas,'Canvas dimensions changed between recordings');
  await beginCapture();
  await page.keyboard.down('ArrowRight');
  let full;
  try{full=await getClip();} // Wait for the actual automatic stop during movement.
  finally{await page.keyboard.up('ArrowRight');}
  assert.ok(full.bytes>2048,'Automatic recording has no encoded video bytes');
  assert.ok(full.width>200&&full.height>100);
  checkVideoSize(full,fullCanvas);
  assert.equal(full.width,short.width,'Unexpected video resolution difference');
  // MediaRecorder/MP4 may encode an odd-height WebGL frame at the neighboring
  // even pixel height. Verify the same genuine full-width moving scene, with
  // no more than one pixel of height rounding; never skip playback/frame tests.
  assert.ok(Math.abs(full.height-short.height)<=1,
    'Unexpected video resolution difference beyond encoder pixel rounding');
  assert.ok(Math.abs(full.width/full.height-short.width/short.height)<0.01,
    'Recorded video aspect ratio changed unexpectedly');
  const play=await page.evaluate(async()=>{
    const v=document.querySelector('#capturePreview');
    v.muted=true;v.currentTime=0;
    try{await v.play();}catch(error){return {started:false,error:String(error)};}
    const c=document.createElement('canvas');c.width=16;c.height=16;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    const sums=[];
    for(let i=0;i<3;i++){
      await new Promise(resolve=>setTimeout(resolve,375));
      ctx.drawImage(v,0,0,16,16);
      const arr=ctx.getImageData(0,0,16,16).data;
      let sum=0;
      for(let j=0;j<arr.length;j+=4)sum+=arr[j]+arr[j+1]+arr[j+2];
      sums.push(sum);
    }
    v.pause();return {started:true,sums};
  });
  assert.ok(play.started,'Recorded video would not play: '+play.error);
  assert.ok(play.sums.some(x=>x>20000),'Recorded image is black or empty');
  assert.ok(new Set(play.sums).size>1,'Recorded image appears frozen, not moving gameplay');
  const automatic=await preserveVerifiedClip(String(captureSeconds),full);
  assert.equal(originalThree.dimensions[0],automatic.dimensions[0]);
  assert.ok(Math.abs(originalThree.dimensions[1]-automatic.dimensions[1])<=1,
    'Actual two encoded videos have incompatible physical output dimensions');
  assert.equal(await saved(),beforeSave,'Recorder modified the canonical world save');
  report.canonicalSchema1SavePreserved=true;
  report.status='ORIGINAL_GAME_MANUAL_AND_AUTOMATIC_VIDEOS_DECODED_AND_AUTHENTIC';
  const glError=await page.evaluate(()=>document.querySelector('#scene').getContext('webgl2').getError());
  assert.equal(glError,0,'WebGL error after recording');
  assert.deepEqual(errors,[],'Game threw errors while recording');
  assert.deepEqual(badResponses,[],'Missing assets during recording');
  console.log('PASS REAL '+captureSeconds+'s VIDEO',full,'decoded moving frames',play.sums,'no save changes/GL errors');
}catch(error){
  report.errors.push(String(error?.stack||error));
  throw error;
}finally{
  await mkdir(OUT,{recursive:true});
  await writeFile(OUT+'/original-video-proof.json',
    JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
