// AV13 combined isolated clock coordinator, injected trusted owners.
export function createCombatSimulation({controller,guard,poise,status,ability,readContext,worldEpoch,consumeProposal,targetLock=null,projectilePool=null,targetAssist=false}){
 if(!controller||!guard||!poise||!status||!ability||typeof readContext!=='function'||typeof consumeProposal!=='function'||!Number.isSafeInteger(worldEpoch)||worldEpoch<0)throw Error('invalid simulation');if(targetLock!==null&&![targetLock.update,targetLock.snapshot,targetLock.close].every(f=>typeof f==='function'))throw Error('invalid target lock');
 if(typeof targetAssist!=='boolean'||targetAssist&&!targetLock)throw Error('invalid target assistance');
 if(projectilePool!==null&&typeof projectilePool.close!=='function')throw Error('invalid projectile pool');
 if(typeof controller.statusBinding==='function'&&!controller.statusBinding(status))throw Error('status binding mismatch');
 let clock=0,closed=false,busy=false,lastTargetSequence=0,assistAttempted=false;
 const snapshot=()=>Object.freeze({clock,closed,controller:controller.state(),poise:poise.snapshot(),status:status.snapshot(),ability:ability.snapshot(),...(targetLock?{target:targetLock.snapshot()}:{})});
 const out=(ok,reason,events=[])=>Object.freeze({ok,reason,events:Object.freeze(events),snapshot:snapshot()});
 function retire(){if(closed)return;closed=true;for(const close of [()=>typeof controller.retire==='function'?controller.retire():controller.cancel(),()=>guard.close(),()=>poise.close(),()=>status.close(),()=>ability.close(),()=>targetLock?.close(),()=>projectilePool?.close()]){try{close();}catch{}}}
 function context(){const c=readContext();if(!c||c.worldEpoch!==worldEpoch||c.alive!==true){retire();return 'retired';}if(c.playable!==true||typeof c.combatMode!=='boolean'||c.creative!==false||c.mounted!==false||c.readOnly!==false){controller.cancel();ability.cancel();guard.synchronize();targetLock?.update('clear');assistAttempted=false;return 'paused';}if(c.combatMode===false){controller.cancel();ability.cancel();guard.synchronize();targetLock?.update('clear');assistAttempted=false;return 'exploration';}return 'combat';}
 const runnable=mode=>mode==='combat'||mode==='exploration';
 function clocks(){const s=controller.state();return [s.scheduler.clock,s.resources.clock,poise.snapshot().clock,status.snapshot().clock,ability.snapshot().clock].every(t=>t===clock);}
 function publish(events,delivered){
  for(const event of events){
   const mode=context();if(!runnable(mode)||event.type==='ability-execution-proposal'&&mode!=='combat')return false;
   if(event.type==='tick-proposal'&&event.kind==='resource'){
    if(event.worldEpoch!==worldEpoch||event.at!==clock||!['stamina','mana'].includes(event.resource)||!Number.isSafeInteger(event.amount)||event.amount<1)throw Error('invalid resource tick');
    const before=controller.state().resources[event.resource],v=controller.restoreResource({resource:event.resource,amount:event.amount,at:event.at});if(!v.ok||v.reason!=='credited')throw Error('resource tick fault');
    delivered.push(Object.freeze({type:'resource-restored',at:clock,effectId:event.effectId,instance:event.instance,tickIndex:event.tickIndex,resource:event.resource,applied:v.state.resources[event.resource]-before}));continue;
   }
   if(event.type==='tick-proposal'||event.type==='ability-execution-proposal'){
    const receipt=consumeProposal(event);
    if(!receipt||receipt.confirmed!==true||typeof receipt.accepted!=='boolean'||(receipt.interrupt!==undefined&&typeof receipt.interrupt!=='boolean'))throw Error('uncertain proposal');
    if(receipt.accepted&&receipt.interrupt===true){ability.cancel();controller.cancel();}
    else if(event.type==='ability-execution-proposal'&&!receipt.accepted){const before=ability.snapshot().active;ability.cancel();reconcileCast(before,ability.snapshot(),delivered);}
   }
   delivered.push(event);
   if(!runnable(context()))return false;
  }
  return true;
 }
 function reconcileCast(before,after,delivered){if(!before||after.active||typeof controller.cancelAbility!=='function')return;const q=controller.state().scheduler;if(q.state==='casting'&&String(q.actionId)===before.actionId){const v=controller.cancelAbility(before.actionId);if(!v.ok)throw Error('cast cancellation fault');delivered.push(...v.events);}}
 function advance(ms){
  if(closed||busy||!Number.isSafeInteger(ms)||ms<0||ms>1000||clock>Number.MAX_SAFE_INTEGER-ms)return out(false,'unavailable-or-invalid');
  busy=true;const delivered=[];
  try{
   let gate=context();if(!runnable(gate))return out(false,gate);
   if(!clocks())throw Error('clock divergence');
   if(gate==='combat'&&targetAssist&&!assistAttempted){assistAttempted=true;if(targetLock.snapshot().targetId===null)targetLock.update('acquire');if(closed)return out(false,'retired',delivered);}
   const end=clock+ms;
   while(clock<end){
    const g=guard.synchronize();if(!g.ok&&g.reason!=='guard-broken')throw Error('guard fault');
    const a=ability.snapshot().active,st=status.snapshot().effects,deadline=controller.state().scheduler.deadline;
    const boundaries=[end,clock+100,g.next,a?.next,a?.expiresAt,deadline,...st.flatMap(e=>[e.next,e.expires])].filter(x=>Number.isSafeInteger(x)&&x>clock);
    const next=Math.min(...boundaries),dt=next-clock;
    const c=controller.advance(dt);if(!c.ok)throw Error('controller fault');
    const p=poise.advance(dt);if(p.kind!=='advanced')throw Error('poise fault');
    const s=status.advance(dt,{epoch:worldEpoch});if(!s.ok)throw Error('status fault');
    clock=next;
    const drain=guard.synchronize();if(!drain.ok&&drain.reason!=='guard-broken')throw Error('guard drain fault');
    delivered.push(...c.events);
    if(drain.reason==='guard-broken'){delivered.push(Object.freeze({type:'guard-broken',at:clock}));ability.cancel();}
    // Status outcomes take precedence over a due ability pulse. A confirmed host interruption cancels it before authorization.
    if(!publish(s.events,delivered)){if(!closed){retire();}return out(false,'retired',delivered);}
    const b=ability.advance(dt);
    if(!clocks()||b.reason==='authority-uncertain'||b.snapshot.closed)throw Error('ability fault');
    if(!publish(b.events,delivered))return out(false,closed?'retired':'paused',delivered);
    reconcileCast(a,b.snapshot,delivered);
    gate=context();if(!runnable(gate))return out(false,gate,delivered);if(gate==='combat')targetLock?.update('refresh');
   }
   return out(true,'advanced',delivered);
  }catch{retire();return out(false,'authority-uncertain',delivered);}finally{busy=false;}
 }
 function command(fn,allowExploration=false){if(closed||busy)return out(false,'unavailable');busy=true;try{const g=context();if(g!=='combat'&&!(allowExploration&&g==='exploration'))return out(false,g);if(!clocks())throw Error('clock divergence');return fn();}catch{retire();return out(false,'authority-uncertain');}finally{busy=false;}}
 return Object.freeze({advance,snapshot,targetInput:intent=>command(()=>{if(!targetLock||!intent||intent.version!==1||intent.worldEpoch!==worldEpoch||!Number.isSafeInteger(intent.sequence)||intent.sequence<=lastTargetSequence||!['target-toggle','target-next','target-previous'].includes(intent.kind))return out(false,'invalid-target-input');lastTargetSequence=intent.sequence;assistAttempted=true;const current=targetLock.snapshot(),kind=intent.kind==='target-toggle'?(current.targetId===null?'acquire':'clear'):intent.kind==='target-next'?'next':'previous';const v=targetLock.update(kind);return out(!v.closed,v.closed?'target-authority-lost':'target-updated');}),requestDodge:direction=>command(()=>{const v=controller.requestDodge(direction);return out(v.ok,v.reason,v.events);}),attackInput:intent=>command(()=>{if(!intent||intent.version!==1||intent.worldEpoch!==worldEpoch||!Number.isSafeInteger(intent.captureToken)||intent.captureToken<1)return out(false,'invalid-input');const fn=intent.kind==='attack-hold-start'?controller.startAttackHold:intent.kind==='attack-hold-release'?controller.releaseAttackHold:intent.kind==='cancel-pointer'&&intent.zone==='attack'?controller.cancelAttackHold:null;if(!fn)return out(false,'invalid-input');const v=fn(intent.captureToken);return out(v.ok,v.reason,v.events);}),request:kind=>command(()=>{const v=controller.request(kind);const g=guard.synchronize();if(!g.ok&&g.reason!=='guard-broken')throw Error('guard fault');return out(v.ok,v.reason,v.events);}),releaseBlock:id=>command(()=>{const v=controller.releaseBlock(id);guard.synchronize();return out(v.ok,v.reason,v.events);}),applyStatus:proposal=>command(()=>{const v=status.apply(proposal);return out(v.ok,v.reason,v.events);},true),removeStatus:proposal=>command(()=>{const v=status.remove(proposal);return out(v.ok,v.reason,v.events);},true),impact:proposal=>command(()=>{const v=poise.impact(proposal);if(v.kind==='stagger-proposal'){const reaction=controller.reactToPoise(v.durationMs);if(reaction.ok){ability.cancel();guard.synchronize();return out(true,v.kind,reaction.events);}if(reaction.reason!=='already-interrupted')throw Error('poise reaction fault');}return out(v.kind!=='invalid',v.kind);},true),startAbility:intent=>command(()=>{const prior=controller.state().scheduler,b=ability.start(intent),events=[];if(!publish(b.events,events))return out(false,'interrupted',events);if(b.snapshot.closed)throw Error('ability fault');const q=controller.state().scheduler;if(!b.ok&&!b.snapshot.active&&q.state==='casting'&&q.actionId!==prior.actionId)reconcileCast({actionId:String(q.actionId)},b.snapshot,events);return out(b.ok,b.reason,events);}),releaseAbility:()=>command(()=>{const before=ability.snapshot().active,b=ability.release(),events=[];if(!publish(b.events,events))return out(false,'interrupted',events);if(b.snapshot.closed)throw Error('ability fault');reconcileCast(before,b.snapshot,events);return out(b.ok,b.reason,events);}),close:()=>{retire();return snapshot();}});
}
