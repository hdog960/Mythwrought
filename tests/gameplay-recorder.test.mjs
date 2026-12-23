import {resolveObjectURL} from 'node:buffer';
import {recorderMp4Fixture} from './recorder-preactivation-hold-fixture.mjs';
import {shortenRecorderPreactivationHold} from '../src/recorder-preactivation-hold.mjs';
import { summarizeCanvasReadback } from './helpers/gameplay-recorder-canvas-readback.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_CAPTURE_MS,MAX_CAPTURE_BYTES,CAPTURE_FPS,MIME_PREFERENCES,
  installGameplayRecorder,recordingMime,recordingFilename
} from '../src/gameplay-recorder.mjs';
test('10-second maximum and bounded recording memory',()=>{
  assert.equal(MAX_CAPTURE_MS,10000);
  assert.equal(MAX_CAPTURE_BYTES,24*1024*1024);
  assert.equal(CAPTURE_FPS,24);
});
test('canvas recording does not request audio codec',()=>{
  assert.ok(MIME_PREFERENCES.every(t=>t.startsWith('video/')));
  assert.ok(MIME_PREFERENCES[0].startsWith('video/mp4'));
});
test('unavailable MediaRecorder returns explicit unsupported state',()=>{
  assert.equal(recordingMime(undefined),null);
  assert.equal(recordingMime(null),null);
});
test('prefers MP4 H264 when the actual encoder supports it',()=>{
  class Supported {}
  Supported.isTypeSupported=t=>t==='video/mp4;codecs=avc1.42E01E'||t==='video/webm';
  assert.equal(recordingMime(Supported),'video/mp4;codecs=avc1.42E01E');
});
test('uses WebM if MP4 is not available',()=>{
  class WebM {}
  WebM.isTypeSupported=t=>t==='video/webm;codecs=vp8';
  assert.equal(recordingMime(WebM),'video/webm;codecs=vp8');
});
test('uses default recorder settings if MIME support cannot be queried',()=>{
  class OldRecorder {}
  assert.equal(recordingMime(OldRecorder),'');
});
test('a throwing isTypeSupported does not prevent safe fallback',()=>{
  class Broken {}
  Broken.isTypeSupported=()=>{throw Error('unavailable');};
  assert.equal(recordingMime(Broken),'');
});
test('video filename is timestamped and extension matches encoding',()=>{
  const stamp=new Date('2026-11-18T23:30:00.000Z');
  assert.equal(recordingFilename(stamp,'video/mp4'),'mythwrought-2026-11-18T23-30-00-000Z.mp4');
  assert.equal(recordingFilename(stamp,'video/webm'),'mythwrought-2026-11-18T23-30-00-000Z.webm');
});


function recorderFixture(t){
  class Control extends EventTarget {
    attributes=new Map();
    classList={toggle(){}};
    setAttribute(name,value){this.attributes.set(name,value);}
    removeAttribute(name){this.attributes.delete(name);}
    pause(){}
    load(){}
  }
  let encoder,tracksStopped=0;
  const track={stop(){tracksStopped++;}};
  const stream={getVideoTracks:()=>[track],getTracks:()=>[track]};
  const canvas=new Control();
  Object.assign(canvas,{width:800,height:370,captureStream(fps){
    assert.equal(fps,24);
    assert.deepEqual([this.width,this.height],[800,370]);
    return stream;
  }});
  class Encoder {
    static isTypeSupported(type){return type===MIME_PREFERENCES[0];}
    constructor(input,options){
      assert.equal(input,stream);
      assert.deepEqual(options,{mimeType:MIME_PREFERENCES[0]});
      encoder=this;
    }
    start(timeslice){
      assert.equal(timeslice,1000);
      this.state='recording';
    }
    stop(){this.state='inactive';}
  }
  const globals={MediaRecorder:Encoder,document:new EventTarget(),window:new EventTarget()};
  for(const [key,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  const controls=Object.fromEntries(['button','panel','video','info','saveLink','shareButton','closeButton']
    .map(key=>[key,new Control()]));
  const recorder=installGameplayRecorder({canvas,...controls});
  t.after(()=>recorder.interrupt());
  return {controls,recorder,encoder:()=>encoder,tracksStopped:()=>tracksStopped};
}

test('overflow discards the clip and releases tracks at the original capture settings',t=>{
  const {controls,recorder,encoder,tracksStopped}=recorderFixture(t);
  controls.button.dispatchEvent(new Event('click'));
  assert.equal(recorder.state(),'starting');
  encoder().onstart();
  assert.equal(recorder.state(),'recording');
  encoder().ondataavailable({data:{size:MAX_CAPTURE_BYTES}});
  assert.equal(recorder.state(),'recording');
  encoder().ondataavailable({data:{size:1}});
  encoder().onstop();
  assert.equal(recorder.state(),'idle');
  assert.equal(tracksStopped(),1);
  assert.equal(controls.panel.hidden,false);
  assert.equal(controls.saveLink.hidden,true);
  assert.equal(controls.shareButton.disabled,true);
  assert.match(controls.info.textContent,/24 MiB memory limit/);
});

function recorderClock(t){
  t.mock.timers.enable({apis:['setInterval','setTimeout']});
  const original=Object.getOwnPropertyDescriptor(globalThis,'performance');
  let now=1000;
  Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>now}});
  t.after(()=>Object.defineProperty(globalThis,'performance',original));
  return (milliseconds,{runTimers=true}={})=>{
    now+=milliseconds;
    if(runTimers)t.mock.timers.tick(milliseconds);
  };
}

