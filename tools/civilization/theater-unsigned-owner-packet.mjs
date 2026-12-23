import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex'),pin=/^[0-9a-f]{64}$/;
const raw=async(path,expected)=>{assert(pin.test(expected),'Missing exact owner artifact pin');const bytes=await readFile(path);assert.equal(sha(bytes),expected,'Changed owner artifact '+path);return bytes;};

// Completeness and byte custody only. Stock verifier already produced receipts;
// root still owns an independent evidence review, exact current-build check and write.
export async function openTheaterUnsignedOwnerPacket(dir,review,expectedTicketSha256){
 assert.equal(review.schema,'mythwrought.ordinary-theater-unsigned-owner-packet.v1');
 assert.equal(review.state,'ready-for-independent-owner-review');
 assert.equal(review.ticketSha256,expectedTicketSha256);
 assert.equal(review.authority,false);assert.equal(review.writerInvoked,false);
 assert(/^[0-9a-f]{40}$/.test(review.frozenBuild?.commit)&&pin.test(review.frozenBuild?.seal)&&pin.test(review.frozenBuild?.approvals));
 const artifact=h=>raw(join(dir,'artifacts',h),h),receipt=(name,h)=>raw(join(dir,name),h);
 const entry=JSON.parse(await receipt('entry.unsigned.json',review.entrySha256));
 const prefab=JSON.parse(await receipt('prefab.unsigned.json',review.prefabReceiptSha256));
 const prefabArtifact=JSON.parse(await artifact(review.prefabArtifactSha256));
 assert.deepEqual(prefab.subject,prefabArtifact.subject);
 for(const k of ['canonicalId','sourceVersion','role','placementContractSha256','prefabDependenciesSha256'])assert.equal(entry[k],prefab.subject[k]);
 assert.equal(prefabArtifact.rendererScope.seal,review.frozenBuild.seal);
 assert.equal(prefabArtifact.source?.payloadSha256,entry.sourceVersion);await artifact(entry.sourceVersion);
 assert.equal(prefabArtifact.exportedVisuals?.views,6);assert.deepEqual(JSON.parse(await artifact(prefabArtifact.exportedVisuals.sha256)),review.siteEvidence.map(e=>e.visuals));
 for(const ref of Object.values(prefab.evidence))assert.equal(ref.artifactSha256,review.prefabArtifactSha256);
 assert(review.siteEvidence.length===2&&review.siteReceiptSha256.length===2&&review.expectedScopes.length===2);
 assert.notEqual(review.expectedScopes[0].seed,review.expectedScopes[1].seed);
 assert.deepEqual(prefabArtifact.rendererScope.reports,review.siteEvidence.map(e=>e.report));
 for(const [i,e] of review.siteEvidence.entries()){
  const site=JSON.parse(await receipt('site'+(i+1)+'.unsigned.json',review.siteReceiptSha256[i]));
  assert.deepEqual(e.scope,review.expectedScopes[i]);assert.deepEqual(site.scope,e.scope);assert.deepEqual(site.subject,prefab.subject);
  assert.equal(e.scope.runtimeDependenciesSha256,review.frozenBuild.seal);
  const refs={bearing:e.pair,road:e.pair,gameplay:e.report,settingsSave:e.report,offlineRecovery:e.cold};
  for(const [check,h] of Object.entries(refs)){assert.deepEqual(site.evidence[check],{assertion:check,artifactSha256:h});await artifact(h);}
  const dep=JSON.parse(await artifact(e.capturedDeposit)),obs=JSON.parse(await artifact(e.capturedObservation));
  assert.equal(dep.ticketSha256,review.ticketSha256);assert.equal(obs.ticketSha256,review.ticketSha256);
  assert.equal(dep.slotIndex,i);assert.equal(obs.slotIndex,i);assert.equal(dep.authority,false);assert.equal(obs.authority,false);
  assert.equal(dep.ordinarySha256,e.pair);assert.equal(dep.summarySha256,e.summary);assert.equal(dep.requestSha256,e.request);
  assert.equal(obs.reportSha256,e.report);
  assert.deepEqual(dep.scope,{site:e.scope.site,seed:e.scope.seed,generator:e.scope.generator});
  await artifact(e.request);await artifact(e.summary);
  assert.deepEqual(Object.keys(e.visuals).sort(),['front','inside','returned']);for(const h of Object.values(e.visuals))await artifact(h);
 }
 return {state:'complete-unsigned-root-review-packet',authority:false,writerInvoked:false};
}
