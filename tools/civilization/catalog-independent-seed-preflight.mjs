import assert from 'node:assert/strict';
import fs from 'node:fs';
// Run before any independent site scan or installed proof. Reads the exact queue,
// writes no data and cannot grant qualification. The typed owner still checks all proof.
export function assertIndependentSeed(queue, canonicalId, sourceVersion, proposedSeed) {
  assert(Number.isSafeInteger(proposedSeed),'A concrete stock seed is required before dispatch');
  const row=queue.rows.find(r=>r.id===canonicalId&&r.version===sourceVersion);
  assert(row,'Exact queued source is required before a second-site dispatch');
  const established=(row.siteProspects??[]).filter(p=>Number.isSafeInteger(p.seed)&&p.nativePairSha256&&/native and .*installed|native and actual installed|first site verified/i.test(p.state??''));
  const excluded=[...new Set(established.map(p=>p.seed))];
  assert(excluded.length>0,'First verified native/installed receipt is required');
  assert(!excluded.includes(proposedSeed),'Second qualification must use a distinct seed; do not launch installed proof on a previously verified seed');
  return {canonicalId,sourceVersion,proposedSeed,excludedSeed:excluded,grantsAuthority:false};
}
if(process.argv[2]) {
  const [queuePath,id,version,seed]=process.argv.slice(2);
  console.log(JSON.stringify(assertIndependentSeed(JSON.parse(fs.readFileSync(queuePath)),id,version,Number(seed))));
}