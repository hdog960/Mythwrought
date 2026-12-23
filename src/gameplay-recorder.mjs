import {shortenRecorderPreactivationHold} from './recorder-preactivation-hold.mjs';
// Opt-in, local-only bounded capture of the existing Mythwrought WebGL canvas.
// No audio, camera/microphone permission, world edits, persistence, or new renderer.
export const MAX_CAPTURE_MS=10000;
export const MAX_CAPTURE_BYTES=24*1024*1024;
export const CAPTURE_FPS=24;
const ENCODER_TIMEOUT_MS=6000;
// Preserve the original canvas resolution, FPS and browser-selected encoding quality.
export const MIME_PREFERENCES=Object.freeze([
  'video/mp4;codecs=avc1.42E01E','video/mp4',
  'video/webm;codecs=vp8','video/webm'
]);

export function recordingMime(MediaRecorderType){
  if(typeof MediaRecorderType!=='function')return null;
  if(typeof MediaRecorderType.isTypeSupported!=='function')return '';
  return MIME_PREFERENCES.find(type=>{
    try{return MediaRecorderType.isTypeSupported(type);}catch(_){return false;}
  })??'';
}
export function recordingFilename(date=new Date(),mime='video/mp4'){
  const time=Number.isFinite(date?.getTime?.())?date.toISOString().replace(/[:.]/g,'-'):'undated';
  return 'mythwrought-'+time+(String(mime).includes('webm')?'.webm':'.mp4');
}
export function installGameplayRecorder({
  canvas,button,panel,video,info,saveLink,shareButton,closeButton,
  canRecord=()=>true
}){
  if(!canvas||!button||!panel||!video||!info||!saveLink||!shareButton||!closeButton)
    throw Error('Gameplay recorder controls missing');
  let state='idle',recorder=null,stream=null,chunks=[],bytes=0,requestedAt=0,startedAt=0;
  let requestedSeconds=0,recordedSeconds=0;
  let tickTimer=null,finishTimer=null,watchdog=null,objectUrl=null,output=null;
  let outputName='',recordedMime='',initialWidth=0,initialHeight=0,generation=0;
  let shareReady=false,sharing=false;

  function timers(){
    if(tickTimer!==null)clearInterval(tickTimer);
    if(finishTimer!==null)clearTimeout(finishTimer);
    if(watchdog!==null)clearTimeout(watchdog);
    tickTimer=finishTimer=watchdog=null;
  }
  function releaseTracks(){
    try{stream?.getTracks().forEach(track=>track.stop());}catch(_){}
    stream=null;
  }
  function clearPreview(){
    video.onloadedmetadata=video.onerror=null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
    output=null;outputName='';recordedMime='';
    shareReady=sharing=false;
    saveLink.removeAttribute('href');
    saveLink.hidden=true;
    shareButton.disabled=true;
  }
  function buttonState(){
    const active=state==='recording';
    button.classList.toggle('capturing',active);
    button.setAttribute('aria-pressed',active?'true':'false');
    if(state==='starting'){
      button.textContent='CANCEL REC';
      button.setAttribute('aria-label','Cancel starting gameplay recording');
    }else if(active){
      const remaining=Math.max(0,Math.ceil((MAX_CAPTURE_MS-(performance.now()-requestedAt))/1000));
      button.textContent='■ '+remaining+'s';
      button.setAttribute('aria-label','Stop gameplay recording, '+remaining+' seconds remaining');
    }else{
      button.textContent=state==='finalizing'?'SAVING…':'● REC';
      button.setAttribute('aria-label',state==='finalizing'?'Finishing gameplay clip':'Record '+(MAX_CAPTURE_MS/1000)+' seconds of gameplay');
    }
    button.disabled=state==='finalizing';
  }
  function reportError(reason){
    timers();releaseTracks();recorder=null;chunks=[];bytes=0;
    clearPreview();
    state='idle';buttonState();
    panel.hidden=false;
    video.hidden=true;
    info.textContent=reason+' Use iPhone Control Center Screen Recording if this browser cannot capture the game canvas.';
  }
  function interrupt(reason='Recording interrupted'){
    if(state!=='starting'&&state!=='recording'&&state!=='finalizing')return;
    generation++;
    state='aborted';
    timers();
    try{if(recorder&&recorder.state!=='inactive')recorder.stop();}catch(_){}
    releaseTracks();recorder=null;chunks=[];bytes=0;
    reportError(reason+'. Partial video discarded; world saves unchanged.');
  }
  function finish(){
    if(state!=='recording')return;
    const stoppedAt=Math.min(requestedAt+MAX_CAPTURE_MS,performance.now());
    requestedSeconds=Math.max(0,stoppedAt-requestedAt)/1000;
    recordedSeconds=Math.max(0,stoppedAt-startedAt)/1000;
    state='finalizing';buttonState();timers();
    try{
      if(recorder?.state!=='recording')throw Error('Encoder stopped unexpectedly');
      recorder.stop();
      watchdog=setTimeout(()=>{
        if(state==='finalizing')interrupt('Video encoder did not finish');
      },ENCODER_TIMEOUT_MS);
    }catch(error){interrupt('Could not finalize recording: '+String(error?.message||error));}
  }
  async function presentClip(){
    timers();releaseTracks();
    const mime=String(recorder?.mimeType||recordedMime||'video/mp4').split(';')[0];
    recorder=null;
    const parts=chunks;chunks=[];
    if(!parts.length||bytes<2048||bytes>MAX_CAPTURE_BYTES){
      reportError('Recording produced no usable video data');return;
    }
    let clip=new Blob(parts,{type:mime});
    if(!clip.size){reportError('Recording file is empty');return;}
    const token=generation;
    // Only the exact supported native MP4 structure can shorten a verified pre-activation hold.
    // Bound peak transient repair buffers independently of the original clip budget.
    if(mime==='video/mp4'&&requestedSeconds-recordedSeconds>=1&&recordedSeconds>=2.3&&clip.size<=MAX_CAPTURE_BYTES/4){
      watchdog=setTimeout(()=>{if(token===generation&&state==='finalizing')interrupt('Video preparation did not finish');},ENCODER_TIMEOUT_MS);
      try{
        const input=new Uint8Array(await clip.arrayBuffer());
        if(token!==generation||state!=='finalizing')return;
        const repaired=shortenRecorderPreactivationHold(input,{requestedMs:requestedSeconds*1000,activeMs:recordedSeconds*1000});
        if(repaired)clip=new Blob([repaired.bytes],{type:mime});
      }catch(_){if(token!==generation||state!=='finalizing')return;}
      if(token!==generation||state!=='finalizing')return;
      clearTimeout(watchdog);watchdog=null;
    }
    const previewUrl=URL.createObjectURL(clip);
    objectUrl=previewUrl;
    const current=()=>token===generation&&objectUrl===previewUrl;
    const describe=seconds=>'Recorded '+seconds.toFixed(1)+
      ' seconds · '+(clip.size/1048576).toFixed(1)+' MiB. Play the video to confirm moving gameplay frames, then Save or Share.';
    function showPreview(message,shareable=true){
      if(!current())return;
      timers();
      if(state==='finalizing'){
        output=clip;recordedMime=mime;outputName=recordingFilename(new Date(),mime);
        saveLink.href=previewUrl;
        saveLink.download=outputName;
        saveLink.hidden=false;
        panel.hidden=false;state='ready';buttonState();
      }
      shareReady=shareable&&typeof navigator.share==='function'&&typeof File==='function';
      shareButton.disabled=!shareReady||sharing;
      info.textContent=message;
    }
    video.onloadedmetadata=()=>{
      if(!current())return;
      const duration=video.duration;
      // A late encoder can produce one frame after a three-second user request.
      if(requestedSeconds>=3&&Number.isFinite(duration)&&duration<2.3){
        reportError('Video encoder returned an incomplete clip');return;
      }
      // Metadata can arrive after the fallback already exposed a download.
      // Revoke known-bad output instead of leaving it saveable.
      if(Number.isFinite(duration)&&duration>MAX_CAPTURE_MS/1000+3){
        reportError('Video encoder returned a clip with incorrect duration');return;
      }
      if(video.videoWidth<1||video.videoHeight<1){
        showPreview('Video has no decoded picture. Try native iPhone Screen Recording.',false);
      }else{
        showPreview(describe(Number.isFinite(duration)&&duration>0?duration:recordedSeconds));
      }
    };
    video.onerror=()=>showPreview('Video playback failed in this browser. Try Save, or use native iPhone Screen Recording.',false);
    watchdog=setTimeout(()=>showPreview('Video playback is still loading. Try Save, or use native iPhone Screen Recording.',false),
      ENCODER_TIMEOUT_MS);
    video.hidden=false;
    video.src=previewUrl;
    video.load();
  }
  function startCapture(){
    if(state==='starting'||state==='recording'||state==='finalizing')return;
    clearPreview();panel.hidden=true;video.hidden=true;
    const MediaRecorderType=globalThis.MediaRecorder;
    const type=recordingMime(MediaRecorderType);
    if(type===null||typeof canvas.captureStream!=='function'){
      reportError('Canvas video recording is not available in this browser');return;
    }
    if(document.hidden||!canRecord()||canvas.width<1||canvas.height<1){
      reportError('Return to a visible, loaded 3D game before recording');return;
    }
    try{
      initialWidth=canvas.width;initialHeight=canvas.height;
      stream=canvas.captureStream(CAPTURE_FPS);
      if(!stream?.getVideoTracks()?.length)throw Error('No canvas video track available');
      recorder=new MediaRecorderType(stream,type?{mimeType:type}:undefined);
      recordedMime=recorder.mimeType||type||'video/mp4';
      chunks=[];bytes=0;requestedAt=performance.now();state='starting';
      const token=++generation;
      recorder.onstart=()=>{
        if(token!==generation||state!=='starting')return;
        const activatedAt=performance.now();
        // An encoder event can run before an overdue timer after a page stall.
        if(activatedAt-requestedAt>=ENCODER_TIMEOUT_MS){
          interrupt('Video encoder did not start');return;
        }
        clearTimeout(watchdog);watchdog=null;
        startedAt=activatedAt;state='recording';buttonState();
      };
      recorder.ondataavailable=event=>{
        if(token!==generation||(state!=='recording'&&state!=='finalizing')||!event.data?.size)return;
        if(bytes+event.data.size>MAX_CAPTURE_BYTES){
          interrupt('Clip exceeded the 24 MiB memory limit');
          return;
        }
        chunks.push(event.data);bytes+=event.data.size;
      };
      recorder.onerror=event=>{
        if(token===generation)interrupt('Video encoder error: '+String(event.error?.message||'unknown'));
      };
      recorder.onstop=()=>{
        if(token!==generation)return;
        if(state==='finalizing'&&recorder)presentClip();
        else if(state==='finalizing')return; // native duplicate Stop during bounded preparation
        else interrupt('Video encoder stopped unexpectedly');
      };
      recorder.start(1000);
      if(state==='starting')watchdog=setTimeout(()=>interrupt('Video encoder did not start'),ENCODER_TIMEOUT_MS);
      buttonState();
      tickTimer=setInterval(()=>{
        if(canvas.width!==initialWidth||canvas.height!==initialHeight){
          interrupt('Game resolution changed during recording');return;
        }
        buttonState();
      },200);
      finishTimer=setTimeout(finish,Math.max(0,requestedAt+MAX_CAPTURE_MS-performance.now()));
    }catch(error){
      generation++;
      try{if(recorder?.state==='recording')recorder.stop();}catch(_){}
      reportError('Recording could not start: '+String(error?.message||error));
    }
  }
  function dismiss(){
    if(state==='starting'||state==='recording'||state==='finalizing')interrupt('Recording canceled');
    panel.hidden=true;clearPreview();state='idle';buttonState();
  }
  button.addEventListener('click',()=>{
    if(state==='starting')interrupt('Recording canceled before the encoder started');
    else if(state==='recording')finish();
    else startCapture();
  });
  closeButton.addEventListener('click',dismiss);
  saveLink.addEventListener('click',()=>{if(!output)saveLink.removeAttribute('href');});
  shareButton.addEventListener('click',async()=>{
    if(state!=='ready'||!output||!shareReady||sharing)return;
    const clip=output;
    sharing=true;
    shareButton.disabled=true;
    try{
      const file=new File([clip],outputName,{type:recordedMime});
      if(typeof navigator.canShare==='function'&&!navigator.canShare({files:[file]})){
        info.textContent='File sharing is unavailable. Use Save Video instead.';return;
      }
      await navigator.share({files:[file],title:'Mythwrought gameplay clip'});
      if(output===clip&&shareReady)
        info.textContent='Sharing completed. The clip remains available until you close this preview.';
    }catch(error){
      if(output===clip&&shareReady&&error?.name!=='AbortError')
        info.textContent='Share failed. Use Save Video instead.';
    }finally{
      if(output===clip){
        sharing=false;
        shareButton.disabled=!shareReady;
      }
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)interrupt('Recording stopped because the game was backgrounded');
  });
  window.addEventListener('pagehide',()=>interrupt('Recording stopped when the page closed'));
  canvas.addEventListener('webglcontextlost',()=>interrupt('Graphics context was lost'));
  buttonState();
  return Object.freeze({interrupt,state:()=>state});
}
