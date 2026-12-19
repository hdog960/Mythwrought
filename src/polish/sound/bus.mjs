// One host-injected context and destination; no context creation or global listeners.
// Consumers connect only to their respective input. Host owns gesture and lifecycle.
const validGain = v => Number.isFinite(v) && v >= 0 && v <= 1;
export function createSoundBus({context,destination=context?.destination}={}) {
  if (!context || !destination || typeof context.createGain !== 'function' ||
      typeof context.resume !== 'function' || typeof context.suspend !== 'function' ||
      typeof context.addEventListener !== 'function' || typeof context.removeEventListener !== 'function')
    throw new TypeError('Host audio context required');
  const nodes=[];
  try {
    for (let i=0;i<2;i++) {
      const n=context.createGain(); nodes.push(n); n.gain.value=0; n.connect(destination);
    }
  } catch (error) {
    for (const n of nodes) try { n.disconnect(); } catch {}
    throw error;
  }
  const inputs=Object.freeze({sfx:nodes[0],ambience:nodes[1]});
  const settings={sfx:{gain:.5,muted:false},ambience:{gain:.5,muted:false}};
  const listeners=new Set();
  let armed=false,disposed=false,epoch=0,pending=null;
  const active=()=>!disposed && armed && context.state==='running';
  function apply(immediate=false) {
    const now=context.currentTime;
    for (const route of ['sfx','ambience']) {
      const p=inputs[route].gain,s=settings[route];
      // Each route has a half-scale ceiling, reserving headroom for the other.
      const target=active()&&!s.muted?s.gain*.5:0;
      if (immediate) { p.cancelScheduledValues(now); p.setValueAtTime(target,now); }
      else {
        if (typeof p.cancelAndHoldAtTime==='function') p.cancelAndHoldAtTime(now);
        else { const value=p.value; p.cancelScheduledValues(now); p.setValueAtTime(value,now); }
        p.linearRampToValueAtTime(target,now+.015);
      }
    }
  }
  function notify() {
    for (const fn of [...listeners]) try { fn(active()); } catch { /* one consumer cannot block others */ }
  }
  function deactivate() { epoch++; armed=false; apply(true); notify(); }
  function stateChange() { if (!disposed && context.state!=='running') deactivate(); }
  try { context.addEventListener('statechange',stateChange); }
  catch (error) { for (const n of nodes) try { n.disconnect(); } catch {} throw error; }
  // Must be invoked synchronously from a real trusted host gesture. This flag
  // is an explicit host contract, not a replacement for browser autoplay policy.
  function unlockFromGesture(confirmed=false) {
    if (disposed || confirmed!==true || pending) return Promise.resolve(false);
    if (active()) return Promise.resolve(true);
    const ticket=++epoch;
    let resumed;
    try { resumed=context.resume(); } catch { return Promise.resolve(false); }
    pending=Promise.resolve(resumed).then(()=>{
      if (disposed || ticket!==epoch || context.state!=='running') return false;
      armed=true; apply(); notify(); return true;
    },()=>false).finally(()=>{ pending=null; });
    return pending;
  }
  function setRoute(route,{gain,muted}={}) {
    if (disposed || !Object.hasOwn(settings,route) ||
      (gain!==undefined&&!validGain(gain)) || (muted!==undefined&&typeof muted!=='boolean')) return false;
    const s=settings[route];
    if (gain!==undefined) s.gain=gain;
    if (muted!==undefined) s.muted=muted;
    apply(); return true;
  }
  function subscribe(fn) {
    if (disposed || typeof fn!=='function') return ()=>{};
    listeners.add(fn); return ()=>listeners.delete(fn);
  }
  async function suspend() {
    if (disposed) return false;
    deactivate();
    try { await context.suspend(); return true; } catch { return false; }
  }
  function dispose() {
    if (disposed) return;
    deactivate(); disposed=true;
    context.removeEventListener('statechange',stateChange);
    listeners.clear();
    for (const n of nodes) try { n.disconnect(); } catch {}
    // Never close a host-owned context.
  }
  return Object.freeze({inputs,active,unlockFromGesture,setRoute,subscribe,suspend,dispose});
}
