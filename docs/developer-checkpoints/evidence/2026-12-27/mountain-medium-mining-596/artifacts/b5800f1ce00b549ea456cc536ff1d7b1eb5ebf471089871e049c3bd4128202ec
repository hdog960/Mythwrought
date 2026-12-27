// Isolated one-shot consumer of the injected shared audio bus.
import {createSoundBank,SFX_PEAK,SFX_MAX_BYTES} from './bank.mjs';
import {createSoundEvent} from './events.mjs';
export const MAX_VOICES=12;
const priorities=Object.freeze({footstep:1,interaction:2,break:3,place:3,denied:4});
const FADE=.008, MAX_LATE=.05, MAX_IDS=2048, RANGE=24;
const safe=fn=>{try {fn();} catch {}};
const xyz=p=>Array.isArray(p)&&p.length===3&&[0,1,2].every(i=>Number.isFinite(p[i]));
export function createOneShotMixer({context,bus,bank=createSoundBank()}={}) {
  if (!context||!bus?.inputs?.sfx||typeof bus.active!=='function'||typeof bus.subscribe!=='function')
    throw new TypeError('Injected context and SFX bus required');
  const buffers=new Map(), voices=new Set(), seen=new Set();
  let bytes=0,disposed=false,serial=0;
  // Cache once, never allocate AudioBuffers on event/frame paths. PCM remains retained by the bank selector.
  for (const cue of bank.entries()) {
    if (buffers.has(cue.key)||!(cue.pcm instanceof Float32Array)||!cue.pcm.length||
      cue.pcm.some(v=>!Number.isFinite(v)||Math.abs(v)>SFX_PEAK+1e-6)) throw new TypeError('Invalid cue');
    bytes+=cue.pcm.byteLength;
    if (bytes>SFX_MAX_BYTES||buffers.size>=51) throw new RangeError('SFX buffer budget exceeded');
    const b=context.createBuffer(1,cue.pcm.length,cue.sampleRate);
    b.getChannelData(0).set(cue.pcm); buffers.set(cue.key,b);
  }
  // Account for retained PCM separately from cached Web Audio buffers.
  let select=bank.select; bank=null;
  const active=()=>!disposed&&context.state==='running'&&bus.active();
  function unlink(v) {
    voices.delete(v); v.source.onended=null;
    safe(()=>v.source.disconnect()); safe(()=>v.gain.disconnect());
  }
  function clear() {
    for (const v of voices) {v.pending=null; unlink(v); safe(()=>v.source.stop());}
  }
  function start(job) {
    if (!active()||voices.size>=MAX_VOICES) return false;
    let source,gain,v;
    try {
      const now=context.currentTime;
      source=context.createBufferSource(); gain=context.createGain();
      source.buffer=job.buffer; source.connect(gain); gain.connect(bus.inputs.sfx);
      const g=gain.gain, duration=job.buffer.duration;
      g.setValueAtTime(0,now); g.linearRampToValueAtTime(job.gain,now+Math.min(FADE,duration/3));
      g.setValueAtTime(job.gain,now+duration-Math.min(FADE,duration/3));
      g.linearRampToValueAtTime(0,now+duration);
      v={source,gain,priority:job.priority,serial:serial++,level:job.gain,end:now+duration,pending:null};
      source.onended=()=>{
        if (!voices.has(v)) return;
        const next=v.pending; unlink(v);
        if (next&&active()&&context.currentTime-next.at<=MAX_LATE) start(next);
      };
      voices.add(v); source.start(now); return true;
    } catch {
      if (v) unlink(v);
      else {if(source) safe(()=>source.disconnect()); if(gain) safe(()=>gain.disconnect());}
      if(source) safe(()=>source.stop()); return false;
    }
  }
  function play(event,listener) {
    if (disposed||!event||event.version!==1||!xyz(event.at)||!xyz(listener)) return 'invalid';
    const e=createSoundEvent({...event,confirmed:true});
    if (!e||!Object.hasOwn(priorities,e.kind)) return 'invalid';
    if (seen.has(e.id)) return 'duplicate';
    seen.add(e.id); if(seen.size>MAX_IDS) seen.delete(seen.values().next().value);
    if (!active()) return 'inactive';
    const d=Math.hypot(...e.at.map((v,i)=>v-listener[i]));
    if (d>=RANGE) return 'distant';
    const cue=select(e),buffer=cue&&buffers.get(cue.key);
    if (!buffer) return 'invalid';
    const job={buffer,priority:priorities[e.kind],gain:.14*(1-d/RANGE)**2,at:context.currentTime};
    if (voices.size<MAX_VOICES) return start(job)?'played':'failed';
    // Only a strictly higher priority event may retire a voice. No extra source
    // exists until its victim ends. Pending replacements are at most one per slot.
    let victim;
    for (const v of voices) if (!v.pending&&v.priority<job.priority&&
      (!victim||v.priority<victim.priority||(v.priority===victim.priority&&v.serial<victim.serial))) victim=v;
    if (!victim) return 'capacity';
    const now=context.currentTime,p=victim.gain.gain,end=Math.min(victim.end,now+FADE);
    try {
      if (typeof p.cancelAndHoldAtTime==='function') p.cancelAndHoldAtTime(now);
      else {const current=p.value; p.cancelScheduledValues(now); p.setValueAtTime(current,now);}
      p.linearRampToValueAtTime(0,end); victim.pending=job; victim.source.stop(end); return 'replacing';
    } catch {victim.pending=null; unlink(victim); safe(()=>victim.source.stop()); return 'failed';}
  }
  const unsubscribe=bus.subscribe(on=>{if(!on) clear();});
  function dispose() {if(disposed)return;disposed=true;safe(unsubscribe);clear();buffers.clear();seen.clear();select=null;}
  return Object.freeze({play,dispose,stats:()=>Object.freeze({voices:voices.size,pending:[...voices].filter(v=>v.pending).length,buffers:buffers.size,bufferBytes:disposed?0:bytes,remembered:seen.size})});
}
