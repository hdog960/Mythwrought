// Deterministic, seamless procedural PCM; no external audio assets.
import {buildCue,cueFor,CUE_NAMES} from './cues.mjs';
const profiles=Object.freeze({forest:[.035,.09,47],desert:[.075,.12,71],snow:[.023,.065,31],mountain:[.09,.14,89],cave:[.018,.045,19],plains:[.04,.08,43]});
export const ENVIRONMENTS=Object.freeze(Object.keys(profiles));
export function environmentFor(observation){
 if(observation?.loaded!==true||typeof observation.underground!=='boolean'||!Number.isFinite(observation.daylight)||observation.daylight<0||observation.daylight>1)return null;
 const biome=observation.biome==='enchanted'?'forest':observation.biome;
 if(observation.underground)return {kind:'cave',daylight:observation.daylight};
 if(!Object.hasOwn(profiles,biome))return null;
 return {kind:biome,daylight:observation.daylight};
}
export function buildAmbienceLoop(kind,sampleRate=22050){
 if(!Object.hasOwn(profiles,kind)||!Number.isInteger(sampleRate)||sampleRate<8000||sampleRate>48000)throw new TypeError('invalid ambience loop');
 const [low,high,base]=profiles[kind],n=sampleRate*4,out=new Float32Array(n),tau=2*Math.PI;
 let seed=base;const noise=new Float32Array(n);for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise[i]=seed/2147483648-1;}
 // Integer cycles over four seconds give a periodic boundary, including the envelope.
 for(let i=0;i<n;i++){const t=i/n;const swell=.7+.3*Math.sin(tau*3*t);let airy=0;for(let k=0;k<12;k++)airy+=noise[(i+k)%n]/12;out[i]=swell*(low*Math.sin(tau*base*8*t)+high*airy);}
 return out;
}
// At most two continuous and one occasional voice, on the existing bus only.
export function createAmbience({context,bus}={}){
 if(!context||typeof context.createBuffer!=='function'||typeof context.createBufferSource!=='function'||typeof context.createGain!=='function'||!bus?.inputs?.ambience||typeof bus.active!=='function'||typeof bus.subscribe!=='function')throw new TypeError('host bus required');
 const cache=new Map(),cueCache=new Map();let voices=[],occasional=null,disposed=false,epoch,environment=null,nextCue=Infinity;
 function stop(v){if(!v)return;v.source.onended=null;try{v.source.stop();}catch{}try{v.source.disconnect();}catch{}try{v.gain.disconnect();}catch{}}
 function clear(){for(const v of voices)stop(v);voices=[];stop(occasional);occasional=null;environment=null;nextCue=Infinity;}
 const unsubscribe=bus.subscribe(active=>{if(!active)clear();});
 function bufferFor(kind,cue=false){const store=cue?cueCache:cache;let b=store.get(kind);if(!b){const pcm=cue?buildCue(kind):buildAmbienceLoop(kind,22050);b=context.createBuffer(1,pcm.length,22050);b.getChannelData(0).set(pcm);store.set(kind,b);}return b;}
 // Host can call once per selected kind outside the render loop.
 function prepare(kind){if(disposed)return false;try{if(ENVIRONMENTS.includes(kind))bufferFor(kind);else if(CUE_NAMES.includes(kind))bufferFor(kind,true);else return false;return true;}catch{return false;}}
 function createVoice(kind,loop,now){let source,gain;try{const buffer=bufferFor(kind,!loop);source=context.createBufferSource();gain=context.createGain();gain.gain.value=loop?0:.42;source.buffer=buffer;source.loop=loop;source.connect(gain);gain.connect(bus.inputs.ambience);const v={kind,source,gain,from:0,target:0,start:now,end:now};source.start();return v;}catch{if(source)try{source.stop();source.disconnect();}catch{}if(gain)try{gain.disconnect();}catch{}return null;}}
 const level=(v,now)=>v.end<=v.start?v.target:v.from+(v.target-v.from)*Math.max(0,Math.min(1,(now-v.start)/(v.end-v.start)));
 function fade(v,target,now){if(Math.abs(v.target-target)<.001)return;const p=v.gain.gain,from=level(v,now);p.cancelScheduledValues(now);p.setValueAtTime(from,now);p.linearRampToValueAtTime(target,now+.24);v.from=from;v.target=target;v.start=now;v.end=now+.24;}
 function update(observation,dt){
  if(disposed)return false;
  const target=environmentFor(observation),now=context.currentTime;
  if(!bus.active()||!target||!Number.isFinite(now)||now<0||!Number.isFinite(dt)||dt<0||dt>.25||observation.epoch===undefined){clear();return false;}
  if(epoch!==observation.epoch){clear();epoch=observation.epoch;}
  if(environment!==target.kind){environment=target.kind;nextCue=now+6;}
  try{
   // Never evict an audible loop. Third environment waits for an existing fade to settle.
   voices=voices.filter(v=>{if(v.kind!==target.kind&&v.target===0&&now>=v.end){stop(v);return false;}return true;});
   let voice=voices.find(v=>v.kind===target.kind);
   if(!voice&&voices.length<2){voice=createVoice(target.kind,true,now);if(!voice){clear();return false;}voices.push(voice);}
   const survivor=voice??voices.find(v=>v.target>0)??voices.reduce((a,b)=>level(a,now)>=level(b,now)?a:b);
   for(const v of voices)fade(v,v===survivor ? .65+.25*target.daylight : 0,now);
   if(now>=nextCue){nextCue=now+9;if(!occasional&&voice&&voice===survivor){const name=cueFor(target.kind,target.daylight);if(name){const v=createVoice(name,false,now);if(v){occasional=v;v.source.onended=()=>{if(occasional===v){stop(v);occasional=null;}};}}}}
   return true;
  }catch{clear();return false;}
 }
 function dispose(){if(disposed)return;disposed=true;unsubscribe();clear();cache.clear();cueCache.clear();}
 return Object.freeze({update,prepare,clear,dispose,voiceCount:()=>voices.length,occasionalCount:()=>Number(Boolean(occasional)),cachedCount:()=>cache.size});
}
