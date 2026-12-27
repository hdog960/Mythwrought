// GH0–GH4 isolated candidate. No item, XP, terrain or persistence mutations.
export const HARVEST_VERSION = 'harvest-activity-v1';
const kinds = new Set(['fishing','foraging','excavation','woodcutting','mining']);
const token = v => typeof v === 'string' && v.length > 0 && v.length <= 160 && /^[A-Za-z0-9:_./-]+$/.test(v);
const integer = v => Number.isSafeInteger(v) && v >= 0;
const cellOK = c => Array.isArray(c) && c.length === 3 && c.every(Number.isSafeInteger) && c[1] >= -210 && c[1] <= 256;
const fail = reason => Object.freeze({ok:false,reason});
const sameCell = (a,b) => cellOK(a) && cellOK(b) && a.every((v,i)=>v===b[i]);
const binding = (a,b) => ['world','profile','actor','attempt','source','kind'].every(k=>a[k]===b[k]) && sameCell(a.cell,b.cell);
const validIdentity = a => a && ['world','profile','actor','attempt','source'].every(k=>token(a[k])) && kinds.has(a.kind) && cellOK(a.cell);
const freeze = a => Object.freeze({...a,cell:Object.freeze([...a.cell])});
// The observation MUST come from the owner adapter at each operation. The
// original world's get() is not a residency test, nor proof of eligibility.
function validate(a,o) {
  if(!o || !binding(a,o) || !integer(o.revision)) return 'unknown-source';
  if(o.resident!==true) return 'unloaded';
  if(o.creative!==false || o.placed!==false) return 'non-natural-or-creative';
  if(o.allowed!==true || o.protected!==false || o.natural!==true) return 'source-denied';
  if(o.eligible!==true || o.toolEligible!==true || o.available!==true) return 'ineligible';
  if(o.obstructed!==false || !Number.isFinite(o.distance) || o.distance<0 || o.distance>6) return 'reach-or-obstruction';
  if(a.kind==='fishing' && (o.water!==true || o.baitEligible!==true)) return 'not-fishable';
  if(a.kind==='foraging' && (!['edible','herb','fungal','fiber'].includes(o.sourceClass) || o.harvestable!==true)) return 'not-forageable';
  if(a.kind==='excavation' && (o.buried!==true || o.surveyed!==true || o.extractionAllowed!==true)) return 'not-excavatable';
  if(a.kind==='woodcutting' && (o.sourceClass!=='timber'||o.extractionAllowed!==true||o.creative!==false))return 'not-timber';
  if(a.kind==='mining' && (!['stone','ore'].includes(o.sourceClass)||o.extractionAllowed!==true||o.creative!==false))return 'not-mineable';
  return null;
}
// One active action per instance; instances are session-local and not a
// durable replay ledger. Host must own attempt allocation and recovery.
export function createHarvestActivity({observe,submit}={}) {
  if(typeof observe!=='function'||typeof submit!=='function') throw TypeError('Owner observation and transaction ports required');
  let active=null, lastTime=-1, executing=false;
  const guarded=fn=>(...args)=>{if(executing)return fail('reentrant-action');executing=true;try{return fn(...args);}finally{executing=false;}};
  const read = (a) => {try{return observe(freeze(a));}catch{return null;}};
  const timeOK = now => integer(now) && now>=lastTime;
  const snapshot = () => active ? freeze(active) : null;
  const terminal = reason => {active=null;return fail(reason);};
  function check(now) {
    if(!active) return 'no-active-attempt';
    if(!timeOK(now)) return 'invalid-clock';
    lastTime=now;
    const o=read(active),error=validate(active,o);
    if(error) return error;
    if(o.revision!==active.revision) return 'stale-source';
    return null;
  }
  function submitActive(outcome) {
    const request=freeze({version:HARVEST_VERSION,world:active.world,profile:active.profile,actor:active.actor,attempt:active.attempt,source:active.source,kind:active.kind,cell:active.cell,expectedRevision:active.revision,outcome});
    active=freeze({...active,stage:'submitted'});
    let receipt;try{receipt=submit(request);}catch{return fail('owner-result-unknown');}
    if(receipt?.status==='denied'&&binding(request,receipt)&&receipt.committed===false&&receipt.version===request.version&&receipt.expectedRevision===request.expectedRevision&&receipt.outcome===request.outcome)return terminal('owner-denied');
    return Object.freeze({ok:true,stage:'submitted',request});
  }
  const actions={
    snapshot,
    start(a,now) {
      if(active) return fail('busy');
      if(!validIdentity(a)||!timeOK(now)||now>Number.MAX_SAFE_INTEGER-32000) return fail('invalid-start');
      lastTime=now;
      const id=freeze({world:a.world,profile:a.profile,actor:a.actor,attempt:a.attempt,source:a.source,kind:a.kind,cell:a.cell});
      const o=read(id),error=validate(id,o);
      if(error) return fail(error);
      if(a.kind==='fishing') {
        if(!integer(o.biteDelayMs)||o.biteDelayMs<300||o.biteDelayMs>10000)return fail('invalid-bite-delay');
        active=freeze({...id,revision:o.revision,stage:'cast',biteAt:now+o.biteDelayMs,expiresAt:now+o.biteDelayMs+2000});
      } else {
        // Timing is supplied by the observation owner, not the action caller.
        if(!integer(o.durationMs)||o.durationMs<250||o.durationMs>30000)return fail('invalid-duration');
        active=freeze({...id,revision:o.revision,stage:'working',startedAt:now,readyAt:now+o.durationMs,expiresAt:now+o.durationMs+2000});
      }
      return Object.freeze({ok:true,stage:active.stage});
    },
    advance(now) {
      if(active?.stage==='submitted')return fail('await-owner-recovery');
      const error=check(now);if(error)return terminal(error);
      if(active.kind==='fishing'){
        if(now>active.expiresAt)return terminal('missed-bite');
        if(now>=active.biteAt)active=freeze({...active,stage:'bite'});
        return Object.freeze({ok:true,stage:active.stage});
      }
      if(now>active.expiresAt)return terminal('work-expired');
      if(now>=active.readyAt)active=freeze({...active,stage:'ready'});
      const progress=Math.min(1,(now-active.startedAt)/(active.readyAt-active.startedAt));
      return Object.freeze({ok:true,stage:active.stage,progress});
    },
    cancel() {
      if(!active)return fail('no-active-attempt');
      if(active.stage==='submitted')return fail('await-owner-recovery');
      return terminal('cancelled');
    },
    reel(now) {
      if(active?.stage==='submitted')return fail('await-owner-recovery');
      if(active && active.kind!=='fishing')return fail('wrong-action');
      const error=check(now);if(error)return terminal(error);
      if(now<active.biteAt)return terminal('early-reel');
      if(now>active.expiresAt)return terminal('missed-bite');
      if(active.stage!=='bite')return terminal('bite-not-observed');
      return submitActive('catch-request');
    },
    finish(now) {
      if(active?.stage==='submitted')return fail('await-owner-recovery');
      if(active?.kind==='fishing')return fail('wrong-action');
      const error=check(now);if(error)return terminal(error);
      if(now>active.expiresAt)return terminal('work-expired');
      if(now<active.readyAt||active.stage!=='ready')return fail('work-incomplete');
      return submitActive(({foraging:'harvest-request',excavation:'extraction-request',woodcutting:'timber-request',mining:'mining-request'})[active.kind]);
    }
  };
  return Object.freeze({...actions,start:guarded(actions.start),advance:guarded(actions.advance),cancel:guarded(actions.cancel),reel:guarded(actions.reel),finish:guarded(actions.finish)});
}
