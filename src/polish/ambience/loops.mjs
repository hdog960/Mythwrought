// Deterministic, seamless procedural PCM; no external audio assets.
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
// Crossfade no more than two loop voices. Bus owns routing, gesture and lifecycle.
export function createAmbience({context,bus}={}){
 if(!context||typeof context.createBuffer!=='function'||typeof context.createBufferSource!=='function'||typeof context.createGain!=='function'||!bus?.inputs?.ambience||typeof bus.active!=='function'||typeof bus.subscribe!=='function')throw new TypeError('host bus required');
 const cache=new Map();let voices=[],disposed=false,epoch;
 function stop(v){try{v.source.stop();}catch{}try{v.source.disconnect();}catch{}try{v.gain.disconnect();}catch{}}
 function clear(){for(const v of voices)stop(v);voices=[];}
 const unsubscribe=bus.subscribe(active=>{if(!active)clear();});
 function update(observation,dt){
  if(disposed)return false;
  const target=environmentFor(observation);
  if(!bus.active()||!target||!Number.isFinite(dt)||dt<0||dt>.25||observation.epoch===undefined){clear();return false;}
  if(epoch!==observation.epoch){clear();epoch=observation.epoch;}
  let voice=voices.find(v=>v.kind===target.kind);
  if(!voice){if(voices.length===2){voices.sort((a,b)=>a.level-b.level);stop(voices.shift());}let source,gain;try{let buffer=cache.get(target.kind);if(!buffer){const pcm=buildAmbienceLoop(target.kind,22050);buffer=context.createBuffer(1,pcm.length,22050);buffer.getChannelData(0).set(pcm);cache.set(target.kind,buffer);}source=context.createBufferSource();gain=context.createGain();gain.gain.value=0;source.buffer=buffer;source.loop=true;source.connect(gain);gain.connect(bus.inputs.ambience);source.start();voice={kind:target.kind,source,gain,level:0};voices.push(voice);}catch{if(source)try{source.stop();source.disconnect();}catch{}if(gain)try{gain.disconnect();}catch{}clear();return false;}}
  const a=-Math.expm1(-dt*2);for(const v of voices){const goal=v===voice ? .65+.25*target.daylight : 0;v.level+=(goal-v.level)*a;v.gain.gain.value=v.level;}
  voices=voices.filter(v=>{if(v!==voice&&v.level<.001){stop(v);return false;}return true;});return true;
 }
 function dispose(){if(disposed)return;disposed=true;unsubscribe();clear();cache.clear();}
 return Object.freeze({update,clear,dispose,voiceCount:()=>voices.length,cachedCount:()=>cache.size});
}
