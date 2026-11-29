// MA2 detached read-only proposal. No binding, persistence, resource or XP authority.
import {inspectRuneStudySource} from './rune-study.mjs';
const deny=reason=>Object.freeze({ok:false,reason,eligibleForXp:false});
const revision=v=>Number.isSafeInteger(v)&&v>=0;
const id=v=>typeof v==='string'&&/^[A-Za-z0-9._:-]{1,80}$/.test(v);
function observe(c,inspectSource){
 if(c?.enabled!==true||c.mode!=='survival'||c.writable!==true||
    c.inCombat!==false||c.hostileEngagement!==false||c.interrupted!==false||
    !id(c.attemptId)||!revision(c.now))return null;
 const source=inspectSource(c);
 return source?{source,world:c.world,attemptId:c.attemptId,now:c.now}:null;
}
// readBinding is a review input, not an approved owner API. The eventual owner
// must independently revalidate source, cost and revision in one transaction.
export function prepareAttunementReview({readContext,readBinding,inspectSource=inspectRuneStudySource}={}){
 if(typeof readContext!=='function'||typeof readBinding!=='function'||typeof inspectSource!=='function')return deny('missing-review-input');
 try{
  const before=observe(readContext(),inspectSource);
  if(!before)return deny('source-or-context');
  const s=before.source;
  const a=readBinding(s.sourceId);
  if(a?.sourceId!==s.sourceId||!revision(a.revision)||typeof a.bound!=='boolean')return deny('binding-state-unavailable');
  // Copy scalars before the second read: a mutable snapshot cannot conceal a change.
  const expectedRevision=a.revision,bound=a.bound;
  if(bound)return deny('already-bound');
  const after=observe(readContext(),inspectSource);
  if(!after||after.world!==before.world||after.source.sourceId!==s.sourceId||
     after.source.material!==s.material||after.attemptId!==before.attemptId||after.now!==before.now)return deny('stale-context');
  const b=readBinding(s.sourceId);
  if(b?.sourceId!==s.sourceId||b.revision!==expectedRevision||b.bound!==false)return deny('stale-binding');
  return Object.freeze({ok:true,kind:'attunement-review-proposal',source:s,
    attemptId:before.attemptId,expectedRevision,authoritative:false,committed:false,eligibleForXp:false});
 }catch{return deny('unavailable');}
}
