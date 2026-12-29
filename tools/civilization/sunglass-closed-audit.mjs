// Pure verifier for pinned, post-close observations only. The producer parses
// physical History, SNSS sessions, active LevelDB tables and the current WAL.
// The caller must independently pin the producer, observations and raw evidence.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const eq=assert.deepStrictEqual;
const sha=b=>createHash('sha256').update(b).digest('hex');
// Same byte fingerprint as src/persistence.mjs. Keep this module standalone.
function saveFingerprint(raw){
  if(typeof raw!=='string')throw Error('Invalid save bytes');
  let h=2166136261;
  for(let i=0;i<raw.length;i++)h=Math.imul(h^raw.charCodeAt(i),16777619);
  return (h>>>0).toString(16).padStart(8,'0');
}
const schema='lane08.sunglass.corrective.closed.v1';
const custPins={A2:'dc8c4a36625ce0a13ee3cbd97fdb0660787f6c44a5469890e24ba3aa6276202a',B:'4ad58ac83e3c176fd970b571afad1b4c33907ce6ac68b3763c5e6383ad42fecf'};
const walPin='63bd57d2d3fe6d43efdfa9f0d0ca3e9c7382230a43cd1b6234d6784121d1a476';
function pinned(load,path,digest){
  const bytes=load(path);
  assert(Buffer.isBuffer(bytes)||bytes instanceof Uint8Array,'expected pinned evidence bytes');
  const b=Buffer.from(bytes);eq(sha(b),digest,path);return b;
}
function source(leg,load){
  assert(['A2','B'].includes(leg));
  const key='sunglass-'+leg;
  const c=JSON.parse(pinned(load,'typed/'+key+'-custody.json',custPins[leg]));
  const w=JSON.parse(pinned(load,'typed/closed-workdays.json',walPin)).sites[key];
  eq([c.archiveSha256,c.tarSha256],[w.archiveSha256,w.tarSha256]);
  const service=key+'-service/',r=JSON.parse(pinned(load,service+'report.json',c.reportSha256));
  const initial=pinned(load,service+'workday.json',w.initialSha256);
  eq(initial,pinned(load,service+'cold-workday.json',w.initialSha256));eq(w.initialSha256,r.workdaySha256);
  eq(w.name,'_'+c.origin+'\x00\x01mythwrought-mountain-v8-isolated-v1:mythwrought-civ-'+r.scope.site+':desert-sunglass-workday-v1:'+r.scope.seed);
  const state=workday(Buffer.from(JSON.stringify(w.closedEnvelope)));
  const started=workday(initial);
  eq([w.closedSha256,w.initialWait,w.closedWait],[sha(JSON.stringify(w.closedEnvelope)),started.movement.wait,state.movement.wait]);
  eq(state,{...started,movement:{...started.movement,wait:w.closedWait}});
  eq([state.id,state.placement,state.handoff],[r.workerId,r.placementSha256,r.handoff]);
  const pins=c.sessionFiles??[...c.sessions.map(s=>[s.name,s.sha256]),
    ['Tabs_13443015238021912','eecea9d079ab9881fc3bfa7e1b60afcc9fa4f85713285114918fc72bb995415c'],
    ['Tabs_13443015467505999','8e2f4b23d7fb697634b851e4856e1d3984f3f8e4592587bec449ed17476f34be']];
  return {c,w,state,pins,reference:{key,origin:c.origin,archiveSha256:c.archiveSha256,tarSha256:c.tarSha256,
    reportSha256:c.reportSha256,custodySha256:custPins[leg],workdaysSha256:walPin,
    initialSha256:w.initialSha256,initialWait:w.initialWait,closedSha256:w.closedSha256,closedWait:w.closedWait,
    originalLedgerSha256:r.ledgerSha256,name:w.name,originalClosedState:state}};
}
function workday(bytes){
  const e=JSON.parse(bytes);eq(e.checksum,saveFingerprint(e.payload));
  eq(Buffer.from(JSON.stringify(e)),bytes);
  return JSON.parse(e.payload);
}
function digest(v){assert.match(v,/^[a-f0-9]{64}$/)}
function checkRole(row,ref,pristine){
  const {w}=ref;
  const files=new Map(row.files.map(f=>[f.name,f]));
  eq(files.size,row.files.length);
  for(const f of row.files){digest(f.sha256);assert(Number.isSafeInteger(f.bytes)&&f.bytes>=0)}
  assert.match(row.manifest,/^MANIFEST-\d+$/);assert.match(row.walName,/^\d+\.log$/);
  for(const name of ['CURRENT',row.manifest,...row.tables,row.walName])assert(files.has(name));
  if(pristine){
    eq([row.walName,row.container,row.seq,row.lastSequence],[w.member.split('/').at(-1),w.member.split('/').at(-1),w.seq,w.lastSequence]);
    eq(files.get(row.walName).sha256,w.walSha256);
  }
  assert(Number.isSafeInteger(row.lastSequence)&&row.lastSequence>=w.lastSequence);
  let prev=0;
  for(const v of row.versions){
    assert(Number.isSafeInteger(v.seq)&&v.seq>prev&&v.seq<=row.lastSequence);
    assert(v.container===row.walName||row.tables.includes(v.container));
    if(v.seq>=w.seq)eq(v.sha256,w.closedSha256,'unexpected corrective workday write');
    prev=v.seq;
  }
  eq(row.versions.at(-1),{container:row.container,seq:row.seq,sha256:row.sha256});assert(row.seq>=w.seq);
  const bytes=Buffer.from(JSON.stringify(row.envelope)),state=workday(bytes);
  eq([row.sha256,row.wait],[sha(bytes),state.movement.wait]);
  eq([row.sha256,row.wait,state],[w.closedSha256,w.closedWait,ref.state],'closed workday differs');
}
function checkSessions(files,ref){
  eq(files.map(f=>[f.name,f.sha256]),ref.pins);
  eq(files.filter(f=>f.name.startsWith('Session_')).map(({modifiedMs,...r})=>r),
    ref.c.sessions.map(({archiveMtimeSecond,...r})=>r));
}
function fresh(rows,pair,index,ref,archived=false){
  const {c}=ref,url=c.origin+'/?alpha-preview',visit=rows[index];
  const t=visit.visitUs;
  eq(visit,{id:index+1,url,visitUs:t,core:1});
  assert(Number.isSafeInteger(t)&&t>rows[index-1].visitUs);
  eq(pair.length,2);
  for(const [j,file] of pair.entries()){
    assert.match(file.name,j?/^Tabs_\d{17}$/:/^Session_\d{17}$/);
    digest(file.sha256);assert(Number.isSafeInteger(file.bytes)&&file.bytes>8);
    assert(!ref.pins.some(([name,h])=>file.name===name||file.sha256===h));
    const created=Number(BigInt(file.name.split('_')[1])-11644473600000000n);
    // SNSS files can be created after the navigation, at the first flush.
    const upper=(file.modifiedMs+(archived&&file.modifiedMs%1000===0?1000:2))*1000;
    assert(created>rows[index-1].visitUs&&created<upper,'stale session file');
    if(!j){eq(file.visits,[url]);assert(t<upper)}
    else assert(file.visits.every(v=>v===url));
  }
}
const phases=['save','cold','visual'];
const pins=list=>list.map(({name,sha256})=>[name,sha256]);
const sec=list=>list.map(({modifiedMs,...r})=>({...r,mtimeSecond:Math.floor(modifiedMs/1000)}));
function verifyAudit(a,prior,window,ref){
  const {leg,phase,original,closed}=a;
  eq([a.schema,a.reference,a.writerApproval,a.unchangedAfterRead],[schema,ref.reference,false,true]);
  const index=phases.indexOf(phase);assert(index>=0);
  eq(original.history,ref.c.history);checkSessions(original.sessions,ref);
  checkSessions(closed.originalSessions,ref);
  checkRole(original.role,ref,true);checkRole(closed.role,ref,false);
  digest(closed.history.sha256);assert.notEqual(closed.history.sha256,original.history.sha256);
  const rows=closed.history.rows;
  eq(rows.length,4+index);eq(rows.slice(0,3),ref.c.history.rows);
  const sessions=[closed.saveSessions,closed.coldSessions];
  assert(sessions.slice(index).every(x=>!x));
  const all=[...sessions.slice(0,index),closed.sessions];
  eq(new Set(all.flat().map(f=>f.name)).size,all.length*2);
  eq(new Set(all.map(pair=>pair[0].sha256)).size,all.length);
  for(const [i,pair] of all.entries()){
    fresh(rows,pair,3+i,ref,i<index);
    if(i<index)assert(pair[0].modifiedMs*1000<rows[4+i].visitUs);
  }
  if(prior){
    assert(index>0);eq([prior.leg,prior.phase],[leg,phases[index-1]]);verifyAudit(prior,null,null,ref);
    eq(prior.original,original);
    // The delta archive uses plain tar, preserving mtimes to seconds.
    eq(sec(prior.closed.sessions),sec(all[index-1]));
    if(index===2)eq(sec(prior.closed.saveSessions),sec(all[0]));
    eq(prior.closed.history.rows,rows.slice(0,-1));
    assert.notEqual(prior.closed.history.sha256,closed.history.sha256);
    assert(prior.closed.role.lastSequence<=closed.role.lastSequence);
    assert(prior.closed.role.seq<=closed.role.seq);
  }
  eq(a.visitUs,rows.at(-1).visitUs);
  if(window){
    const {openMs,closedMs}=window;
    assert(Number.isSafeInteger(openMs)&&Number.isSafeInteger(closedMs)&&openMs<=closedMs);
    assert(openMs*1000<=a.visitUs&&a.visitUs<(closedMs+1)*1000,'visit outside measured launch');
  }
  return true;
}
// Cross-check an independently pinned corrective report, including the claimed
// launch window, which the filesystem cannot establish on its own.
export function verifyBoundAudit(a,r,prior,load){
  const {reference:x,closed,phase}=a;
  assert(phase==='save'?!prior:!!prior);
  verifyAudit(a,prior,r,source(a.leg,load));
  eq([r.phase,r.leg,r.key,r.verified,r.workdayReplayed,r.workdayEvents,r.errors],[phase,a.leg,x.key,true,false,[],[]]);
  eq([r.initialWorkdaySha256,r.workdaySha256,r.ledgerSha256,r.savedMovement],[x.initialSha256,x.closedSha256,x.originalLedgerSha256,x.originalClosedState.movement]);
  eq([r.originalFileSha256,r.archiveSha256,r.tarSha256,r.walPin],[x.reportSha256,x.archiveSha256,x.tarSha256,x.workdaysSha256]);
  eq([r.historyBefore,r.historyAfter],[prior?.closed.history.sha256??a.original.history.sha256,closed.history.sha256]);
  eq(r.sessionFiles,pins(closed.sessions));
  eq(r.copiedSessionIsolation.files,pins(closed[({save:'original',cold:'save',visual:'cold'})[phase]+'Sessions']));
  eq(r.navigation,[{url:x.origin+'/?alpha-preview',method:'GET'}]);
  eq([r.beforeOrigin,r.afterOrigin,r.afterClosure],Array(3).fill('ECONNREFUSED'));
  eq(r.saveInvoked,phase==='save');
  return true;
}