test('a delayed start after cancellation cannot publish a bogus clip or restart a later recording',t=>{
  const advance=recorderClock(t);
  const {controls,recorder,encoder,tracksStopped}=recorderFixture(t);
  const click=()=>controls.button.dispatchEvent(new Event('click'));
  click();
  const delayed=encoder();
  assert.equal(delayed.state,'recording');
  assert.equal(recorder.state(),'starting');
  assert.equal(controls.button.attributes.get('aria-pressed'),'false');
  assert.match(controls.button.attributes.get('aria-label'),/^Cancel starting/);
  advance(3150);
  click();
  assert.equal(tracksStopped(),1);
  assert.equal(recorder.state(),'idle');

  click();
  assert.equal(recorder.state(),'starting');
  delayed.onstart();
  delayed.ondataavailable({data:new Blob([new Uint8Array(4096)])});
  delayed.onstop();
  assert.equal(recorder.state(),'starting');
  assert.equal(controls.saveLink.hidden,true);

  const timedOut=encoder();
  advance(6000);
  assert.equal(recorder.state(),'idle');
  assert.equal(tracksStopped(),2);
  assert.match(controls.info.textContent,/did not start/);
  timedOut.onstart();
  timedOut.onstop();
  assert.equal(recorder.state(),'idle');
  assert.equal(controls.saveLink.hidden,true);
});

test('an encoder start delivered before overdue timers cannot revive an expired capture',t=>{
  const advance=recorderClock(t);
  const {controls,recorder,encoder,tracksStopped}=recorderFixture(t);
  for(const elapsed of [6000,MAX_CAPTURE_MS+100]){
    controls.button.dispatchEvent(new Event('click'));
    const overdue=encoder();
    assert.equal(recorder.state(),'starting');
    advance(elapsed,{runTimers:false});
    overdue.onstart();
    assert.equal(recorder.state(),'idle');
    overdue.ondataavailable({data:new Blob([new Uint8Array(4096)])});
    overdue.onstop();
    assert.equal(recorder.state(),'idle');
    assert.equal(controls.button.attributes.get('aria-pressed'),'false');
    assert.equal(controls.saveLink.hidden,true);
    assert.equal(controls.shareButton.disabled,true);
    assert.match(controls.info.textContent,/did not start/);
  }
  assert.equal(tracksStopped(),2);
});

test('confirmed recording rejects a one-frame preview and keeps a genuine quick stop',t=>{
  const advance=recorderClock(t);
  const {controls,recorder,encoder}=recorderFixture(t);
  function stopAfter(milliseconds,duration,startDelay=500){
    controls.button.dispatchEvent(new Event('click'));
    const started=encoder();
    advance(startDelay);
    started.onstart();
    assert.equal(recorder.state(),'recording');
    advance(milliseconds);
    controls.button.dispatchEvent(new Event('click'));
    assert.equal(recorder.state(),'finalizing');
    started.ondataavailable({data:new Blob([new Uint8Array(4096)])});
    started.onstop();
    assert.equal(controls.saveLink.hidden,true);
    Object.assign(controls.video,{videoWidth:596,videoHeight:369,duration});
    controls.video.onloadedmetadata();
  }
  stopAfter(3150,.0333);
  assert.equal(recorder.state(),'idle');
  assert.equal(controls.saveLink.hidden,true);
  assert.match(controls.info.textContent,/incomplete clip/);
  stopAfter(3,.0333,3650);
  assert.equal(recorder.state(),'idle');
  assert.equal(controls.saveLink.hidden,true);
  assert.match(controls.info.textContent,/incomplete clip/);
  stopAfter(300,.29);
  assert.equal(recorder.state(),'ready');
  assert.equal(controls.saveLink.hidden,false);
  assert.match(controls.info.textContent,/^Recorded 0.3 seconds/);
});

