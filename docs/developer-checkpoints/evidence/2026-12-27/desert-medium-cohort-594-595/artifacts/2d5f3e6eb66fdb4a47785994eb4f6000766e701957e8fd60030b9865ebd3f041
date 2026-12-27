// AU2: exact legacy roster adoption into existing GI2, once only.
// Never writes/deletes the old sidecar; all legacy writers must be fenced.
import {restoreRoster} from '../mobs/roster-persistence.mjs';
import {saveFingerprint} from '../persistence.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createRosterOwner({scope,validateRestored,readLegacy,verifyLegacy,lease,verifyAllWriters}={}){
 if(!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||![validateRestored,readLegacy,verifyLegacy,lease,verifyAllWriters].every(f=>typeof f==='function'))throw Error('Missing roster owner');
 const identity=Object.freeze({...scope});
 let retired=false;
 const current=()=>{if(retired)return false;try{if(lease(identity)===true&&verifyAllWriters(identity)===true)return true;}catch{}retired=true;return false;};
 const readRoster=raw=>JSON.parse(raw).roster??null;
 const replaceRoster=(raw,roster)=>JSON.stringify({...JSON.parse(raw),roster});
 function decode(bytes){
  if(typeof bytes!=='string'||bytes.length>64000)throw Error('Roster exceeds canonical budget');
  const env=JSON.parse(bytes);
  if(env.schema!==1||typeof env.payload!=='string'||env.checksum!==saveFingerprint(env.payload))throw Error('Roster checksum');
  const s=JSON.parse(env.payload);
  if(!Number.isSafeInteger(s.engine?.seed)||s.engine.seed!==(s.engine.seed|0)||!Number.isSafeInteger(s.engine.next)||s.engine.next<0||!Array.isArray(s.engine.entities)||s.engine.entities.length>128||new Set(s.engine.entities.map(e=>e.id)).size!==s.engine.entities.length)throw Error('Roster identity');
  return s;
 }
 function validateRoster(bytes){
  if(!current())return false;
  try{decode(bytes);return validateRestored(bytes)===true&&current();}catch{return false;}
 }
 function migrationPlan(q,raw){
  try{
   if(!current()||q.source!=='mob:adopt-legacy-roster'||!id(q.actorId)||readRoster(raw)!==null)return null;
   const bytes=readLegacy(identity);
   if(!validateRoster(bytes)||verifyLegacy({scope:identity,bytes,request:q,raw})!==true||readLegacy(identity)!==bytes||!current())return null;
   const next=replaceRoster(raw,bytes);
   if(next.length>65536||replaceRoster(next,null)!==raw)return null;
   const data=decode(bytes);
   return {claim:'mob:legacy-roster-adopted',state:next,outcome:JSON.stringify({kind:'legacy-roster-adopted',checksum:JSON.parse(bytes).checksum,seed:data.engine.seed,next:data.engine.next})};
  }catch{return null;}
 }
 function guard(before,after,q){
  try{
   if(!current())return false;
   const a=JSON.parse(before),b=JSON.parse(after),old=readRoster(a.state),next=readRoster(b.state);
   if(old===next)return true;
   if(!q||!next||!validateRoster(next))return false;
   const n=decode(next),prior=a.receipts.filter(x=>x.claim.startsWith('loot:mob-'));
   if(prior.some(x=>n.engine.entities.some(e=>e.id===x.claim.slice(5))))return false;
   if(old===null)return q.source==='mob:adopt-legacy-roster'&&prior.length===0&&!a.receipts.some(x=>x.claim==='mob:legacy-roster-adopted')&&readLegacy(identity)===next&&verifyLegacy({scope:identity,bytes:next,request:q,raw:a.state})===true&&current();
   const o=decode(old);
   if(o.engine.seed!==n.engine.seed||n.engine.next<o.engine.next)return false;
   const existing=new Map(o.engine.entities.map(e=>[e.id,e]));
   const prefix='mob-'+(o.engine.seed>>>0).toString(36)+'-';
   for(const e of n.engine.entities){
    const previous=existing.get(e.id);
    if(previous){if(previous.species!==e.species||!same(previous.origin,e.origin))return false;}
    else if(!e.id.startsWith(prefix)||!Number.isSafeInteger(Number.parseInt(e.id.slice(prefix.length),36))||Number.parseInt(e.id.slice(prefix.length),36)<=o.engine.next)return false;
   }
   return current();
  }catch{return false;}
 }
 const verifyContinuity=(s,bytes,raw)=>current()&&['worldId','profileId','generation'].every(k=>s[k]===identity[k])&&readRoster(raw)===bytes;
 return Object.freeze({readRoster,replaceRoster,validateRoster,verifyContinuity,migrationPlan,guard,isCurrent:current});
}
// Production adapter fixes validation to the inherited engine + companion/tame restore.
export function createCanonicalRosterOwner({world,combatOptions,engineOptions,...ports}={}){
 if(!world)throw Error('Missing roster world');
 return createRosterOwner({...ports,validateRestored(bytes){let restored;try{restored=restoreRoster(bytes,world,null,combatOptions,engineOptions);return true;}catch{return false;}finally{restored?.engine.dispose();}}});
}
export function fenceCanonicalRosterHost(host,owner){
 if(typeof host?.commitGuard!=='function'||typeof owner?.guard!=='function')throw Error('Missing guards');
 return Object.freeze({...host,commitGuard:(before,after,q)=>host.commitGuard(before,after,q)===true&&owner.guard(before,after,q)===true});
}
