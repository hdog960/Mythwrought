import assert from'node:assert/strict';
import {createHash} from'node:crypto';
import {createPrestigeOwnerIndex} from './prestige-owner-claims.mjs';
import {verifyReviewedGeneralStoreJob} from './reviewed-general-store.mjs';
const sha=b=>createHash('sha256').update(Buffer.isBuffer(b)?b:JSON.stringify(b)).digest('hex'),hex=/^[a-f0-9]{64}$/;
const mandatory=['pair','native','manifest','report','ledger','workdays','coldAudit','front','counter','coldCounter','source','contract'];
// Read-only permission to capture additional images of an independently verified historical role.
// This function cannot issue a job, change placement, or grant admission.
export async function prepareRetainedShopVisualOnly({authorization,scope,plot,classification,biome,occupation,ware,placed,pairBytes,nativeBytes,ownerSnapshotBytes,ownerArchiveBytes,readArtifact}) {
 assert.equal(authorization.schema,'mythwrought.retained-shop-visual-only.v1');
 assert.equal(authorization.operation,'visual-only');assert.equal(authorization.roleReplay,false);assert.equal(authorization.trade,false);assert.equal(authorization.save,false);
 assert.deepEqual(authorization.subject,{canonicalId:plot.canonicalId,sourceVersion:plot.sourceVersion,classification,biome,occupation,ware,scope,origin:plot.origin,turns:plot.turns});
 assert.equal(typeof readArtifact,'function');
 const {pins,ownership}=authorization;for(const k of mandatory)assert.match(pins[k],hex,'Missing archived '+k);
 assert.equal(pins.pair,sha(pairBytes));assert.equal(pins.native,sha(nativeBytes));assert.equal(pins.source,plot.sourceVersion);
 assert.match(ownership.snapshotSha256,hex);assert.match(ownership.archiveSha256,hex);assert.match(ownership.claimSha256,hex);
 assert.equal(sha(ownerSnapshotBytes),ownership.snapshotSha256);assert.equal(sha(ownerArchiveBytes),ownership.archiveSha256);
 const snapshot=JSON.parse(ownerSnapshotBytes),archive=JSON.parse(ownerArchiveBytes);
 assert.equal(snapshot.registry.commit,ownership.head);assert.equal(snapshot.queueRevision??snapshot.revision,ownership.revision);
 const store=new Map();for(const k of mandatory){const bytes=await readArtifact(pins[k]);assert(Buffer.isBuffer(bytes)&&sha(bytes)===pins[k],'Missing or changed archived '+k);store.set(pins[k],bytes);}
 const contract=JSON.parse(store.get(pins.contract));assert.equal(contract.canonicalId,plot.canonicalId);assert.equal(contract.sourceVersion,plot.sourceVersion);
 assert.deepEqual(JSON.parse(store.get(pins.pair)),JSON.parse(pairBytes));assert.deepEqual(JSON.parse(store.get(pins.native)),JSON.parse(nativeBytes));
 const {placement,paving}=JSON.parse(pairBytes),priorScope={...scope,classification,biome,origin:plot.origin,turns:plot.turns,placementAuthority:'ordinary',servicePath:'ordinary',baselineSha256:sha(placed.before),placementSha256:sha(Buffer.from(placement)),pavingSha256:sha(Buffer.from(paving)),runtimeDependenciesSha256:pins.manifest},ev=artifactSha256=>({artifactSha256});
 const artifact={site:scope.site,pairSha256:pins.pair,ledgerSha256:pins.ledger,workdaysSha256:pins.workdays,coldAuditSha256:pins.coldAudit,frontSha256:pins.front,counterSha256:pins.counter,coldCounterSha256:pins.coldCounter};
 const rolePins=await verifyReviewedGeneralStoreJob({canonicalId:plot.canonicalId,sourceVersion:plot.sourceVersion,site:{scope:priorScope,evidence:{bearing:ev(pins.native),road:ev(pins.native),gameplay:ev(pins.report),settingsSave:ev(pins.report),offlineRecovery:ev(pins.report)}},artifact,readArtifact:k=>store.get(k)});
 assert.deepEqual(rolePins,[pins.report,pins.ledger,pins.workdays,pins.coldAudit]);
 const idx=createPrestigeOwnerIndex({ownerSnapshot:snapshot,ownerPairs:archive.rows,queueRevision:ownership.revision,snapshotSha256:ownership.snapshotSha256,archiveSha256:ownership.archiveSha256});
 const owner=idx.recheck(pairBytes,contract,ownership.claimSha256);
 assert.equal(owner.state,'pending-root-reservation');assert.deepEqual(owner.conflicts,[]);assert.deepEqual(owner.unresolved,[]);assert.equal(owner.existing.length,1);assert.equal(owner.existing[0].pairSha256,pins.pair);
 assert.deepEqual([owner.candidate.origin,owner.candidate.turns,owner.candidate.dimensions],[plot.origin,plot.turns,contract.dimensions]);assert.equal(owner.candidate.site,scope.site);
 return Object.freeze({visualOnly:true,roleReplay:false,trade:false,save:false,rolePins,priorScope,owner,priorReportSha256:pins.report,contractSha256:pins.contract});
}
