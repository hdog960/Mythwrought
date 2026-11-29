import {createParticlePool} from '../particle/pool.mjs';
import {createParticleObservations} from '../particle/observations.mjs';
import {createParticleRenderer} from '../particle/renderer.mjs';
import {createSoundBus} from '../sound/bus.mjs';
import {createOneShotMixer} from '../sound/mixer.mjs';
import {createMaterialResolver} from '../sound/bank.mjs';
import {soundFromEdit} from '../sound/events.mjs';
import {createCameraEffects} from '../camera/effects.mjs';
import {createImmersionSettings} from '../immersion/settings.mjs';
import {installImmersionPanel} from '../immersion/panel.mjs';

// One lifetime per existing game host. No save, inventory, world or movement writes.
export function mountLivingPolish({gl,blockNames,gestureTarget,settingsContainer,mediaQuery,canUnlock,contextFactory}={}){
 if(!gl||typeof gestureTarget?.addEventListener!=='function'||typeof gestureTarget?.removeEventListener!=='function'||typeof contextFactory!=='function'||typeof canUnlock!=='function')throw new TypeError('polish host required');
 const pool=createParticlePool(),materialForBlock=createMaterialResolver(blockNames);
 const observations=createParticleObservations({pool,materialForBlock});
 const renderer=createParticleRenderer(gl,pool),camera=createCameraEffects();
 let context=null,bus=null,mixer=null,attempted=false,disposed=false,active=false,epoch,serial=0;
 const routes={sfx:{gain:.5,muted:false},ambience:{gain:.5,muted:false}};
 const routeProxy={setRoute(route,next){if(!Object.hasOwn(routes,route))return false;if(bus&&!bus.setRoute(route,next))return false;routes[route]={...next};return true;}};
 const settings=createImmersionSettings({bus:routeProxy,pool,camera,systemReducedMotion:mediaQuery?.matches===true});
 const panel=settingsContainer?installImmersionPanel({container:settingsContainer,controller:settings,mediaQuery}):null;
 function gesture(e){
  if(disposed||e?.isTrusted!==true||!canUnlock())return;
  if(!attempted){attempted=true;try{
    context=contextFactory();if(!context)return;
    bus=createSoundBus({context});for(const k of Object.keys(routes))bus.setRoute(k,routes[k]);
    mixer=createOneShotMixer({context,bus});
   }catch{try{bus?.dispose();}catch{}bus=null;mixer=null;try{void context?.close?.().catch(()=>{});}catch{}context=null;}}
  if(bus)void bus.unlockFromGesture(true).catch(()=>{});
 }
 gestureTarget.addEventListener('pointerdown',gesture,{capture:true,passive:true});
 gestureTarget.addEventListener('keydown',gesture,{capture:true});
 function begin(frame){
  if(disposed)return false;const changed=epoch!==frame?.epoch;
  if(changed||frame?.active!==true){active=false;pool.clear();}
  epoch=frame?.epoch;active=observations.begin(frame);
  if(active)pool.step(frame.dt);return active;
 }
 function edit({epoch:token,result,persisted,listener}={}){
  if(disposed||!active||token!==epoch||persisted!==true||result?.requiresRecovery)return 0;
  const id='polish:'+String(++serial);
  const sound=soundFromEdit({id,result,materialForBlock});
  if(sound&&mixer)mixer.play(sound,listener);
  return observations.edit({epoch:token,id,result,persisted});
 }
 function draw(view){return !disposed&&active?renderer.draw(view):0;}
 function pause(){active=false;observations.begin({active:false});camera.reset();if(bus)void bus.suspend().catch(()=>{});}
 function contextLost(){pause();renderer.contextLost();}
 // Recreate lazily on the first nonempty draw, not during mandatory terrain recovery.
 function contextRestored(){pool.clear();}
 function dispose(){if(disposed)return;pause();disposed=true;gestureTarget.removeEventListener('pointerdown',gesture,true);gestureTarget.removeEventListener('keydown',gesture,true);panel?.dispose();settings.dispose();mixer?.dispose();bus?.dispose();renderer.dispose();try{void context?.close?.().catch(()=>{});}catch{}}
 return Object.freeze({begin,edit,draw,pause,contextLost,contextRestored,dispose,settings,stats:()=>Object.freeze({active,particles:pool.count(),audioActive:bus?.active()===true})});
}
