// FLOATING FIX #563: exclusively mounted by the authorized V2 visual lane.
// The existing legacy renderer is lazy and mutually exclusive. No change
// to the physical chunk map, collision, save, or edit writers.
import {createVeilreachDistanceRenderer,veilreachAtlasAnchor} from './distance.mjs';
import {createSkylands,VEILREACH_SOURCE_V2} from './generation.mjs';
import {prepareVeilreachCloseBaseline} from './native-volume-close-baseline.mjs';
import {createVeilreachGameplayBridge} from './native-volume-gameplay-bridge.mjs';
import {createVeilreachProductionDraw} from './native-volume-production-draw.mjs';
import {createVeilreachViewPriority} from './native-volume-view-priority.mjs';
import {veilreachHostPhysicalOwners} from './native-volume-host.mjs';
import {createMobSourceRevision} from '../mobs/source-edit-epoch.mjs';
import {runtimeSectionForY} from '../world-height.mjs';

export function veilreachCameraRays(camera){
  const {forward,right,up,aspect,tan}=camera,rays=[];
  for(let y=0;y<12;y++)for(let x=0;x<16;x++){
    const u=(2*(x+.5)/16-1)*aspect*tan,v=(2*(y+.5)/12-1)*tan;
    const d=forward.map((n,i)=>n+right[i]*u+up[i]*v),l=Math.hypot(...d);
    rays.push(d.map(n=>n/l));
  }
  return rays;
}
const drift=(a,b)=>a&&b?Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z),Math.abs(a.feet-b.feet)):Infinity;
const same=(a,b)=>a&&b&&a.x===b.x&&a.z===b.z&&a.feet===b.feet;

