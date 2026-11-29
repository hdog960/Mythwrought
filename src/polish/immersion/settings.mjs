// Presentation preferences only; existing host owns storage and gesture unlock.
export const IMMERSION_DEFAULTS=Object.freeze({sfxGain:.5,sfxMuted:false,ambienceGain:.5,ambienceMuted:false,particles:true,cameraMotion:false,reducedMotion:false});
const keys=Object.keys(IMMERSION_DEFAULTS);
function valid(k,v){return Object.hasOwn(IMMERSION_DEFAULTS,k)&&(typeof IMMERSION_DEFAULTS[k]==='boolean'?typeof v==='boolean':Number.isFinite(v)&&v>=0&&v<=1);}
export function normalizeImmersion(value){const next={...IMMERSION_DEFAULTS};for(const k of keys)if(valid(k,value?.[k]))next[k]=value[k];return Object.freeze(next);}
export function createImmersionSettings({bus,pool,camera,initial,systemReducedMotion=false}={}){
 if(typeof bus?.setRoute!=='function'||typeof pool?.configure!=='function'||typeof camera?.configure!=='function')throw new TypeError('existing polish consumers required');
 let state=normalizeImmersion(initial),system=systemReducedMotion===true,disposed=false;
 function motion(s){const reducedMotion=system||s.reducedMotion;pool.configure({enabled:s.particles,reducedMotion});camera.configure({enabled:s.cameraMotion,reducedMotion});}
 function applyRoute(route,s){return bus.setRoute(route,{gain:s[route+'Gain'],muted:s[route+'Muted']})===true;}
 if(!applyRoute('sfx',state)||!applyRoute('ambience',state))throw Error('audio route unavailable');
 motion(state);
 function set(k,v){
  if(disposed||!valid(k,v))return false;if(state[k]===v)return true;
  const next=Object.freeze({...state,[k]:v});
  if(k.startsWith('sfx')||k.startsWith('ambience')){
   try{if(!applyRoute(k.startsWith('sfx')?'sfx':'ambience',next))return false;}catch{return false;}
  }else motion(next);
  state=next;return true;
 }
 function setSystemReducedMotion(v){if(disposed||typeof v!=='boolean')return false;if(system!==v){system=v;motion(state);}return true;}
 function snapshot(){return Object.freeze({...state,effectiveReducedMotion:system||state.reducedMotion});}
 function dispose(){disposed=true;}
 return Object.freeze({set,setSystemReducedMotion,snapshot,dispose});
}
