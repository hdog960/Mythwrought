// PM4 bounded external archive of one shared fixture store, never a world-save importer.
import {SKILLS,getSkill} from './registry.mjs';
import {CANDIDATE_CURVE,experienceProgress} from './experience.mjs';
import {createDurableFixtureLedger} from './durable-ledger.mjs';
import {createProtectedFixtureSpecialization} from './protected-specialization.mjs';
import {FEEDBACK_KEY,decodeFeedbackPreferences} from './feedback-preferences.mjs';
const MAX_RECORDS=12000,MAX_CHARS=8*1024*1024,CAP=CANDIDATE_CURVE.at(-1);
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9:_./-]{1,96}$/.test(x);
const bytes=x=>typeof x==='string'&&x.length<=65536;
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const deny=reason=>Object.freeze({ok:false,reason});
export const FIXTURE_ARCHIVE_MARKER='recovery|read-only';
export const FIXTURE_ARCHIVE_LIMITS=Object.freeze({records:MAX_RECORDS,chars:MAX_CHARS});
export function boundedBackupRecords(records){
 if(!Array.isArray(records)||records.length>MAX_RECORDS)return false;
 let chars=2;const seen=new Set();
 try{for(const row of records){
  if(!Array.isArray(row)||row.length!==2||typeof row[0]!=='string'||row[0].length>256||row[0]===FIXTURE_ARCHIVE_MARKER||seen.has(row[0])||row[1]===undefined)return false;
  seen.add(row[0]);chars+=JSON.stringify(row).length+1;if(chars>MAX_CHARS)return false;
 }}catch{return false;}return true;
}
function checksum(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16).padStart(8,'0');}
function encode(scope,records){const body=JSON.stringify({version:1,scope,records});if(body.length>MAX_CHARS)throw Error('Capacity');return JSON.stringify({body,checksum:checksum(body)});}
function decode(scope,raw){if(typeof raw!=='string'||raw.length>MAX_CHARS*2+1024)throw Error('Capacity');const e=JSON.parse(raw);if(!exact(e,['body','checksum'])||typeof e.body!=='string'||e.body.length>MAX_CHARS||checksum(e.body)!==e.checksum)throw Error('Checksum');const p=JSON.parse(e.body);if(!exact(p,['version','scope','records'])||p.version!==1||p.scope!==scope||!boundedBackupRecords(p.records))throw Error('Archive format');return p.records;}
export function createFixtureReceiptBackup({scope,storage,rules,definitions,readContext}={}){
 if(!id(scope)||!scope.startsWith('fixture:')||typeof storage?.readBackupRecords!=='function'||typeof storage?.restoreReadOnlyArchive!=='function'||typeof readContext!=='function'||!Array.isArray(rules)||!Array.isArray(definitions)||definitions.length!==24)throw Error('Invalid archive host');
 // Ledger validates exact policy. Never call producer verifiers or grant XP during review.
 const policy=rules.map(r=>({...r,verify:()=>null}));
 const defs=new Map(definitions.map(d=>[d.definition.skill,d]));if(defs.size!==24||SKILLS.some(s=>!defs.has(s.id)))throw Error('Invalid definitions');
 const context=()=>{const c=readContext();return c?.scope===scope&&c.mode==='survival'&&c.writable===true&&c.inCombat===false&&c.hostileEngagement===false;};
 const locked={read:()=>null,compareExchange:()=>false};
 const ledger=createDurableFixtureLedger({scope,rules:policy,storage:locked,readContext});
 let pending=null,busy=false,closed=false;
 async function validate(records){
  if(!boundedBackupRecords(records))throw Error('Capacity or duplicate keys');
  const map=new Map(records),used=new Set(),history=Object.create(null),claims=new Set();let receipts=0;
  const take=k=>{if(!map.has(k))throw Error('Missing record');used.add(k);return map.get(k);};
  const ledgerBytes=map.has('ledger')?take('ledger'):null;
  if(ledgerBytes!==null&&!bytes(ledgerBytes)||map.has('ledger')&&ledgerBytes===null)throw Error('Invalid ledger bytes');
  for(const r of policy){
   const prefix='producer|'+r.source+'|',variable=Object.hasOwn(r,'maxAmount'),cursor=map.has(prefix+'cursor')?take(prefix+'cursor'):0;
   if(!integer(cursor,0,MAX_RECORDS)||map.has(prefix+'cursor')&&cursor===0||receipts+cursor>MAX_RECORDS)throw Error('Invalid cursor');
   if(variable&&cursor>0){if(take(prefix+'format')!=='variable-v1')throw Error('Invalid format');}
   const amounts=[];for(let seq=1;seq<=cursor;seq++){
    const event=take(prefix+'event|'+seq);
    const semantic=variable?event?.semantic:event,amount=variable?event?.amount:r.amount;
    if(!id(semantic)||variable&&!exact(event,['semantic','amount'])||!integer(amount,1,variable?r.maxAmount:CAP)||claims.has(semantic))throw Error('Invalid event or duplicate claim');
    claims.add(semantic);
    if(take(prefix+'semantic|'+semantic)!==seq)throw Error('Invalid reverse index');
    const claim=take('claim|'+semantic);if(!exact(claim,['producer','sequence'])||claim.producer!==r.source||claim.sequence!==seq)throw Error('Invalid shared claim');
    amounts.push(amount);receipts++;
   }history[r.source]=amounts;
  }
  const v=ledger.reviewReceiptHistory(ledgerBytes,history);if(!v)throw Error('Ledger/outbox mismatch');
  for(const skill of SKILLS){
   const key='specialization|'+skill.id;if(!map.has(key))continue;
   const raw=take(key),d=defs.get(skill.id);if(!bytes(raw))throw Error('Invalid allocation');
   const level=experienceProgress(v.progress.xp[skill.id]).level;
   const {engine,status}=createProtectedFixtureSpecialization({scope,definition:d.definition,typedEffects:d.typedEffects,readContext,readLevel:()=>level,storage:{read:()=>raw,compareExchange:()=>false}});
   if((await status()).kind!=='ready'||!(await engine.read()).ok)throw Error('Invalid or sealed allocation');
  }
  if(map.has(FEEDBACK_KEY)){const raw=take(FEEDBACK_KEY);if(typeof raw!=='string'||!decodeFeedbackPreferences(scope,raw))throw Error('Invalid feedback preferences');}
  if(used.size!==map.size)throw Error('Unknown or orphaned record');
  const sources=Object.freeze(policy.map(r=>{const applied=v.progress.cursors[r.source],retained=history[r.source].length;return Object.freeze({source:r.source,skill:r.skill,applied,pending:retained-applied,retained});}));
  return Object.freeze({revision:v.progress.revision,xp:v.progress.xp,receipts,records:records.length,sources,applied:sources.reduce((n,r)=>n+r.applied,0),pending:sources.reduce((n,r)=>n+r.pending,0)});
 }
 async function exclusive(fn){if(busy||closed)return deny('busy-or-closed');busy=true;try{return await fn();}catch{return deny('invalid-or-unavailable');}finally{busy=false;}}
 return Object.freeze({
  // Bounded verified historical counts. No inferred cross-source order or timestamps.
  readHistory(){return exclusive(async()=>{const c=readContext();if(c?.scope!==scope)return deny('context');const read=storage.readHistoryRecords??storage.readBackupRecords,records=await read.call(storage),summary=await validate(records);if(closed||readContext()?.scope!==scope)return deny('context');return Object.freeze({ok:true,kind:'receipt-history',summary});});},
  exportBackup(){return exclusive(async()=>{if(!context())return deny('context');const records=await storage.readBackupRecords(),summary=await validate(records);if(closed||!context())return deny('context');return Object.freeze({ok:true,kind:'receipt-inclusive-fixture-backup',completeWorldBackup:false,bytes:encode(scope,records),summary});});},
  previewRestore(raw){return exclusive(async()=>{pending=null;if(!context())return deny('context');const records=decode(scope,raw),summary=await validate(records);if(closed||!context())return deny('context');const preview=Object.freeze({ok:true,kind:'read-only-recovery-preview',summary});pending={preview,records};return preview;});},
  confirmRestore(preview){return exclusive(async()=>{const ticket=pending;pending=null;if(!ticket||ticket.preview!==preview)return deny('invalid-preview');if(!context())return deny('context');
   // Storage owns empty-destination CAS and permanent archive guard. Never overwrite a current save.
   let ok;try{ok=await storage.restoreReadOnlyArchive(ticket.records);}catch{return deny('restore-outcome-unknown');}
   return ok===true?Object.freeze({ok:true,readOnly:true,summary:preview.summary}):deny('destination-not-empty-or-context');
  });},
  close(){closed=true;pending=null;}
 });
}
