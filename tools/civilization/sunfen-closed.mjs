// Portable custody side of the Sunfen cold visual supplement. Never rewrites a report.
// stock must be the canonical known-cold-custody and persistence modules.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const eq=assert.deepEqual;
const pins={
  A:{
    report:'faefc0fea0c6cdd63d4f5090f565b1f2f8f5204067fb665f700dd04d80f50020',
    auth:'e2d5da6940d8497b6a02f05a62304459853a2870f7bb6dfc3c8597edc1a32228',
    closed:'4478fa9db84c4d30a02349a4e925ec0e9c246830c214dff6f386c69508d6c882',
    tree:'2ecacf2bee08eb3d75b045f0fff866c93e088d959aaa000b197ba639d0a84208',
    file:'Default/Local Storage/leveldb/000004.log',
  },
  B:{
    report:'2a54ed489e15c49f3bbb944d7df0a49dd9908499d424249b15c29ca7473fdae3',
    auth:'fa6f5bd5e8947f332fa8a378854b9a2633fd42082d7c47322f53aa8c13d6b371',
    closed:'2f7afa412a5ba53fe9013fab026aef43f36f38b281bff7da671c90a5ebd769ba',
    tree:'5b56efccf6ae9a5eb27fb7391d059b1f2d6d9c60c25f8dc0e969b6870bbc1c26',
    file:'Default/Local Storage/leveldb/000008.log',
  },
};
export function verifyClosed(k,auth,reportBytes,closureBytes,{checkKnownColdCustody,saveFingerprint}) {
  assert(k==='A'||k==='B');
  const bound=pins[k],{profile,audit,pins:files}=auth;
  eq(auth.schema,'mythwrought.sunfen.closed.v1'); eq(auth.site,k);
  eq(sha(reportBytes),bound.report,'not the retained Sunfen report');
  const r=JSON.parse(reportBytes);
  eq(files['report.json'],bound.report);
  eq(auth.origin,r.custody.origin);
  eq(r.source,'r1:greenhouse:temperate:large:004');
  eq(files['original-source.json'],r.plot.sourceVersion);
  eq(r.sourceVersion,r.plot.sourceVersion);
  eq(r.plot.canonicalId,r.source);
  eq(files['pair.json'],r.pairSha256);
  eq(files['private-manifest.json'],r.manifestSha256);
  eq(files['visit-audit.json'],r.visitAuditSha256);
  eq(sha(JSON.stringify(audit,null,2)+'\n'),r.visitAuditSha256);
  checkKnownColdCustody(r.custody,audit);
  for (const [file,digest] of Object.entries(r.screenshots))eq(files[file],digest);
  eq(r.saved,'World edits verified and saved');
  eq(r.cold.originState,'ECONNREFUSED');
  eq(r.cold.offline,true); eq(r.cold.sameWorker,true); eq(r.cold.exactOwners,true);
  eq(r.cold.worker.restored,true); eq(r.cold.worker.actor.grounded,true);
  for (const key of ['ledger','workday']) {
    eq(files[key+'.json'],files['cold-'+key+'.json']);
    eq(files[key+'.json'],r[key+'Sha256']);
    eq(files[key+'.json'],r.cold[key+'Sha256']);
  }
  eq(profile.rows.length,profile.files);
  const indexed=new Map(profile.rows.map(([path,bytes,digest])=>[path,{bytes,digest}]));
  eq(indexed.size,profile.files);
  eq(profile.rows.reduce((total,row)=>total+row[1],0),profile.bytes);
  eq(indexed.get('Default/History').digest,audit.documentHistory.sha256);
  for (const {name,bytes,sha256} of audit.sessions)eq(indexed.get('Default/Sessions/'+name),{bytes,digest:sha256});
  assert(indexed.has(auth.ledgerLog)&&indexed.has(bound.file));
  eq(sha(JSON.stringify(profile.rows)),profile.sha256);
  eq(profile.sha256,bound.tree);
  eq(sha(JSON.stringify(auth)+'\n'),bound.auth);
  // The already closed browser advanced its wait timer after the original
  // cold assertion. Bind those exact bytes and rederive the earlier handoff
  // using the original movement and the production checksum, without writes.
  const wrap=JSON.parse(closureBytes);
  eq(saveFingerprint(wrap.payload),wrap.checksum);
  const w=JSON.parse(wrap.payload);
  eq(w.handoff,r.cold.handoff);
  eq(w.placement,r.placementSha256);
  eq(w.id,r.cold.worker.id);
  eq(w.movement,{...r.savedMovement,wait:w.movement.wait});
  assert(Number.isFinite(w.movement.wait)&&w.movement.wait>r.savedMovement.wait);
  const payload=JSON.stringify({...w,movement:r.savedMovement});
  eq(sha(JSON.stringify({payload,checksum:saveFingerprint(payload)})),r.workdaySha256);
  eq(sha(closureBytes),bound.closed,'not the exact profile closure');
  return auth;
}