test('a pending Share keeps Save available and settles only on its original clip',async t=>{
  const advance=recorderClock(t);
  const {controls,encoder}=recorderFixture(t);
  const {button,video,saveLink,shareButton,closeButton,info}=controls;
  const shares=[];
  let allowShare=true;
  for(const [key,value] of Object.entries({
    canShare:()=>allowShare,
    share(data){
      const request=Promise.withResolvers();
      shares.push({data,...request});
      return request.promise;
    }
  })){
    const original=Object.getOwnPropertyDescriptor(navigator,key);
    Object.defineProperty(navigator,key,{configurable:true,value});
    t.after(()=>original?Object.defineProperty(navigator,key,original):delete navigator[key]);
  }

  const click=control=>control.dispatchEvent(new Event('click'));
  function recordClip(fill,duration){
    click(button);
    const active=encoder();
    active.onstart();
    advance(500);
    click(button);
    active.ondataavailable({data:new Blob([new Uint8Array(4096).fill(fill)])});
    active.onstop();
    Object.assign(video,{videoWidth:596,videoHeight:369,duration});
    video.onloadedmetadata();
  }

  recordClip(17,.29);
  click(shareButton);
  video.onloadedmetadata();
  click(shareButton);
  assert.equal(shares.length,1);
  assert.equal(shareButton.disabled,true);
  assert.equal(saveLink.hidden,false);
  const [file]=shares[0].data.files;
  assert.equal(file.name,saveLink.download);
  assert.equal(file.type,MIME_PREFERENCES[0].split(';')[0]);
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()),new Uint8Array(4096).fill(17));

  click(closeButton);
  recordClip(23,.42);
  click(shareButton);
  assert.equal(shares.length,2);
  const secondMessage=info.textContent;
  shares[0].resolve();
  await shares[0].promise;
  assert.equal(info.textContent,secondMessage);
  assert.equal(shareButton.disabled,true);

  shares[1].reject(new DOMException('Picker closed','AbortError'));
  await assert.rejects(shares[1].promise,{name:'AbortError'});
  assert.equal(info.textContent,secondMessage);
  assert.equal(shareButton.disabled,false);
  allowShare=false;
  click(shareButton);
  assert.match(info.textContent,/File sharing is unavailable/);
  assert.equal(shares.length,2);
  assert.equal(shareButton.disabled,false);
  assert.equal(saveLink.hidden,false);
  click(closeButton);
});

test('late encoder startup preserves the outer ten-second cap and bounds finalization',t=>{
  const advance=recorderClock(t);
  const {controls,recorder,encoder,tracksStopped}=recorderFixture(t);
  controls.button.dispatchEvent(new Event('click'));
  const late=encoder();
  advance(500);
  late.onstart();
  advance(MAX_CAPTURE_MS-501);
  assert.equal(recorder.state(),'recording');
  advance(1);
  assert.equal(recorder.state(),'finalizing');
  assert.equal(late.state,'inactive');
  advance(6000);
  assert.equal(recorder.state(),'idle');
  assert.equal(tracksStopped(),1);
  assert.match(controls.info.textContent,/did not finish/);
  late.ondataavailable({data:new Blob([new Uint8Array(4096)])});
  late.onstop();
  assert.equal(controls.saveLink.hidden,true);
});

test('Recorder trace pairs native canvas readbacks by flow and renderer, leaving incomplete work visible',()=>{
  const request={pid:17,ts:100000};
  const event=(ph,ts,id,pid=request.pid)=>({cat:'media',name:'CopyRGBATextureToVideoFrame',ph,ts,id,pid});
  const trace=[
    event('f',4609000,0),
    event('s',100700,0),
    event('X',100700),
    event('f',104000,0,18),
    event('X',230000),
    event('s',230000,1),
    event('s',80000,2),
    event('f',150000,2),
    event('f',106000,3),
  ];
  assert.deepEqual(summarizeCanvasReadback(trace,request),{
    copyCalls:2,
    completed:[{id:0,submittedMs:.7,completedMs:4509,elapsedMs:4508.3}],
    openFlows:[{id:1,submittedMs:130}],
  });
  assert.equal(summarizeCanvasReadback(trace,undefined),null);
});

