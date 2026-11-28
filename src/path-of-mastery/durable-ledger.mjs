// PM4 fixture-only ordered producer ledger. No production storage keys or activation.
import { SKILLS, getSkill } from './registry.mjs';
import { CANDIDATE_CURVE, experienceProgress } from './experience.mjs';
const CAP = CANDIDATE_CURVE.at(-1), LIMIT = 65536;
const id = x => typeof x === 'string' && /^[a-zA-Z0-9:_./-]{1,96}$/.test(x);
const natural = x => Number.isSafeInteger(x) && x >= 0;
const exact = (x, keys) => x && typeof x === 'object' && !Array.isArray(x) &&
  Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x,k));
const deny = reason => Object.freeze({ok:false,reason});
function fingerprint(s) {
  let h=2166136261;
  for(let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i),16777619);
  return (h>>>0).toString(16).padStart(8,'0');
}
function seal(state) {
  const body=JSON.stringify(state);
  return JSON.stringify({body,checksum:fingerprint(body)});
}
function parse(raw) {
  if(typeof raw!=='string'||raw.length>LIMIT) throw Error('Invalid bytes');
  return JSON.parse(raw);
}
// Port: read() => string|null; compareExchange(expected,next) => boolean.
// Both may be async. CAS MUST be atomic across all writers, durable on success,
// with no partial record writes. A localStorage read+set shim is NOT sufficient.
export function createDurableFixtureLedger({scope, rules, storage, readContext}={}) {
  if(!id(scope)||!/^fixture:.+$/.test(scope)||!Array.isArray(rules)||rules.length<1||rules.length>32||
     typeof storage?.read!=='function'||typeof storage?.compareExchange!=='function'||typeof readContext!=='function')
    throw Error('Invalid fixture host');
  const sources=new Map();
  for(const r of rules) {
    const variable=exact(r,['source','skill','maxAmount','verify']),fixed=exact(r,['source','skill','amount','verify']);
    const amount=variable?r.maxAmount:r?.amount;
    if((!variable&&!fixed)||!id(r.source)||sources.has(r.source)||!getSkill(r.skill)||
       !natural(amount)||amount<1||amount>CAP||typeof r.verify!=='function')throw Error('Invalid rule');
    sources.set(r.source,Object.freeze({...r}));
  }
  const names=[...sources.keys()].sort();
  const variable=names.some(n=>Object.hasOwn(sources.get(n),'maxAmount'));
  const fixedNames=names.filter(n=>Object.hasOwn(sources.get(n),'amount'));
  const fixedPolicy=JSON.stringify(fixedNames.map(n=>{const {skill,amount}=sources.get(n);return [n,skill,amount];}));
  const policy=variable?JSON.stringify(names.map(n=>{const r=sources.get(n);return [n,r.skill,Object.hasOwn(r,'amount')?'fixed':'variable',r.amount??r.maxAmount];})):fixedPolicy;
  const fresh=()=>({version:variable?3:2,scope,curve:'pm-cubic-candidate-v1',policy,revision:0,sealed:false,
    cursors:names.map(()=>0),...(variable?{totals:names.map(()=>0)}:{})});
  const capped=(count,amount)=>Number(BigInt(count)*BigInt(amount)>BigInt(CAP)?BigInt(CAP):BigInt(count)*BigInt(amount));
  function decode(raw,legacy=false) {
    const e=parse(raw);
    if(!exact(e,['body','checksum'])||typeof e.body!=='string'||e.checksum!==fingerprint(e.body)) throw Error('Checksum');
    const s=parse(e.body);
    const v3=variable&&!legacy,keys=legacy?fixedNames:names;
    if(!exact(s,['version','scope','curve','policy','revision','sealed','cursors',...(v3?['totals']:[])])||s.version!==(v3?3:2)||s.scope!==scope||
       s.curve!=='pm-cubic-candidate-v1'||s.policy!==(legacy?fixedPolicy:policy)||!natural(s.revision)||typeof s.sealed!=='boolean'||
       !Array.isArray(s.cursors)||s.cursors.length!==keys.length||!s.cursors.every(natural)||
       (!s.sealed&&s.cursors.reduce((sum,n)=>sum+BigInt(n),0n)!==BigInt(s.revision))) throw Error('Invalid state');
    if(v3&&(!Array.isArray(s.totals)||s.totals.length!==keys.length||!s.totals.every((v,i)=>{
      const r=sources.get(keys[i]),cursor=s.cursors[i];return natural(v)&&(Object.hasOwn(r,'amount')?v===capped(cursor,r.amount):v>=capped(cursor,1)&&v<=capped(cursor,r.maxAmount));
    })))throw Error('Invalid award totals');
    return s;
  }
  function view(s) {
    const xp=Object.fromEntries(SKILLS.map(k=>[k.id,0n]));
    names.forEach((n,i)=>{const r=sources.get(n);xp[r.skill]+=s.version===3?BigInt(s.totals[i]):BigInt(s.cursors[i])*BigInt(r.amount);});
    return Object.freeze({revision:s.revision,sealed:s.sealed,
      cursors:Object.freeze(Object.fromEntries(names.map((n,i)=>[n,s.cursors[i]]))),
      xp:Object.freeze(Object.fromEntries(Object.entries(xp).map(([k,v])=>[k,Number(v>BigInt(CAP)?BigInt(CAP):v)])))});
  }
  function inspect(raw,legacy=false) {
    if(raw===null) return {kind:'empty',raw,state:fresh()};
    let p;
    try {
      p=parse(raw);
      if(!exact(p,['primary','backup','archived'])||typeof p.primary!=='string'||
         !(p.backup===null||typeof p.backup==='string')||!(p.archived===null||typeof p.archived==='string')) throw Error('Invalid pair');
    } catch { return {kind:'corrupt',raw}; }
    let primary,backup;
    try{primary=decode(p.primary,legacy);}catch{}
    try{if(p.backup!==null)backup=decode(p.backup,legacy);}catch{}
    if(primary) {
      if((p.backup!==null&&!backup)||(!primary.sealed&&p.archived!==null)||
        (backup&&backup.revision>=primary.revision)||
        (!primary.sealed&&backup&&(backup.sealed||backup.cursors.some((c,i)=>c>primary.cursors[i]||(primary.version===3&&backup.totals[i]>primary.totals[i]))))) return {kind:'corrupt',raw};
      return {kind:primary.sealed?'sealed':'ready',raw,p,state:primary,backup};
    }
    return backup?{kind:'recovery',raw,p,state:backup,backup}:{kind:'corrupt',raw};
  }
  const context=()=>{const c=readContext();return c?.scope===scope&&c.mode==='survival'&&c.writable===true;};
  async function publish(raw,next) {
    if(next.length>LIMIT) return deny('capacity');
    try { return await storage.compareExchange(raw,next)===true?{ok:true}:deny('conflict'); }
    catch { /* outcome unknown until exact readback */ }
    try {const observed=await storage.read();return observed===next?{ok:true}:deny(observed===raw?'not-committed':'conflict-or-unknown');}
    catch {return deny('unknown');}
  }
  let busy=false;
  async function exclusive(fn) {
    if(busy)return deny('busy');busy=true;
    try{return await fn();}catch{return deny('storage-or-authority-error');}finally{busy=false;}
  }
  return Object.freeze({
    async read(){try{const x=inspect(await storage.read());return Object.freeze({kind:x.kind,progress:x.state?view(x.state):null});}
      catch{return Object.freeze({kind:'unavailable',progress:null});}},
    award(source,evidence){return exclusive(async()=>{
      const rule=sources.get(source);if(!rule||!context())return deny('context-or-source');
      const x=inspect(await storage.read());if(!['ready','empty'].includes(x.kind))return deny(x.kind);
      const i=names.indexOf(source),proof=rule.verify(evidence),isVariable=Object.hasOwn(rule,'maxAmount');
      const seq=isVariable?proof?.sequence:proof,amount=isVariable?proof?.amount:rule.amount,old=x.state.cursors[i];
      if(isVariable&&(!exact(proof,['sequence','amount'])||!natural(amount)||amount<1||amount>rule.maxAmount))return deny('unverified');
      if(!natural(seq)||seq<1)return deny('unverified');
      if(seq<=old)return deny('duplicate');if(seq!==old+1)return deny('gap');
      if(!natural(x.state.revision+1)||!context())return deny('context-or-capacity');
      const next={...x.state,revision:x.state.revision+1,cursors:[...x.state.cursors]};next.cursors[i]=seq;
      if(variable){next.totals=[...x.state.totals];next.totals[i]=Math.min(CAP,next.totals[i]+amount);}
      const before=view(x.state),after=view(next);
      const result=await publish(x.raw,JSON.stringify({primary:seal(next),backup:x.p?.primary??null,archived:null}));
      return result.ok?Object.freeze({ok:true,skill:rule.skill,applied:after.xp[rule.skill]-before.xp[rule.skill],
        progress:experienceProgress(after.xp[rule.skill]),revision:next.revision}):result;
    });},
    // Read-only consistency review of a complete retained outbox, including unapplied receipts.
    reviewReceiptHistory(raw,history){
      try{
        const x=inspect(raw);
        if(!['ready','empty'].includes(x.kind)||!exact(history,names))return null;
        for(const n of names){const r=sources.get(n),a=history[n];
          if(!Array.isArray(a)||a.length>1000000||!Array.from(a).every(v=>natural(v)&&v>=1&&(Object.hasOwn(r,'amount')?v===r.amount:v<=r.maxAmount)))return null;
        }
        for(const state of [x.state,x.backup].filter(Boolean)){
          for(let i=0;i<names.length;i++){const a=history[names[i]],cursor=state.cursors[i];
            if(cursor>a.length)return null;
            if(state.version===3){let sum=0;for(let j=0;j<cursor;j++)sum=Math.min(CAP,sum+a[j]);if(sum!==state.totals[i])return null;}
          }
        }
        return Object.freeze({kind:x.kind,progress:view(x.state)});
      }catch{return null;}
    },
    // Explicit v2 -> v3 conversion; exact old policy, original bytes and backup are retained by the caller.
    // No implicit migration, no source renames, no conversion of corrupt/sealed records.
    async previewFixedUpgrade(){
      try{
        if(!variable||!fixedNames.length)return deny('not-variable-policy');
        const raw=await storage.read(),x=inspect(raw,true);
        if(x.kind!=='ready')return deny('legacy-not-ready');
        return Object.freeze({ok:true,original:raw,revision:x.state.revision});
      }catch{return deny('unavailable');}
    },
    upgradeFixed(expected){return exclusive(async()=>{
      if(!variable||!fixedNames.length||typeof expected!=='string'||!context())return deny('confirmation-or-context');
      const raw=await storage.read();if(raw!==expected)return deny('conflict');
      const x=inspect(raw,true);if(x.kind!=='ready')return deny('legacy-not-ready');
      const convert=old=>{const next={...fresh(),revision:old.revision};
        fixedNames.forEach((n,i)=>{const j=names.indexOf(n),cursor=old.cursors[i];next.cursors[j]=cursor;next.totals[j]=capped(cursor,sources.get(n).amount);});return next;};
      const primary=convert(x.state),backup=x.backup?convert(x.backup):null;
      const next=JSON.stringify({primary:seal(primary),backup:backup?seal(backup):null,archived:null});
      if(inspect(next).kind!=='ready'||!context())return deny('invalid-conversion');
      const result=await publish(raw,next);return result.ok?Object.freeze({ok:true,original:raw,progress:view(primary)}):result;
    });},
    // Restore is deliberately sealed: rolling back cursors cannot authorize new XP.
    restoreBackup(confirm){return exclusive(async()=>{
      if(confirm!==true||!context())return deny('confirmation-or-context');
      const x=inspect(await storage.read());
      if(!['ready','recovery'].includes(x.kind)||!x.backup||x.p.archived!==null)return deny('no-restorable-backup');
      const revision=Math.max(x.state.revision,x.backup.revision)+1;
      if(!natural(revision)||!context())return deny('context-or-capacity');
      const next={...x.backup,revision,sealed:true};
      const result=await publish(x.raw,JSON.stringify({primary:seal(next),backup:x.p.backup,archived:x.p.primary}));
      return result.ok?Object.freeze({ok:true,progress:view(next)}):result;
    });},
  });
}
