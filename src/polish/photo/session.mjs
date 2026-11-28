// Isolated photo mode. Host owns camera, controls, HUD and recorder arbitration.
export const PHOTO_LIMITS=Object.freeze({minFov:50,maxFov:90,maxPixels:4000000,maxBytes:16*1024*1024,timeoutMs:5000});
const MIME=new Set(['image/png','image/jpeg','image/webp']);
export function createPhotoSession({host,urls,clock=globalThis,limits={}}={}){
  const cap={...PHOTO_LIMITS,...limits};
  for(const k of ['maxPixels','maxBytes','timeoutMs'])if(!Number.isSafeInteger(cap[k])||cap[k]<1||cap[k]>PHOTO_LIMITS[k])throw RangeError('Invalid photo budget');
  if(!Number.isFinite(cap.minFov)||!Number.isFinite(cap.maxFov)||cap.minFov<50||cap.maxFov>90||cap.minFov>cap.maxFov)throw RangeError('Invalid FOV range');
  if(typeof host?.acquire!=='function'||typeof host?.afterDraw!=='function'||typeof urls?.createObjectURL!=='function'||typeof urls?.revokeObjectURL!=='function')throw TypeError('Photo host missing');
  let state='idle',lease=null,preview=null,task=null,encoder=null,error=null,disposed=false,fov=null;
  function clearPreview(){const old=preview;preview=null;if(old)urls.revokeObjectURL(old.url);}
  function stopTask(){const old=task;task=null;if(!old)return;try{clock.clearTimeout(old.timer);}finally{old.cancel?.();}}
  function exit(reason=null){
    const old=lease;lease=null;state=disposed?'disposed':'idle';fov=null;error=reason;
    // Invalidate asynchronous callbacks before releasing any host resources.
    for(const fn of [stopTask,clearPreview,()=>old?.release()])try{fn();}catch(e){error=error??String(e?.message??e);}
  }
  function enter(){
    if(disposed||state!=='idle')return false;
    error=null;state='entering';
    try{
      // acquire is atomic: returns null on denial; release restores exact host snapshot.
      lease=host.acquire();
      if(!lease){state='idle';return false;}
      if(typeof lease.release!=='function'||typeof lease.setFov!=='function'||!Number.isFinite(lease.originalFov))throw Error('Invalid photo lease');
      fov=lease.originalFov;state='active';return true;
    }catch(e){exit(String(e?.message??e));return false;}
  }
  function setFov(value){
    if(!['active','ready'].includes(state)||!Number.isFinite(value))return false;
    const next=Math.min(cap.maxFov,Math.max(cap.minFov,value));
    try{if(lease.setFov(next)!==true)throw Error('FOV rejected');fov=next;return true;}catch(e){exit(String(e?.message??e));return false;}
  }
  function capture(mime='image/png'){
    if(!['active','ready'].includes(state)||encoder||!MIME.has(mime))return false;
    const current={timer:null,cancel:null};task=current;state='capturing';
    const live=()=>task===current&&state==='capturing';
    const fail=reason=>{if(live())exit(reason);};
    try{
      clearPreview();
      current.timer=clock.setTimeout(()=>fail('Photo capture timed out'),cap.timeoutMs);
      const cancel=host.afterDraw(canvas=>{
        if(!live()||encoder)return;
        try{
          const {width,height}=canvas??{};
          if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>Math.floor(cap.maxPixels/height)||typeof canvas.toBlob!=='function')throw Error('Invalid or oversized photo frame');
          encoder=current;
          canvas.toBlob(blob=>{
            if(encoder!==current)return;
            encoder=null;if(!live())return;
            try{
              if(canvas.width!==width||canvas.height!==height)throw Error('Photo frame resized');
              if(!blob||!MIME.has(blob.type)||!Number.isSafeInteger(blob.size)||blob.size<1||blob.size>cap.maxBytes)throw Error('Invalid or oversized photo output');
              const url=urls.createObjectURL(blob);
              preview=Object.freeze({blob,url,width,height,mime:blob.type});
              stopTask();state='ready';
            }catch(e){if(state==='capturing')exit(String(e?.message??e));}
          },mime);
        }catch(e){if(encoder===current)encoder=null;fail(String(e?.message??e));}
      });
      if(typeof cancel!=='function')throw Error('Host did not supply draw cancellation');
      if(live())current.cancel=cancel;else cancel();
      return live()||state==='ready';
    }catch(e){if(live()||state==='ready')exit(String(e?.message??e));return false;}
  }
  function dispose(){disposed=true;exit();}
  function snapshot(){return Object.freeze({state,fov,preview,error,encoding:encoder!==null});}
  return Object.freeze({enter,setFov,capture,exit,interrupt:exit,dispose,snapshot});
}