export function createVeilreachFramePacer(gl,validateFrame){
  let fence=null;
  function reset(lost=false){
    if(fence&&!lost)gl.deleteSync(fence);
    fence=null;
  }
  return {
    ready(){
      if(!fence)return true;
      if(gl.isContextLost()){reset(true);return false;}
      // Wait for the prior submitted scene without blocking
      // the main thread. Continuations can advance the private atlas here.
      const status=gl.clientWaitSync(fence,0,0);
      if(status===gl.TIMEOUT_EXPIRED)return false;
      reset();
      validateFrame?.();
      return true;
    },
    submit(){
      if(fence)return true;
      if(gl.isContextLost())return false;
      fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
      if(fence)gl.flush();
      return Boolean(fence);
    },
    reset
  };
}
// Keep guard metadata limited to candidate owner tiles and their cardinal
// halo. Scan real upper edit deltas cooperatively; no fabricated occupancy.
function* editedGuard(world,rows,revision,readRevision){
  const relevant=new Set(),editedTiles=new Set();
  for(const r of rows)for(const [dx,dz] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])relevant.add((r.cx+dx)+','+(r.cz+dz));
  let scanned=0;
  for(const [key] of world.edits??[]){
    if(++scanned%256===0){if(readRevision()!==revision)return null;yield;}
    const [x,y,z]=key.split(',').map(Number);if(runtimeSectionForY(y)<=0)continue;
    const k=Math.floor(x/16)+','+Math.floor(z/16);if(relevant.has(k))editedTiles.add(k);
  }
  return readRevision()===revision?editedTiles:null;
}
export function createVeilreachMountedRenderer(gl,{
  makeLegacy=createVeilreachDistanceRenderer,makeTerrain=createSkylands,makeRevision=createMobSourceRevision,
  makeBridge=createVeilreachGameplayBridge,makeDraw=createVeilreachProductionDraw,makeBaseline=prepareVeilreachCloseBaseline,
  clock=()=>performance.now(),schedule=typeof document==='object'?fn=>setTimeout(fn,0):null,
  unschedule=id=>clearTimeout(id),hidden=()=>typeof document==='object'&&document.hidden
}={}){
  const framePacer=createVeilreachFramePacer(gl,validatePacedFrame);
  let paceFrame=false,deferredFrames=0;
  let mode=null,world=null,source=null,terrain=null,revisionReader=null,chunks=new Map(),legacy=null,bridge=null,productionDraw=null;
  let task=null,baseline=null,frame=0,lastOffer=-120,focus=null,lastError=null,prepareMs=0,drawMs=0,baselineSteps=0,baselineBuilds=0,drawnFrames=0,missingFrames=0,maskedCount=0;
  let lastDiagnostic=null,lastPublished=null;
  let retryAt=0,baselineFailures=0,lastFailure=null,backgroundTimer=null,backgroundMs=0,upstreamErrors=0,superseded=0,retargeted=false,latestCamera=null;
  const readRevision=()=>revisionReader();
  const readPhysical=()=>({world,chunks});
  const readMasked=()=>veilreachHostPhysicalOwners(world,chunks);
  function stopBackground(){if(backgroundTimer!==null)unschedule(backgroundTimer);backgroundTimer=null;}
  function cancel(){stopBackground();if(task){task.iterator.return();task=null;}}
  function stepBaseline(current,start,maxSteps){
    if(task!==current)return;
    try{
      for(let i=0;i<maxSteps&&clock()-start<4;i++){
        const step=current.iterator.next();baselineSteps++;
        if(step.done){
          task=null;stopBackground();
          if(step.value.accepted){
            baseline=step.value;baselineBuilds++;focus=null;lastOffer=-120;retargeted=false;
            retryAt=0;lastError=null;
          }else if(step.value.reason!=='stale'){
            lastError=lastFailure=step.value.reason;baselineFailures++;retryAt=clock()+250;
          }
          break;
        }
      }
    }catch(error){
      cancel();lastError=lastFailure=String(error.message??error);baselineFailures++;retryAt=clock()+250;
    }
  }
  function scheduleBaseline(current){
    if(!schedule||backgroundTimer!==null||task!==current||hidden())return;
    backgroundTimer=schedule(()=>{
      backgroundTimer=null;
      if(task!==current||hidden()||gl.isContextLost())return;
      if(readRevision()!==current.revision){cancel();return;}
      const start=clock();stepBaseline(current,start,16);backgroundMs+=clock()-start;
      if(task===current)scheduleBaseline(current);
    });
  }
  function scheduleHybrid(){
    if(!schedule||backgroundTimer!==null||task||hidden()||!bridge?.advanceBackground)return;
    const owner=bridge,revision=readRevision();
    backgroundTimer=schedule(()=>{
      backgroundTimer=null;
      if(task||bridge!==owner||hidden()||gl.isContextLost()||readRevision()!==revision)return;
      const start=clock();
      const result=owner.advanceBackground({maxSteps:16,maxMs:4});
      backgroundMs+=clock()-start;
      if(result?.reason&&!['no-volume','stale','protected'].includes(result.reason))lastError=lastFailure=result.error??result.reason;
      if(result?.pending&&!result.ready)scheduleHybrid();
    });
  }
  function invalidate(lost=false){
    cancel();legacy?.invalidate(lost);bridge?.dispose();legacy=bridge=productionDraw=null;
    framePacer.reset(lost);paceFrame=false;deferredFrames=0;
    chunks=new Map();
    if(gl.canvas?.dataset){delete gl.canvas.dataset.veilreachMounted;delete gl.canvas.dataset.veilreachMountedPriority;delete gl.canvas.dataset.veilreachMountedAttempt;delete gl.canvas.dataset.veilreachDeferredFrames;}
    lastDiagnostic=lastPublished=null;
    mode=world=source=terrain=revisionReader=baseline=focus=latestCamera=null;
    frame=0;lastOffer=-120;lastError=lastFailure=null;retryAt=baselineFailures=0;prepareMs=drawMs=backgroundMs=upstreamErrors=superseded=0;retargeted=false;baselineSteps=baselineBuilds=drawnFrames=missingFrames=maskedCount=0;
  }
  function reset(next){
    invalidate(gl.isContextLost());world=next;source=world?.upperSourceProfile;
    if(source?.sourceVersion===VEILREACH_SOURCE_V2){
      mode='native-v2';terrain=makeTerrain(source.seed,source.sourceVersion);
      revisionReader=makeRevision(world);
      bridge=makeBridge(gl,{readRevision,readPhysical});
      productionDraw=makeDraw(gl,bridge);
    }else{mode='legacy';legacy=makeLegacy(gl);}
  }
  function* build(wanted,revision){
    const selectPriority=(rows,masked,mode)=>{
      const camera=latestCamera;if(!camera)return [];
      // 8x6 subset of the existing ray grid; single ephemeral selector,
      // no second retained bank and no new physical owner authority.
      const rays=veilreachCameraRays(camera).filter((_,i)=>i%16%2===1&&Math.floor(i/16)%2===1);
      const selector=createVeilreachViewPriority(rows);
      if(mode==='middle-underside')return selector.selectSource(camera.eye,rays,masked,{terrain,focus:wanted,middleUnderside:true}).priorityOwners;
      return selector.select(camera.eye,rays,masked).priorityOwners;
    };
    const result=yield* makeBaseline({terrain,world,focus:wanted,revision,readRevision,readMasked,selectPriority,reserveConnected:()=>latestCamera?.forward?.[1]>.5});
    if(!result.accepted)return result;
    const editedTiles=yield* editedGuard(world,result.rows,revision,readRevision);
    if(!editedTiles)return {accepted:false,reason:'stale'};
    return {...result,editedTiles};
  }
  function prepare(args){
    const begin=clock();prepareMs=0;
    paceFrame=false;
    // A lost context is not a new rendering owner. Defer all factories
    // until the main pipeline has actually restored its GL context.
    if(gl.isContextLost()){if(mode)invalidate(true);return;}
    if(args.world!==world||args.world?.upperSourceProfile!==source||!mode)reset(args.world);
    if(mode!=='native-v2'){legacy.prepare(args);return;}
    chunks=args.chunks;
    if(args.caveShade>.35||gl.isContextLost()){stopBackground();return;}
    paceFrame=args.player.feet>=32;
    latestCamera=args.camera;
    frame++;const revision=readRevision(),wanted={x:args.player.x,z:args.player.z,feet:args.player.feet};
    if(task&&task.revision!==revision){cancel();retargeted=false;}
    // Supersede a badly stale in-flight anchor once per finished bank,
    // rather than repeatedly canceling during fast movement. The old
    // committed bank remains drawable for the same revision.
    if(task&&baseline?.revision===revision&&!retargeted&&drift(task.wanted,wanted)>48){
      cancel();retargeted=true;superseded++;
    }
    const nextAnchor=veilreachAtlasAnchor(baseline?.anchor,wanted,Boolean(task),null,true);
    if(!task&&clock()>=retryAt&&(!baseline||baseline.revision!==revision||!same(nextAnchor,baseline.anchor))){
      task={revision,wanted:{...wanted},iterator:build(wanted,revision)};
    }
    if(task){const current=task;stepBaseline(current,begin,8);if(task===current)scheduleBaseline(current);}
    if(baseline?.revision===revision){
      // Camera samples at bounded cadence; retain exact focus while the
      // player remains within an eight-block detail cell. No redundant
      // submissions during a stable active preparation.
      const underside=args.camera.forward[1]>.5;
      const modeChanged=focus&&focus.underside!==underside;
      if(!focus||drift(focus,wanted)>8||modeChanged)focus={...wanted,underside};
      if(modeChanged||!bridge.pendingVisuals()&&frame-lastOffer>=12||lastOffer===-120){
        const offer=bridge.offer({sourceIdentity:source,terrain,rows:baseline.rows,focus,revision,eye:args.camera.eye,rays:veilreachCameraRays(args.camera),editedTiles:baseline.editedTiles});
        lastOffer=frame;if(!offer.accepted)lastError=lastFailure=offer.reason;
      }
      const remaining=4-(clock()-begin);
      if(remaining>0){
        const result=bridge.prepare({maxSteps:16,maxMs:Math.max(.1,remaining)});
        if(result.reason&&!['gpu-fence','no-volume','protected','stale'].includes(result.reason))lastError=lastFailure=result.error??result.reason;
        else if(result.accepted)lastError=null;
      }
      if(!task&&bridge.pendingVisuals())scheduleHybrid();
    }
    prepareMs=clock()-begin;
  }
  function draw(args){
    if(mode!=='native-v2')return legacy?.draw(args)??0;
    if(args.caveShade>.35||gl.isContextLost())return 0;
    chunks=args.chunks;const begin=clock();
    const result=productionDraw({program:args.program,attributes:{atPos:args.atPos,atColor:args.atColor,atUv:args.atUv,atMat:args.atMat},
      camera:args.camera,appearance:args.appearance,deferDrawValidation:paceFrame});
    drawMs=clock()-begin;
    if(result.upstreamGlError){upstreamErrors++;lastError=lastFailure='upstream GL '+result.upstreamGlError+' before hybrid draw';}
    if(result.drawn){drawnFrames++;maskedCount=readMasked().size;}else{missingFrames++;if(result.reason)lastError=lastFailure=result.error??result.reason;}
    // Small telemetry sampled each frame, full priority outcomes only
    // every 12 frames. Never interpret box vertices as physical terrain.
    const st=bridge.stats(),gpu=st.gpu,rt=st.runtime;
    if(gl.canvas?.dataset){
      gl.canvas.dataset.veilreachMounted=JSON.stringify({mode,drawable:result.drawn,pending:Boolean(task)||bridge.pendingVisuals(),baselineBuilds,baselineSteps,anchor:baseline?.anchor,revision:baseline?.revision,owners:st.owners,volumes:rt?.last?.owners??0,meshOnlyAccepted:rt?.last?.meshOnlyAccepted??0,meshPromoted:rt?.last?.meshPromoted??0,meshPromotionVertices:rt?.last?.meshPromotionVertices??0,visibleAttempts:rt?.last?.visibleAttempts??0,requestedFocus:st.requestedFocus??null,pendingFocus:rt?.pendingFocus??null,queuedFocus:st.queuedFocus??null,hybridSteps:rt?.steps??0,hybridReady:rt?.ready??false,fenced:st.fenced??false,ordinaryAttempts:rt?.last?.ordinaryAttempts??0,visibleVolumes:result.volume?.drawn??0,maskedCount,publications:st.publications,requests:rt?.requests??0,allocatedBytes:gpu?.allocatedBytes??0,uploadedBytes:gpu?.uploadedBytes??0,triangleVertices:gpu?.triangleVertices??0,peakCpu:gpu?.peakCpu??0,viewCacheBytes:st.viewCacheBytes,sourceChecks:st.sourceCensus?.sourceChecks??0,sourceWrongFaces:st.sourceCensus?.wrongFaces??0,sourceExcluded:st.sourceCensus?.excluded??0,drawnFrames,missingFrames,prepareMs,drawMs,meshMs:result.meshMs??0,volumeMs:result.volumeMs??0,stateMs:result.stateMs??0,upstreamMs:result.upstreamMs??0,meshCulled:result.meshCulled??0,meshCulledVertices:result.meshCulledVertices??0,volumeCulled:result.volumeCulled??0,backgroundMs,superseded,upstreamErrors,lastError,lastFailure,baselineFailures,retryAt,baselinePriorityOwners:baseline?.stats?.sectionShellPriorityOwners??[],baselinePriorityAttempts:baseline?.stats?.sectionShellPriorityAttempts??0,baselinePriorityAccepted:baseline?.stats?.sectionShellPriorityAccepted??0,connectedReserveRequested:baseline?.stats?.connectedReserveRequested??0,connectedReserveBefore:baseline?.stats?.connectedReserveBefore??0,connectedReserveRemaining:baseline?.stats?.connectedReserveRemaining??0,middleUndersideRequested:baseline?.stats?.middleUndersideRequested??0,middleUndersideAccepted:baseline?.stats?.middleUndersideAccepted??0,middleUndersideErrorReduction:baseline?.stats?.middleUndersideErrorReduction??0,middleUndersideTiles:baseline?.stats?.middleUndersideTiles??[],middleUndersideCandidates:baseline?.stats?.middleUndersideCandidates??0,middleUndersideRefusals:baseline?.stats?.middleUndersideRefusals??{},middleUndersideShellRecovered:baseline?.stats?.middleUndersideShellRecovered??0,middleUndersideShellCount:baseline?.stats?.middleUndersideShellCount??0,middleUndersideShellCliffGain:baseline?.stats?.middleUndersideShellCliffGain??0});
      gl.canvas.dataset.veilreachDeferredFrames=String(deferredFrames);
      const diagnostic=rt?.lastAttempt,diagnosticKey=diagnostic?diagnostic.request+':'+diagnostic.outcome:null,publishedKey=st.publications+':'+(rt?.last?.kind??'none');
      if(lastPublished!==publishedKey||frame%12===0){gl.canvas.dataset.veilreachMountedPriority=JSON.stringify(rt?.last?.priorityOutcomes??[]);lastPublished=publishedKey;}
      if(lastDiagnostic!==diagnosticKey){gl.canvas.dataset.veilreachMountedAttempt=JSON.stringify(diagnostic??null);lastDiagnostic=diagnosticKey;}
    }
    return result.drawn?(result.meshIndexCount??0)+36*(result.volume?.drawn??0):0;
  }
  function validatePacedFrame(){
    if(gl.isContextLost())return;
    const error=gl.getError();
    if(error!==gl.NO_ERROR){
      upstreamErrors++;
      lastError=lastFailure='GL '+error+' in completed airborne scene';
    }
  }
  const pendingVisuals=()=>mode==='native-v2'?Boolean(task)||bridge.pendingVisuals():legacy?.pendingVisuals()??false;
  return Object.freeze({prepare,draw,invalidate,
    canStartFrame(){
      if(framePacer.ready())return true;
      deferredFrames++;
      return false;
    },
    finishFrame(){
      if(mode==='native-v2'){
        bridge.finishFrame();
        // Validate draw commands after the complete scene fence signals.
        // Upload and publication transactions retain their immediate checks.
        if(paceFrame&&!framePacer.submit())validatePacedFrame();
      }else legacy?.finishFrame();
    },
    pendingVisuals,
    hasVisual:key=>mode==='native-v2'?bridge.hasVisual(key):legacy?.hasVisual(key)??false});
}