test('confirmed oversize duration discards video and disables Save and Share',t=>{
  const advance=recorderClock(t);
  const {controls,recorder,encoder,tracksStopped}=recorderFixture(t);
  const click=()=>controls.button.dispatchEvent(new Event('click'));
  click();encoder().onstart();advance(10000);
  encoder().ondataavailable({data:new Blob([new Uint8Array(4096)])});
  encoder().onstop();
  assert.equal(recorder.state(),'finalizing');
  // Safari-like slow preview may have exposed fallback Save before metadata;
  // subsequently known-bad timing must revoke that stale preview too.
  advance(6000);
  assert.equal(recorder.state(),'ready');
  assert.equal(controls.saveLink.hidden,false);
  const preview=controls.video.src;
  assert(resolveObjectURL(preview));
  Object.assign(controls.video,{duration:13.01,videoWidth:800,videoHeight:370});
  controls.video.onloadedmetadata();
  assert.equal(recorder.state(),'idle');
  assert.equal(controls.saveLink.hidden,true);
  assert.equal(controls.shareButton.disabled,true);
  assert.equal(controls.video.hidden,true);
  assert.equal(tracksStopped(),1);
  assert.equal(resolveObjectURL(preview),undefined);
  assert.match(controls.info.textContent,/incorrect duration/);
});


test('a verified preactivation timing-only repair exposes the same lossless Blob to preview and Save',async t=>{
  const advance=recorderClock(t),{controls,recorder,encoder,tracksStopped}=recorderFixture(t);
  const original=recorderMp4Fixture(),expected=shortenRecorderPreactivationHold(original,{requestedMs:7800,activeMs:3200});assert(expected);
  let shared;const prior=Object.getOwnPropertyDescriptor(navigator,'share');
  Object.defineProperty(navigator,'share',{configurable:true,value:async value=>{shared=value.files[0];}});
  t.after(()=>prior?Object.defineProperty(navigator,'share',prior):delete navigator.share);
  controls.button.dispatchEvent(new Event('click'));advance(4600);encoder().onstart();advance(3200);
  controls.button.dispatchEvent(new Event('click'));encoder().ondataavailable({data:new Blob([original],{type:'video/mp4'})});encoder().onstop();
  assert.equal(recorder.state(),'finalizing');assert.equal(controls.saveLink.hidden,true);
  await new Promise(setImmediate);
  assert.equal(tracksStopped(),1);assert.equal(recorder.state(),'finalizing');
  const preview=controls.video.src,actual=new Uint8Array(await resolveObjectURL(preview).arrayBuffer());assert.deepEqual(actual,expected.bytes);
  Object.assign(controls.video,{duration:expected.afterMs/1000,videoWidth:800,videoHeight:370});controls.video.onloadedmetadata();
  assert.equal(recorder.state(),'ready');assert.equal(controls.saveLink.href,preview);assert.equal(controls.saveLink.hidden,false);
  controls.shareButton.dispatchEvent(new Event('click'));await new Promise(setImmediate);
  assert(shared);assert.equal(shared.type,'video/mp4');assert.equal(shared.name,controls.saveLink.download);assert.deepEqual(new Uint8Array(await shared.arrayBuffer()),expected.bytes);
});
test('canceling pending timing preparation cannot expose a stale video',async t=>{
  const advance=recorderClock(t),{controls,recorder,encoder,tracksStopped}=recorderFixture(t);
  controls.button.dispatchEvent(new Event('click'));advance(4600);encoder().onstart();advance(3200);
  controls.button.dispatchEvent(new Event('click'));encoder().ondataavailable({data:new Blob([recorderMp4Fixture()],{type:'video/mp4'})});encoder().onstop();
  controls.closeButton.dispatchEvent(new Event('click'));await new Promise(setImmediate);
  assert.equal(recorder.state(),'idle');assert.equal(controls.saveLink.hidden,true);assert.equal(tracksStopped(),1);
});
