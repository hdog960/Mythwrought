import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openProductionQualificationReceipt,assessOriginalProductionIntake} from './production-qualification-receipts.mjs';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const schema='mythwrought.production-qualification-receipt.v1';
const prefabChecks=['structure','collision','entrance','foundationContract','renderBudget','visual','authoredRole'];
const siteChecks=['bearing','road','gameplay','settingsSave','offlineRecovery'];
const raw=x=>Buffer.from(JSON.stringify(x));
const receipt=(kind,subject,checks,pin,scope,artifactFirst=false)=>({schema,kind,subject,...(scope&&{scope}),
 evidence:Object.fromEntries(checks.map(check=>[check,artifactFirst?{artifactSha256:pin(check),assertion:check}:{assertion:check,artifactSha256:pin(check)}]))});

/**
 * Shared unsigned evidence preparation. Only point this at a local, reviewed
 * code profile (not a JSON profile, plugin path, or user-defined verifier).
 * It creates no authority and cannot return opened receipts to a writer.
 */
export async function buildUnsignedSourceBoundReview({profile,readArtifact}){
 const loaded=await profile.verify(readArtifact);
 const {entry,prefabArtifactSha256,prefabVisualArtifactSha256,scopeRows}=loaded;
 const subject={canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,role:entry.role,
  placementContractSha256:sha(raw(entry.placement)),prefabDependenciesSha256:entry.prefabDependenciesSha256};
 assert(scopeRows.length===2&&new Set(scopeRows.map(r=>r.scope.seed)).size===2);
 const definitions=[receipt('prefab',subject,prefabChecks,check=>check==='visual'&&prefabVisualArtifactSha256?prefabVisualArtifactSha256:prefabArtifactSha256),
  ...scopeRows.map(row=>receipt('site',subject,siteChecks,check=>row.artifacts[check],row.scope,profile.siteArtifactFirst))];
 const opened=await Promise.all(definitions.map(async r=>{
  const bytes=raw(r);
  return openProductionQualificationReceipt({bytes,expectedSha256:sha(bytes),readArtifact,barracksNativeEntry:profile.barracksNativeEntry?entry:undefined,
   verifyAssertion:({check,reference,bytes:artifact})=>reference.artifactSha256===r.evidence[check]?.artifactSha256&&sha(artifact)===reference.artifactSha256});
 }));
 const [prefab,...sites]=opened;
 const assessment=assessOriginalProductionIntake({entry,prefab,sites,expectedScopes:scopeRows.map(r=>r.scope)});
 assert.equal(assessment.state,'ready-for-owner-write');
 return {schema:'mythwrought.unsigned-source-bound-owner-review.v1',unsigned:true,grantsAuthority:false,writerInvoked:false,
  profile:profile.id,subject,reviewRequired:['independent-original-visual','exact-scope-owner-pins','current-source-and-release-baseline'],
  assessment,receipts:definitions.map(definition=>({sha256:sha(raw(definition)),bytes:raw(definition).toString()}))};
}
