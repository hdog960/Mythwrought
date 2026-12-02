// Browser-owned isolated GPU surface; no shared renderer or authority issuance.
import {createSectionGpuProbe} from './aw-section-gpu-probe.mjs';
import {createUndergroundGpuLease} from './aw-underground-gpu-lease.mjs';
import {createUndergroundGpuFrame} from './aw-underground-gpu-frame.mjs';
import {createUndergroundFrameSelection} from './aw-underground-frame-selection-axis.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function mountUndergroundReadOnlyRuntime({reader,identity,readStamp,verifyCurrent,isSolid}={}){
 if(typeof document==='undefined'||!reader||typeof reader.close!=='function'||typeof reader.stats!=='function'||!identity||identity.readOnly!==true||identity.writeAuthorized!==false||typeof readStamp!=='function'||typeof verifyCurrent!=='function'||typeof isSolid!=='function')throw Error('runtime boundary');
 const expected=Object.freeze({sourceCommit:identity.sourceCommit,siteId:identity.siteId,revision:identity.revision,seed:identity.seed,readOnly:true,writeAuthorized:false});
 const a=reader.authority;if(!a||a.readOnly!==true||a.writeAuthorized!==false||a.sourceCommit!==expected.sourceCommit||!same(a.identity,{siteId:expected.siteId,revision:expected.revision,seed:expected.seed}))throw Error('runtime source identity');
 const stamp=readStamp();if(!stamp||!same(stamp.identity,expected)||!Number.isSafeInteger(stamp.frameRevision)||stamp.frameRevision<0||verifyCurrent(expected,stamp)!==true)throw Error('runtime owner denied');
 const canvas=document.createElement('canvas');canvas.width=canvas.height=8;
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:true,premultipliedAlpha:false,depth:true,preserveDrawingBuffer:true});if(!gl)throw Error('runtime WebGL2 unavailable');
 let probe,selection,closed=false,disposed=false,release=null,losses=0,draws=0,uploads=0,peakBytes=0;
 const close=()=>{closed=true;if(!release)release=Promise.resolve().then(()=>selection?selection.close():reader.close()).finally(dispose);return release;};
 function dispose(){if(disposed)return;disposed=true;canvas.removeEventListener('webglcontextlost',lost);if(probe){const s=probe.stats();draws=s.draws;uploads=s.uploads;peakBytes=s.peakBytes;probe.close();}if(!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();}
 function lost(e){e.preventDefault();losses++;void close().catch(()=>{});}
 function verify(id,st){return !closed&&!gl.isContextLost()&&same(id,expected)&&verifyCurrent(expected,st)===true;}
 try{
  canvas.addEventListener('webglcontextlost',lost);probe=createSectionGpuProbe(gl);
  const backend={async batch(data,views){if(closed||gl.isContextLost())throw Error('runtime context closed');probe.upload(data);return views.map(v=>{if(closed||gl.isContextLost())throw Error('runtime context closed');return probe.draw(v);});},close:dispose};
  const lease=createUndergroundGpuLease({reader,backend,expected:a,isSolid,verifyCurrent:current=>same(current,a)&&verify(expected,readStamp())});
  const frame=createUndergroundGpuFrame({lease,expected,readFrame:readStamp,verifyCurrent:verify});
  selection=createUndergroundFrameSelection({frame,reader,identity:expected,readStamp,verifyCurrent:verify,isSolid});
 }catch(e){reader.close();dispose();throw e;}
 async function invoke(method,...args){if(closed||gl.isContextLost()){await close();throw Error('runtime closed');}try{return await selection[method](...args);}catch(e){if(selection.stats().closed||gl.isContextLost())await close();throw e;}}
 return Object.freeze({render:requests=>invoke('render',requests),pick:(...args)=>invoke('pick',...args),close,stats:()=>Object.freeze({closed,disposed,losses,draws:disposed?draws:probe.stats().draws,uploads:disposed?uploads:probe.stats().uploads,peakBytes:disposed?peakBytes:probe.stats().peakBytes,writeAuthorized:false})});
}
