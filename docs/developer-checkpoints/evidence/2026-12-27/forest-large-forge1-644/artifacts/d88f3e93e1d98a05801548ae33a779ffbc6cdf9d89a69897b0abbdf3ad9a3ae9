// Qualification-only observer; never advances game time or approves a result.
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
export const PERFORMANCE_STALL_POLICY=Object.freeze({windowMs:8000,intervalMs:1000,minSamples:5,consecutiveWindows:2,maxWindows:4,slowSimulationRatio:.10,slowFramesPerSecond:2,slowMedianGapMs:500,sampleTimeoutMs:3000});
const finite=n=>Number.isFinite(n)&&n>=0;
const median=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:null;};
// Samples come only from an already mounted exact source in a genuine service wait.
export function classifyPerformanceWindow(samples,policy=PERFORMANCE_STALL_POLICY){
 const list=[...samples],first=list[0],last=list.at(-1);
 const unknown=reason=>({state:'unknown',reason});
 if(list.length<policy.minSamples||!first||!last)return unknown('too-few-observations');
 if(list.some(s=>s.ready===false||s.expectedActive===false||s.paused===true||s.visibility==='hidden'))return {state:'paused-or-not-ready',reason:'deliberate or observed inactivity; no clock inference'};
 if(list.some(s=>s.ready!==true||s.expectedActive!==true||s.visibility!=='visible'||s.paused!==false||!finite(s.wallMs)||!finite(s.browserMs)||!finite(s.timeOrigin)||!finite(s.elapsed)||!finite(s.renderedFrames)||!finite(s.pauseEpoch)))return unknown('missing-authoritative-clock-or-pause-data');
 if(list.some(s=>s.timeOrigin!==first.timeOrigin||s.pauseEpoch!==first.pauseEpoch))return {state:'paused-or-not-ready',reason:'navigation or pause changed during window'};
 if(list.some((s,i)=>i&&(s.wallMs<=list[i-1].wallMs||s.browserMs<list[i-1].browserMs||s.elapsed<list[i-1].elapsed||s.renderedFrames<list[i-1].renderedFrames)))return unknown('clock-reset-or-nonmonotonic');
 const wallMs=last.wallMs-first.wallMs,browserMs=last.browserMs-first.browserMs;
 if(wallMs<policy.windowMs||browserMs<policy.windowMs*.85||Math.abs(browserMs-wallMs)>Math.max(1500,wallMs*.20))return unknown('incomplete-window-or-observer-clock-drift');
 const elapsed=last.elapsed-first.elapsed,frames=last.renderedFrames-first.renderedFrames,simulationRatio=elapsed/(wallMs/1000),fps=frames/(wallMs/1000);
 const observedGaps=list.slice(1).flatMap(s=>Array.isArray(s.rafGapsMs)?s.rafGapsMs.filter(finite):[]),medianGapMs=median(observedGaps);
 const slowFrames=fps<policy.slowFramesPerSecond||(medianGapMs!==null&&medianGapMs>=policy.slowMedianGapMs),slowClock=simulationRatio<policy.slowSimulationRatio;
 const summary={wallMs,browserMs,elapsed,frames,simulationRatio,fps,medianGapMs,samples:list.length,firstWorker:first.worker??null,lastWorker:last.worker??null};
 return {state:slowClock&&slowFrames?'severe-render-simulation-slowdown':slowClock?'clock-anomaly-without-frame-evidence':'not-severe',...summary};
}
export function createPerformanceStallDetector(policy=PERFORMANCE_STALL_POLICY){let count=0,previousEnd=null,epoch=null;const windows=[];return {observe(samples){const w=classifyPerformanceWindow(samples,policy),first=samples[0],last=samples.at(-1),nextEpoch=first&&`${first.timeOrigin}:${first.pauseEpoch}`;
 if(previousEnd===null||epoch!==nextEpoch||!first||first.wallMs<previousEnd||first.wallMs-previousEnd>policy.intervalMs*2)count=0;
 if(w.state==='severe-render-simulation-slowdown')count++;else count=0;
 previousEnd=last?.wallMs??null;epoch=nextEpoch??null;windows.push(w);return {...w,consecutiveSevere:count,alert:count>=policy.consecutiveWindows};},report(){return [...windows];}};}
