// MA3: read-only eligibility against the released player's live-game status.
// This is not a cast, health authority, cost resolver, or receipt producer.
const id=v=>typeof v==='string'&&/^[A-Za-z0-9._:-]{1,80}$/.test(v);
const deny=reason=>Object.freeze({ok:false,reason,committed:false,eligibleForXp:false});
// Original live-game.mjs initializes health to 100 and revive restores 100.
// This legacy status adapter must not be used for a future variable-max owner.
export function reviewLegacyRestoration({readContext,readStatus}={}){
 if(typeof readContext!=='function'||typeof readStatus!=='function')return deny('missing-reader');
 function context(){
  const c=readContext();
  if(c?.enabled!==true||c.mode!=='survival'||c.writable!==true||c.interrupted!==false||
     c.inCombat!==false||c.hostileEngagement!==false||c.target!=='self'||
     ![c.worldId,c.profileId,c.generation,c.attemptId].every(id)||!Number.isSafeInteger(c.now)||c.now<0)return null;
  return JSON.stringify([c.worldId,c.profileId,c.generation,c.attemptId,c.now]);
 }
 function health(){
  const s=readStatus();
  if(s?.enabled!==true||s.readonly!==false||s.damaged!==false||
     !Number.isFinite(s.health)||s.health<0||s.health>100)return null;
  return s.health;
 }
 try{
  const before=context();if(before===null)return deny('context-ineligible');
  const current=health();if(current===null)return deny('health-unavailable');
  if(current===0)return deny('downed');
  if(current===100)return deny('full-health');
  if(context()!==before||health()!==current)return deny('stale-observation');
  // The deficit is an observation, NOT a proposed healing quantity.
  // No approved cost or mutation seam exists; even an eligible deficit cannot cast.
  return Object.freeze({ok:false,kind:'restoration-deficit-review',reason:'owner-cost-and-effect-unavailable',
   observedHealth:current,observedDeficit:100-current,authoritative:false,committed:false,eligibleForXp:false});
 }catch{return deny('unavailable');}
}
