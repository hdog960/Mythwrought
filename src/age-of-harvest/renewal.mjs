// GH7 renewable resource timing proposal. Never restores a source or writes a ledger.
const token=v=>typeof v==='string'&&v.length>0&&v.length<=160&&/^[A-Za-z0-9:._/-]+$/.test(v);
const nat=v=>Number.isSafeInteger(v)&&v>=0;
const keys=['world','profile','source'];
const fail=reason=>Object.freeze({ok:false,reason});
export function projectResourceRenewal(state,observation){
 const s=state,o=observation;
 if(!s||!keys.every(k=>token(s[k]))||!nat(s.revision)||!nat(s.sequence)||!nat(s.lastTick)||
    s.stage!=='depleted'||!nat(s.elapsedMs)||!nat(s.requiredMs)||s.requiredMs<1000||
    s.requiredMs>2592000000||s.elapsedMs>s.requiredMs)return fail('invalid-state');
 if(!o||!keys.every(k=>o[k]===s[k])||o.revision!==s.revision||s.sequence===Number.MAX_SAFE_INTEGER||
    o.sequence!==s.sequence+1||o.start!==s.lastTick||!nat(o.end)||o.end<=o.start||o.end-o.start>1000)
    return fail('stale-or-invalid-interval');
 if(o.authorized!==true||o.descriptorApproved!==true||o.renewable!==true||o.natural!==true||
    o.placed!==false||o.protected!==false||o.resident!==true||o.active!==true||o.environmentKnown!==true||
    o.stage!=='depleted'||typeof o.environmentEligible!=='boolean')return fail('renewal-denied');
 const elapsedMs=Math.min(s.requiredMs,s.elapsedMs+(o.environmentEligible?o.end-o.start:0));
 return Object.freeze({ok:true,reviewOnly:true,durable:false,expectedRevision:s.revision,
   sequence:o.sequence,lastTick:o.end,elapsedMs,ready:elapsedMs===s.requiredMs&&o.environmentEligible});
}