// This function is serialized into the qualification page by Playwright. It reads the
// game's own stock clock and the DOM pause state. Its RAF observer samples only; it
// never invokes movement, trade, fixture or clock mutation.
export function readPrestigePerformancePage({occupation,site,expectedActive,install=false,remove=false}){
 const key='__prestigeQualificationPerfObserverV1';let watch=globalThis[key];
 if(remove){watch?.dispose();delete globalThis[key];return null;}
 const help=document.getElementById('help'),exploration=document.getElementById('explorationOverlay'),canvas=document.getElementById('scene');
 if(install&&!watch){let id=0,epoch=0,last=null,gaps=[],contextLost=false;const bump=()=>{epoch++;last=null;gaps=[];};const onFrame=now=>{if(last!==null&&gaps.length<1024)gaps.push(now-last);last=now;id=requestAnimationFrame(onFrame);};
 const mutation=new MutationObserver(bump);if(help)mutation.observe(help,{attributes:true,attributeFilter:['hidden']});if(exploration)mutation.observe(exploration,{attributes:true,attributeFilter:['hidden']});document.addEventListener('visibilitychange',bump);const lost=()=>{contextLost=true;bump();},restored=()=>{contextLost=false;bump();};canvas?.addEventListener('webglcontextlost',lost);canvas?.addEventListener('webglcontextrestored',restored);id=requestAnimationFrame(onFrame);
 watch={read(){const r={pauseEpoch:epoch,rafGapsMs:gaps,contextLost};gaps=[];return r;},dispose(){cancelAnimationFrame(id);mutation.disconnect();document.removeEventListener('visibilitychange',bump);canvas?.removeEventListener('webglcontextlost',lost);canvas?.removeEventListener('webglcontextrestored',restored);}};globalThis[key]=watch;
 }
 const game=globalThis.__mythwroughtTest, mob=game?.mobStatus?.(),worker=game?.ordinaryVillageWorkday?.(occupation,site),venue=game?.ordinaryVillageAcceptance?.(site);
 const observed=watch?.read()??{};const paused=!help||!exploration||!watch||!canvas?null:(document.hidden||!help.hidden||!exploration.hidden||observed.contextLost===true);
 return {epochMs:Date.now(),browserMs:performance.now(),timeOrigin:performance.timeOrigin,visibility:document.visibilityState,focused:document.hasFocus(),ready:Boolean(game&&mob&&worker&&venue&&canvas&&canvas.dataset.skyDrawn==='true'),expectedActive,paused,...observed,elapsed:mob?.elapsed??null,renderedFrames:canvas?.dataset.renderedFrames==null?null:Number(canvas.dataset.renderedFrames),health:mob?.health??null,worker:worker?{id:worker.id,intent:worker.intent,cycle:worker.completedCycles,position:worker.actor?.position??null,tradeAvailable:venue?.tradeAvailable??null}:null};
}
// Run alongside an already-required stock service wait; it adds no mandatory idle delay.
// An alert is diagnostic only. It never relaxes/stubs health, duty, trade, Save or custody.
export function startPrestigePerformanceWatch({page,occupation,site,phase,expectedActive=()=>true,onAlert=()=>{},renderer={},policy=PERFORMANCE_STALL_POLICY}){
 assert(['warm','cold'].includes(phase)&&typeof site==='string'&&typeof occupation==='string');assert(typeof expectedActive==='function'&&typeof onAlert==='function');const controller=new AbortController(),detector=createPerformanceStallDetector(policy),samples=[],alerts=[],errors=[];let window=[],done=false;
 const running=(async()=>{try{while(!controller.signal.aborted&&detector.report().length<policy.maxWindows){let timer;const active=expectedActive()===true;try{const raw=await Promise.race([page.evaluate(readPrestigePerformancePage,{occupation,site,expectedActive:active,install:samples.length===0}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('observation timeout')),policy.sampleTimeoutMs);})]);if(controller.signal.aborted)break;const s={...raw,wallMs:performance.now()};samples.push(s);window.push(s);if(s.wallMs-window[0].wallMs>=policy.windowMs){const w=detector.observe(window);window=[s];if(w.alert&&!alerts.length){const alert={schema:'mythwrought.prestige-performance-stall-alert.v1',phase,site,occupation,observedAtUTC:new Date(s.epochMs).toISOString(),diagnosticOnly:true,admissionAuthority:false,renderer,window:w};alerts.push(alert);try{await Promise.race([Promise.resolve().then(()=>onAlert(alert)),sleep(policy.sampleTimeoutMs).then(()=>{throw Error("alert delivery timeout");})]);}catch(e){errors.push(String(e));}}}}catch(e){errors.push(String(e));break;}finally{clearTimeout(timer);}await sleep(policy.intervalMs,undefined,{signal:controller.signal});}}catch(e){if(e.name!=='AbortError')errors.push(String(e));}finally{done=true;}})();
 return {async stop(){controller.abort();await running;let timer;try{await Promise.race([page.evaluate(readPrestigePerformancePage,{occupation,site,remove:true}),new Promise(resolve=>{timer=setTimeout(resolve,policy.sampleTimeoutMs);})]);}catch{}finally{clearTimeout(timer);}return {schema:'mythwrought.prestige-performance-watch.v1',phase,site,occupation,renderer,diagnosticOnly:true,admissionAuthority:false,policy,samples,windows:detector.report(),alerts,errors,finished:done};}};
}
// Existing stock wait remains authoritative and keeps its exact timeout and
// rejection. Diagnostic sink failures do not turn a failed wait into a pass.
export async function observePrestigeServiceWait(options,stockWait){
 assert(typeof stockWait==='function');const {writeDiagnostic=()=>{},onDiagnosticError=()=>{},...config}=options;const watch=startPrestigePerformanceWatch(config);
 try{return await stockWait();}finally{try{const diagnostic=await watch.stop();await writeDiagnostic(diagnostic);}catch(error){try{onDiagnosticError(error);}catch{}}}
}