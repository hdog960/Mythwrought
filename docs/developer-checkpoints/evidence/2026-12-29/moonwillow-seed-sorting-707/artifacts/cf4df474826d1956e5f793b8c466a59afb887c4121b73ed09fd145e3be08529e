// The A2 interior copy starts from the preserved original. It is not a save,
// a new qualification, or a continuation of any later observer profile.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {source} from '../../q1472/audit/portable.mjs';
const eq=assert.deepStrictEqual;
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin=v=>assert.match(v,/^[a-f0-9]{64}$/);
export const schema='lane08.q1475.moonwillow-A2.interior-closed.v1';
const sessionPins=files=>files.map(f=>[f.name,f.sha256]);
const chromeUs=name=>Number(BigInt(name.split('_')[1])-11644473600000000n);
export function verifyPhysical(a,load){
  const {reference:x,w}=source('A2',load);
  eq([a.schema,a.leg,a.phase,a.reference,a.unchangedAfterRead,a.writerApproval],[schema,'A2','interior',x,true,false]);
  const {original,closed,wal}=a;
  eq(original,w.profile);eq(closed.originalSessions,original.sessions);
  eq(Object.keys(closed).sort(),['history','ledger','originalSessions','role','sessions']);
  const url=x.origin+'/?alpha-preview';
  eq(closed.history.rows,[...original.history.rows,{id:4,url,visitUs:a.visitUs,core:1}]);
  assert(Number.isSafeInteger(a.visitUs)&&a.visitUs>original.history.rows.at(-1).visitUs);
  pin(closed.history.sha256);assert.notEqual(closed.history.sha256,original.history.sha256);
  eq(closed.sessions.length,2);
  for(const [i,s] of closed.sessions.entries()){
    assert.match(s.name,i?/^Tabs_\d{17}$/:/^Session_\d{17}$/);
    assert(Number.isSafeInteger(s.bytes)&&s.bytes>8&&Number.isFinite(s.modifiedMs));
    pin(s.sha256);assert(!original.sessions.some(t=>s.name===t.name||s.sha256===t.sha256));
    const created=chromeUs(s.name),end=(s.modifiedMs+2)*1000;
    assert(created>original.history.rows.at(-1).visitUs&&created<=end);
    if(i===0){eq(s.visits,[url]);assert(a.visitUs<end)}
    else assert(s.visits.every(v=>v===url));
  }
  eq(closed.role.walName,original.role.walName);
  const active=closed.role.files.find(f=>f.name===closed.role.walName);
  const prior=original.role.files.find(f=>f.name===original.role.walName);
  eq(closed.role.files.filter(f=>f.name!==active.name),original.role.files.filter(f=>f.name!==prior.name));
  for(const [k,h,n,after] of [['role',prior.sha256,prior.bytes,active.sha256],['ledger',original.ledger.walSha256,16081,closed.ledger.walSha256]]){
    const entry=wal[k];
    eq([entry.originalSha256,entry.originalBytes,entry.prefixSha256,entry.closedSha256],[h,n,h,after]);
    assert(Number.isSafeInteger(entry.closedBytes)&&entry.closedBytes>=n);
    eq(entry.appendedBytes,entry.closedBytes-n);pin(after);pin(entry.appendedSha256);
    if(!entry.appendedBytes){eq(after,h);eq(entry.appendedSha256,sha(Buffer.alloc(0)))}
    else assert.notEqual(after,h);
  }
  eq(active.bytes,wal.role.closedBytes);
  eq(closed.ledger,{...original.ledger,walSha256:wal.ledger.closedSha256},'active ledger or manifest changed');
  assert(Number.isSafeInteger(closed.role.lastSequence)&&closed.role.lastSequence>=original.role.lastSequence);
  eq(closed.role.versions,original.role.versions,'closed workday key rewritten');
  eq(closed.role,{...original.role,files:closed.role.files,lastSequence:closed.role.lastSequence},'changed closed workday bytes');
  eq(sha(JSON.stringify(closed.role.envelope)),w.closedSha256);
  return true;
}
export function verifyBoundAudit(a,r,load){
  verifyPhysical(a,load);
  const x=a.reference,{closed}=a;
  const original=load('q1463/moonwillow-A2-service/report.json');eq(sha(original),x.reportSha256);
  const prior=JSON.parse(Buffer.from(original)),url=x.origin+'/?alpha-preview';
  eq([r.schema,r.phase,r.leg,r.key,r.verified],['lane08.q1475.moonwillow.interior.v1','interior','A2',x.key,true]);
  eq([r.saveInvoked,r.workdayReplayed,r.trades,r.workdayEvents,r.errors,r.poolCredit],[false,false,[],[],[],false]);
  if(r.saveClicks!==undefined)eq(r.saveClicks,[]);
  eq([r.scope,r.plot,r.role,r.workerId,r.pairSha256,r.sourceContractSha256,r.handoff],[prior.scope,prior.plot,prior.role,prior.workerId,prior.pairSha256,prior.sourceContractSha256,prior.handoff]);
  eq([r.initialWorkdaySha256,r.workdaySha256,r.ledgerSha256,r.savedMovement],[x.initialSha256,x.closedSha256,x.originalLedgerSha256,x.originalClosedState.movement]);
  eq([r.originalFileSha256,r.archiveSha256,r.tarSha256,r.walPin,r.closedAuditSha256],[x.reportSha256,x.archiveSha256,x.tarSha256,x.workdaysSha256,x.custodySha256]);
  eq([r.historyBefore,r.historyAfter],[a.original.history.sha256,closed.history.sha256]);
  eq(r.sessionFiles,sessionPins(closed.sessions));eq(r.copiedSessionIsolation.files,sessionPins(closed.originalSessions));
  eq(r.navigation,[{url,method:'GET'}]);
  eq([r.beforeOrigin,r.afterOrigin,r.afterClosure],Array(3).fill('ECONNREFUSED'));
  assert(Number.isSafeInteger(r.openMs)&&Number.isSafeInteger(r.closedMs)&&r.openMs<r.closedMs);
  assert(a.visitUs>=r.openMs*1000&&a.visitUs<(r.closedMs+1)*1000);
  for(const s of closed.sessions)assert(chromeUs(s.name)>=r.openMs*1000&&s.modifiedMs<r.closedMs+2);
  assert(r.custodyEvents.length>=2);
  eq(r.custodyEvents[0].tag,'restored');eq(r.custodyEvents.at(-1).tag,'pre-close');
  let previous=r.openMs;
  for(const e of r.custodyEvents){
    eq([e.role,e.ledger,e.physical,e.state.trade,e.state.actor.id,e.state.actor.completedCycles],[x.closedSha256,x.originalLedgerSha256,prior.warmOwners,false,prior.workerId,1]);
    assert(e.atMs>previous&&e.atMs<=r.closedMs);previous=e.atMs;
  }
  return true;
}
