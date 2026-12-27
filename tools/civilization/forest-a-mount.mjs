// No authority is inferred from the sealed pair. Root supplies the current private
// claim snapshot and matching archive independently of the visual candidate.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sha} from './shop-cohort-roles.mjs';
import {retainedForestJob} from './forest-a-archive.mjs';
import {forestRows} from './shop-cohort-native.mjs';
import {createPrestigeOwnerIndex,nativeOwnerGeometry,validateOwnerSnapshot} from './prestige-owner-claims.mjs';
import {assetName,checkShopBuild,production} from './reviewed-shop-cohort.mjs';
import {visualManifest} from './forest-a-plan.mjs';
const same=assert.deepStrictEqual,hex=/^[a-f0-9]{64}$/;
export const runner='tests/civ-forest-a-mount.mjs';
export const mountSchema='mythwrought.forest-a-fresh-native-visual.v1';
export const decisionPin='c8c19951e0b4841e7fb058ab10b7c947466a5b6e78e29473283fe3f950e3cdc3';
export const readLocal=p=>readFileSync(new URL('../../'+p,import.meta.url));
export const runnerPin=()=>sha(readLocal(runner));
export const visualOnly=Object.freeze({visualOnly:true,originalProfile:false,restoredSave:false,
  roleInvoked:false,tradeInvoked:false,saveInvoked:false,workdayReplayed:false,offlineRecoveryVerified:false,
  jobReady:false,verified:false,admitted:false,candidateOnly:true,imageReviewPending:true});
export function parentPins(j){
  return {role:j.role,scope:j.scope,plot:j.plot,expected:j.expected,workerId:j.workerId,
    contractSha256:j.site.subject.placementContractSha256,ownerReceiptSha256:j.ownerPin,typedSha256:j.receiptPin,
    jobReportSha256:j.pins.report,coldAuditSha256:j.pins.coldAudit,ledgerSha256:j.pins.ledger,workdaySha256:sha(j.workday),
    pairSha256:j.pins.pair,nativeSha256:j.pins.native,originalManifestSha256:j.pins.manifest};
}
export function checkAOwner(job,port){
  assert(port,'Independent A owner check required');
  const {queueRevision,commit,snapshotSha256,archiveSha256,claimSha256}=port;
  assert(Number.isSafeInteger(queueRevision)&&queueRevision>=1163,'Stale Forest A owner snapshot');
  assert.match(commit??'',/^[0-9a-f]{40}$/);
  for(const pin of [snapshotSha256,archiveSha256,claimSha256])assert.match(pin??'',hex);
  const bytes=Buffer.from(port.snapshotBytes),pairs=Buffer.from(port.archiveBytes);
  same([sha(bytes),sha(pairs)],[snapshotSha256,archiveSha256],'Unpinned owner input');
  const ownerSnapshot=JSON.parse(bytes),archive=JSON.parse(pairs);
  validateOwnerSnapshot(ownerSnapshot,queueRevision);
  same([ownerSnapshot.registry.commit,archive.schema,archive.commit,archive.queueRevision,archive.snapshotSha256],
    [commit,'mythwrought.owner-pairs.v1',commit,queueRevision,snapshotSha256],'Wrong owner export');
  const index=createPrestigeOwnerIndex({ownerSnapshot,queueRevision,ownerPairs:archive.rows,snapshotSha256,archiveSha256});
  const {input,entry}=job;
  const result=index.recheck(input.pairBytes,entry.placement,claimSha256);
  const {institutionRoad}=JSON.parse(input.nativeBytes).results[0].accepted;
  same(result.candidate,nativeOwnerGeometry(JSON.parse(input.pairBytes),entry.placement,
    institutionRoad?.network?.flat()??institutionRoad?.course));
  const c=result.candidate;
  same([job.scope,job.plot],[{seed:c.seed,site:c.site,generator:'mythwrought-world-ascension-v120'},
    {canonicalId:c.owner,sourceVersion:c.version,origin:c.origin,turns:c.turns}],'Changed owner world or plot');
  same([result.self.receiptSha256,result.self.nativeReportSha256,result.self.pairSha256],
    [job.ownerPin,job.pins.native,job.pins.pair],'Wrong archived job owner');
  same([result.state,result.existing.length,result.conflicts,result.unresolved,result.hints],
    ['pending-root-reservation',1,[],[],[]],'Overlapping or unresolved A owner');
  return {queueRevision,commit,snapshotSha256,archiveSha256,claimSha256,
    geometrySha256:result.geometrySha256,self:result.self,grantsPlacementAuthority:false};
}

// Authenticate the staged catalog against both A native pins, even though each
// fresh profile mounts only one archived pair and has no historical ledger.
export async function openForestBuild(role,read){
  const manifestBytes=await read('nonblock-stage-assets.json',visualManifest);
  assert.equal(sha(manifestBytes),visualManifest,'Unreviewed visual manifest');
  const {assets}=JSON.parse(manifestBytes);
  const decision=await read(production+'decision.json',decisionPin);
  assert.equal(sha(decision),decisionPin,'Wrong pending build');
  const files=[production+'production-approvals.json.gz',...forestRows.map(assetName)];
  const [approval,...archives]=await Promise.all(files.map(p=>read(p,assets['./'+p])));
  const jobs=await Promise.all(['blacksmith','butcher'].map(retainedForestJob));
  const request={rows:forestRows,plots:jobs.map(j=>j.plot),members:jobs.map(j=>({contract:j.entry.placement,
    contractSha256:j.site.subject.placementContractSha256,nativeSha256:j.pins.native}))};
  const sources=checkShopBuild(request,assets,decision,approval,archives);
  for(const [i,j]of jobs.entries()){
    same(sources[i],j.input.sourceBytes,'Wrong staged original');
    same(sha(archives[i]),JSON.parse(j.input.manifestBytes).assets['./'+assetName(j.plot)],'Different compressed original');
  }
  const job=jobs.find(j=>j.role===role);
  assert(job,'Unregistered Forest role');
  return {job,manifestBytes,assets,files:[manifestBytes,decision,approval,...archives]};
}

// No imported wallet, merchant offer, stock action, service, payment or refill
// belongs in this profile. The two native receipt bytes must match the original.
export function checkMountLedger(job,bytes){
  const doc=JSON.parse(bytes),prior=JSON.parse(job.readArtifact(job.pins.ledger));
  same([doc.version,doc.scope,doc.revision,doc.receipts.map(r=>r.request.source)],
    [1,prior.scope,2,['civ:placement','civ:road']],'Not an isolated visual ledger');
  same(doc.receipts,prior.receipts.slice(0,2),'Different placement or road receipt');
  same([doc.state,sha(bytes)],[JSON.stringify({settlement:job.scope.site}),job.role==='blacksmith'?
    '8f9896e644a59db0162f95c4d594d470bc90d6aa6fc9cc134e5ca991042798fa':
    'ddf55639a6077a64f2ec3c5e123c97ae748ecdd32f1938b11815cee7e9758216'],'Different pristine mount ledger');
  assert.notEqual(sha(bytes),job.pins.ledger);
  return sha(bytes);
}
