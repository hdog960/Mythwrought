import {createParticlePool} from '../particle/pool.mjs';
import {createParticleObservations} from '../particle/observations.mjs';
import {createParticleRenderer} from '../particle/renderer.mjs';
import {createSoundBus} from '../sound/bus.mjs';
import {createOneShotMixer} from '../sound/mixer.mjs';
import {createMaterialResolver} from '../sound/bank.mjs';
import {soundFromEdit,createSoundEvent} from '../sound/events.mjs';
import {createAmbience,ENVIRONMENTS} from '../ambience/loops.mjs';
import {CUE_NAMES} from '../ambience/cues.mjs';
import {createCameraEffects} from '../camera/effects.mjs';
import {createImmersionSettings} from '../immersion/settings.mjs';
import {installImmersionPanel} from '../immersion/panel.mjs';
import {mountFixedPhoto} from '../photo/live.mjs';
import {observeNonblockCanopy} from '../particle/nonblock-canopy.mjs';

// One lifetime per existing game host. No save, inventory, world or movement writes.
export function mountLivingPolish({gl,blockNames,gestureTarget,settingsContainer,mediaQuery,canUnlock,contextFactory,photo,cameraClearance}={}){
 if(!gl||typeof gestureTarget?.addEventListener!=='function'||typeof gestureTarget?.removeEventListener!=='function'||typeof contextFactory!=='function'||typeof canUnlock!=='function')throw new TypeError('polish host required');
 const pool=createParticlePool(),materialForBlock=createMaterialResolver(blockNames);
 const observations=createParticleObservations({pool,materialForBlock});
 const renderer=createParticleRenderer(gl,pool),camera=createCameraEffects({clearance:offset=>typeof cameraClearance==='function'&&cameraClearance(offset.pitch)===true});
 let context=null,bus=null,mixer=null,ambience=null,attempted=false,disposed=false,active=false,epoch,serial=0,travel=0,motionFrame=null,foliageClock=0,foliageSerial=0;
 const safe=fn=>{try{fn();}catch{}};
 const routes={sfx:{gain:.5,muted:false},ambience:{gain:.5,muted:false}};
 const routeProxy={setRoute(route,next){if(!Object.hasOwn(routes,route))return false;if(bus&&!bus.setRoute(route,next))return false;routes[route]={...next};return true;}};
 const settings=createImmersionSettings({bus:routeProxy,pool,camera,systemReducedMotion:mediaQuery?.matches===true});
 const panel=settingsContainer?installImmersionPanel({container:settingsContainer,controller:settings,mediaQuery}):null;
 let photoMode=null;
 if(photo&&settingsContainer){try{photoMode=mountFixedPhoto({...photo,root:settingsContainer,camera});}catch(error){console.warn('Photo mode unavailable',error);}}
 function gesture(e){
  if(disposed||e?.isTrusted!==true||!canUnlock())return;
  if(!attempted){attempted=true;try{
    context=contextFactory();if(!context)return;
    bus=createSoundBus({context});for(const k of Object.keys(routes))bus.setRoute(k,routes[k]);
    mixer=createOneShotMixer({context,bus});
    ambience=createAmbience({context,bus});
    // Warm bounded PCM caches on first trusted interaction, never a render tick.
    for(const kind of [...ENVIRONMENTS,...CUE_NAMES])if(!ambience.prepare(kind))throw Error('ambience preparation failed');
   }catch{safe(()=>ambience?.dispose());safe(()=>mixer?.dispose());safe(()=>bus?.dispose());bus=null;mixer=null;ambience=null;safe(()=>{void context?.close?.().catch(()=>{});});context=null;}}
  if(bus)void bus.unlockFromGesture(true).catch(()=>{});
 }
 gestureTarget.addEventListener('pointerdown',gesture,{capture:true,passive:true});
 gestureTarget.addEventListener('keydown',gesture,{capture:true});
 function begin(frame){
  if(disposed)return false;const changed=epoch!==frame?.epoch;
  motionFrame=null;
  if(changed||frame?.active!==true){resetMovement();foliageClock=0;pool.clear();ambience?.clear();if(active&&frame?.active!==true&&bus)void bus.suspend().catch(()=>{});}
  epoch=frame?.epoch;active=observations.begin(frame);
  if(active){pool.step(frame.dt);foliageClock=Math.min(1,foliageClock+frame.dt);}return active;
 }
 function edit({epoch:token,result,persisted,listener}={}){
  if(disposed||!active||token!==epoch||persisted!==true||result?.requiresRecovery)return 0;
  const id='polish:'+String(++serial);
  const sound=soundFromEdit({id,result,materialForBlock});
  if(sound&&mixer)mixer.play(sound,listener);
  return observations.edit({epoch:token,id,result,persisted});
 }
 function resetMovement(){travel=0;motionFrame=null;camera.reset();}
 function movement({epoch:token,before,player,result,dt,ordinary,block,listener}={}){
  if(disposed||!active||token!==epoch||ordinary!==true||player?.onGround!==true||!Number.isFinite(dt)||dt<=0||dt>.05||![before?.x,before?.z,before?.feet,player.x,player.z,player.feet].every(Number.isFinite)){resetMovement();return 0;}
  const distance=Math.hypot(player.x-before.x,player.z-before.z);
  // Teleports and recovery corrections are not gait. Stair steps are not landings.
  if(distance>dt*5.5+.03||Math.abs(player.feet-before.feet)>1.05){resetMovement();return 0;}
  const material=materialForBlock(block),at=[player.x,player.feet,player.z];
  if(before.onGround===false&&result?.landed===true&&result.stepped===false){travel=0;motionFrame={epoch:token,active:true,dt,distance,grounded:true,landed:true,sprinting:false};return observations.landing({epoch:token,id:'polish:'+String(++serial),result,player,mode:'walking',material,confirmed:true});}
  if(before.onGround!==true||result?.jumped===true){resetMovement();return 0;}
  motionFrame={epoch:token,active:true,dt,distance,grounded:true,landed:false,sprinting:false};
  if(distance<.002){return 0;}
  travel+=distance;if(travel<.82)return 0;travel%=.82;
  const sound=createSoundEvent({id:'polish:'+String(++serial),kind:'footstep',at,material,confirmed:true});
  if(sound&&mixer)mixer.play(sound,listener);return 1;
 }
 function environment(observation,dt){if(disposed||!active||observation?.epoch!==epoch){ambience?.clear();return false;}return ambience?.update(observation,dt)??false;}
 function canopy({epoch:token,eye,hit,adjacent}={}){
  if(disposed||!active||token!==epoch||!Array.isArray(hit)||!Array.isArray(adjacent)||hit.length!==3||adjacent.length!==3||![...hit,...adjacent].every(Number.isSafeInteger))return 0;
  const delta=adjacent.map((v,i)=>v-hit[i]);if(delta.reduce((sum,v)=>sum+Math.abs(v),0)!==1)return 0;
  const at=hit.map((v,i)=>v+.5+.53*delta[i]);
  return observations.canopy({epoch:token,eye,points:[{at,color:[.29,.57,.23],visible:true,resident:true,foliage:true}]});
 }
 function viewPitch(){if(disposed||!active||!motionFrame||photoMode?.active()){camera.reset();return 0;}const frame=motionFrame;motionFrame=null;return camera.step(frame).pitch;}
 function nonblockCanopy({epoch:token,...input}={}){
  if(disposed||!active||token!==epoch||foliageClock<1||!settings.snapshot().particles||settings.snapshot().effectiveReducedMotion)return 0;
  foliageClock=0;const point=observeNonblockCanopy({...input,serial:foliageSerial++});
  return point?observations.canopy({epoch:token,eye:input.eye,points:[point]}):0;
 }
 function draw(view){return !disposed&&active?renderer.draw(view):0;}
 function pause(){photoMode?.interrupt('Photo mode closed: game suspended.');active=false;resetMovement();observations.begin({active:false});camera.reset();ambience?.clear();if(bus)void bus.suspend().catch(()=>{});}
 function contextLost(){pause();renderer.contextLost();}
 // Recreate lazily on the first nonempty draw, not during mandatory terrain recovery.
 function contextRestored(){pool.clear();}
 function dispose(){if(disposed)return;disposed=true;safe(pause);safe(()=>gestureTarget.removeEventListener('pointerdown',gesture,true));safe(()=>gestureTarget.removeEventListener('keydown',gesture,true));safe(()=>photoMode?.dispose());safe(()=>panel?.dispose());safe(()=>settings.dispose());safe(()=>ambience?.dispose());safe(()=>mixer?.dispose());safe(()=>bus?.dispose());safe(()=>renderer.dispose());safe(()=>{void context?.close?.().catch(()=>{});});}
 return Object.freeze({begin,edit,movement,resetMovement,environment,canopy,nonblockCanopy,viewPitch,draw,photoActive:()=>photoMode?.active()===true,confirmPhoto:()=>photoMode?.confirm()??false,interruptPhoto:reason=>photoMode?.interrupt(reason),pause,contextLost,contextRestored,dispose,settings,stats:()=>Object.freeze({active,particles:pool.count(),audioActive:bus?.active()===true,ambienceVoices:ambience?.voiceCount()??0})});
}
