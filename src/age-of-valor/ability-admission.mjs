// Trusted registry adapter to the existing private scheduler/resource ledger.
export function createAbilityAdmission({controller,identity,registry,policies}){
 const keys=['worldId','profileId','sourceId'],same=x=>x&&keys.every(k=>x[k]===identity[k])&&x.fixture===identity.fixture;
 if(!controller||typeof controller.requestAbility!=='function'||!identity||!registry||typeof registry.get!=='function'||!policies)throw Error('invalid admission adapter');
 let highest=0,active=null;
 function admit(q){
  if(!same(q)||!Number.isSafeInteger(q.sequence)||q.sequence<=highest)return Object.freeze({...q,accepted:false});
  highest=q.sequence;const d=registry.get(q.definitionId),p=policies[q.definitionId];
  if(!d||!p||q.mode!==p.mode||(d.scope==='fixture')!==identity.fixture||q.cost?.stamina!==d.cost.stamina||q.cost?.mana!==d.cost.mana)return Object.freeze({...q,accepted:false});
  const span=p.mode==='charged'?p.maxChargeMs:p.mode==='channel'?p.windupMs+p.pulseMs*(p.pulses-1):p.windupMs;
  // Keep casting owned at the exact execution boundary; recovery holds the scheduler afterwards.
  const durationMs=span+Math.max(1,d.timing.recoveryMs);
  if(!Number.isSafeInteger(durationMs)||durationMs<1||durationMs>60000)return Object.freeze({...q,accepted:false});
  const v=controller.requestAbility({definitionId:d.id,durationMs,cost:{stamina:Math.round(d.cost.stamina*1000),mana:Math.round(d.cost.mana*1000)}});
  if(!v.ok)return Object.freeze({...q,accepted:false});
  active=Object.freeze({id:String(v.state.scheduler.actionId),definitionId:d.id,sequence:q.sequence,recoveryMs:Math.max(1,d.timing.recoveryMs),mode:p.mode,started:v.state.scheduler.clock,windupMs:p.windupMs,minChargeMs:p.minChargeMs,maxChargeMs:p.maxChargeMs,pulseMs:p.pulseMs,pulses:p.pulses,ordinal:0});
  return Object.freeze({...q,accepted:true,actionId:active.id});
 }
 function authorizePulse(p){const s=controller.state().scheduler,q=active;const valid=!!(same(p)&&q&&p.actionId===q.id&&p.definitionId===q.definitionId&&s.state==='casting'&&String(s.actionId)===q.id&&s.clock===p.at&&p.ordinal===q.ordinal+1&&p.ordinal<=q.pulses&&p.final===(p.ordinal===q.pulses));if(!valid)return false;const held=p.at-q.started;if(q.mode==='charged'){if(held<q.minChargeMs||held>q.maxChargeMs||p.chargeFraction!==held/q.maxChargeMs)return false;}else{const expected=q.started+q.windupMs+q.pulseMs*(p.ordinal-1);if(p.at!==expected||p.chargeFraction!==1)return false;}if(p.final){if(typeof controller.finishAbility!=='function'||!controller.finishAbility(s.actionId,q.recoveryMs).ok)return false;active=null;}else active=Object.freeze({...q,ordinal:p.ordinal});return true;}
 return Object.freeze({admit,authorizePulse});
}
