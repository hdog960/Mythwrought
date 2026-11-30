// PM7: stage existing protected engine transactions, then commit all 24 keys atomically.
import {SKILLS} from './registry.mjs';
import {experienceProgress} from './experience.mjs';
import {createProtectedFixtureSpecialization} from './protected-specialization.mjs';
const ids=Object.freeze(SKILLS.map(s=>s.id));
const bytes=x=>x===null||typeof x==='string'&&x.length<=65536;
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const deny=reason=>Object.freeze({ok:false,reason});
export function validAllocationSnapshot(s){
 return exact(s,['ledger','allocations'])&&bytes(s.ledger)&&exact(s.allocations,ids)&&ids.every(id=>bytes(s.allocations[id]));
}
export function sameAllocationSnapshot(a,b){return validAllocationSnapshot(a)&&validAllocationSnapshot(b)&&a.ledger===b.ledger&&ids.every(id=>a.allocations[id]===b.allocations[id]);}
export function createAllTreeRespec({scope,ledger,storage,readContext,definitions}={}){
 if(typeof scope!=='string'||!/^fixture:[a-zA-Z0-9:_./-]{1,80}$/.test(scope)||typeof ledger?.read!=='function'||typeof storage?.readAllocationSet!=='function'||typeof storage?.compareExchangeAllocationSet!=='function'||typeof readContext!=='function'||!Array.isArray(definitions)||definitions.length!==ids.length)throw Error('Invalid batch host');
 const defs=new Map(definitions.map(d=>[d.definition.skill,d]));if(defs.size!==ids.length||ids.some(id=>!defs.has(id)))throw Error('Invalid catalog');
 let pending=null,busy=false,closed=false;
 const allowed=()=>{const c=readContext();return !closed&&c?.scope===scope&&c.mode==='survival'&&c.writable===true&&c.inCombat===false&&c.hostileEngagement===false;};
 async function capture(){
  const a=await storage.readAllocationSet(),v=await ledger.read(),b=await storage.readAllocationSet();
  if(!sameAllocationSnapshot(a,b)||!['empty','ready'].includes(v?.kind)||!Number.isSafeInteger(v.progress?.revision)||v.progress.revision<0||!exact(v.progress.xp,ids)||!allowed())throw Error('Unavailable snapshot');
  const original=Object.freeze({ledger:a.ledger,allocations:Object.freeze({...a.allocations})});
  const next={ledger:original.ledger,allocations:{...original.allocations}},rows=[];
  for(const id of ids){
   const {definition,typedEffects}=defs.get(id),level=experienceProgress(v.progress.xp[id]).level;
   let raw=original.allocations[id];
   const port={read:()=>raw,compareExchange(e,n){if(raw!==e)return false;raw=n;return true;}};
   const {engine,status}=createProtectedFixtureSpecialization({scope,definition,typedEffects,readContext:()=>({...readContext(),writable:allowed()}),readLevel:()=>level,storage:port});
   const kind=(await status()).kind;if(!['empty','ready'].includes(kind))throw Error('Protected allocation');
   const before=await engine.read();if(!before.ok)throw Error('Invalid allocation');
   const {spent,revision,presets}=before.view;
   if(spent){const change=await engine.respec(revision);if(!change.ok||change.view.spent!==0||change.view.level!==level||JSON.stringify(change.view.presets)!==JSON.stringify(presets))throw Error('Invalid reset');}
   next.allocations[id]=raw;rows.push(Object.freeze({skill:id,refund:spent,level,revision,presets:presets.length}));
  }
  if(!allowed())throw Error('Context changed');
  return {original,next:Object.freeze({ledger:next.ledger,allocations:Object.freeze(next.allocations)}),rows:Object.freeze(rows),revision:v.progress.revision};
 }
 async function exclusive(fn){if(busy)return deny('busy');busy=true;try{return await fn();}catch{return deny('unavailable-or-invalid');}finally{busy=false;}}
 return Object.freeze({
  preview(){return exclusive(async()=>{pending=null;if(!allowed())return deny('context');const staged=await capture();const refund=staged.rows.reduce((n,r)=>n+r.refund,0),trees=staged.rows.filter(r=>r.refund>0).length;
   const preview=Object.freeze({ok:true,refund,trees,revision:staged.revision,rows:staged.rows});pending={preview,staged};return preview;});},
  confirm(preview){return exclusive(async()=>{const ticket=pending;pending=null;if(!ticket||ticket.preview!==preview)return deny('invalid-preview');if(!allowed())return deny('context');
   const {original,next}=ticket.staged;if(!preview.trees){if(!sameAllocationSnapshot(await storage.readAllocationSet(),original)||!allowed())return deny('conflict');return Object.freeze({ok:true,refund:0,trees:0});}
   let committed=false;try{committed=await storage.compareExchangeAllocationSet(original,next)===true;}catch{try{const observed=await storage.readAllocationSet();if(sameAllocationSnapshot(observed,next))committed=true;else return deny(sameAllocationSnapshot(observed,original)?'not-committed':'unknown');}catch{return deny('unknown');}}
   return committed?Object.freeze({ok:true,refund:preview.refund,trees:preview.trees}):deny('conflict');
  });},
  // Read-only coherent export. Includes ledger + allocation records, not producer outbox/claims.
  exportAllocationBackup(){return exclusive(async()=>{if(!allowed())return deny('context');const staged=await capture();if(!sameAllocationSnapshot(await storage.readAllocationSet(),staged.original)||!allowed())return deny('conflict');return Object.freeze({ok:true,kind:'allocation-backup',completeWorldBackup:false,bytes:JSON.stringify({version:1,scope,revision:staged.revision,...staged.original})});});},
  close(){closed=true;pending=null;}
 });
}
