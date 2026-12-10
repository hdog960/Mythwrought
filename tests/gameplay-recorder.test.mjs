import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_CAPTURE_MS,MAX_CAPTURE_BYTES,CAPTURE_FPS,MIME_PREFERENCES,
  installGameplayRecorder,recordingMime,recordingFilename
} from '../src/gameplay-recorder.mjs';
test('30-second maximum and bounded recording memory',()=>{
  assert.equal(MAX_CAPTURE_MS,30000);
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


test('overflow discards the clip and releases tracks at the original capture settings',t=>{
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
  controls.button.dispatchEvent(new Event('click'));
  assert.equal(recorder.state(),'recording');
  encoder.ondataavailable({data:{size:MAX_CAPTURE_BYTES}});
  assert.equal(recorder.state(),'recording');
  encoder.ondataavailable({data:{size:1}});
  encoder.onstop();
  assert.equal(recorder.state(),'idle');
  assert.equal(tracksStopped,1);
  assert.equal(controls.panel.hidden,false);
  assert.equal(controls.saveLink.hidden,true);
  assert.equal(controls.shareButton.disabled,true);
  assert.match(controls.info.textContent,/24 MiB memory limit/);
});
