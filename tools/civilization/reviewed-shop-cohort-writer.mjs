// An atomic two-entry review. One independently installed A per original and
// one shared B with two actual service proofs. A single row is never authority.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {requireNewAlphaBuilding} from '../../src/civilization/alpha-building-scope.mjs';
import {isDeepStrictEqual} from 'node:util';
import {shopRows,forestRows,checkForestTarget} from './shop-cohort-native.mjs';
import {verifyRetainedForestForgeSite} from './reviewed-family-forge.mjs';
import {assessOriginalProductionIntake} from './production-qualification-receipts.mjs';
import {verifyRetainedBakerySite} from './reviewed-village-bakery.mjs';
import {verifyReviewedGeneralStoreJob} from './reviewed-general-store.mjs';
import {verifyForestRetainedVisual} from './forest-pair-retained-visual.mjs';

const hex = /^[a-f0-9]{64}$/;
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const cohort = site => site.scope.cohortOwnerPairSha256 !== undefined;
const sharedPins = p => [p.ownerPairSha256,p.nativeSha256,p.reportSha256,p.manifestSha256,p.coldAuditSha256,p.reservationSha256,...(p.supplementalVisualSha256?[p.supplementalVisualSha256,p.supplementalStrictComplementSha256,p.supplementalDirectReviewSha256]:[])];

function registration(entry,rows) {
  requireNewAlphaBuilding(entry);
  const same = r => r.canonicalId === entry.canonicalId && r.sourceVersion === entry.sourceVersion;
  const row = rows.find(same);
  assert(row && row.occupation === entry.role && (row.settlement ?? 'village') === 'village', 'Unsupported shop role');
  assert.deepEqual([entry.classes,entry.biome], [['village'],row.biome]);
  const contract = row.placementContractSha256 ?? row.placementSha256;
  assert.equal(hash(entry.placement), contract, 'Wrong placement contract');
  for(const value of [entry.placementContractSha256,entry.contractSha256]) if(value!==undefined) assert.equal(value,contract);
  return row;
}

// Exposed for offline refusal diagnostics. This does not open receipts or grant credit.
export function inspectShopCohortIntake(reviews, reservation) {
  assert.equal(reviews.length, 2, 'Two fresh role reviews required');
  const forest = reviews.some(r => forestRows.some(row => row.canonicalId===r.entry.canonicalId));
  const rows = forest ? forestRows : shopRows;
  if (forest) assert.deepEqual(reviews.map(r=>r.entry.canonicalId),rows.map(r=>r.canonicalId),'Wrong forest role order');
  else assert.deepEqual(reviews.map(r => r.entry.role).sort(), ['baker','butcher']);
  assert.equal(new Set(reviews.map(r => r.entry.canonicalId)).size, 2);
  assert.match(reservation?.reservationSha256 ?? '', hex);
  assert(Number.isSafeInteger(reservation.queueRevision) && reservation.queueRevision > 0);
  if (forest) assert(reservation.queueRevision>=1160,'Pre-cohort Forest review');
  const roles = reviews.map((review,index) => {
    const {entry, prefab, sites, shopCohortProofs} = review, row = registration(entry,rows);
    assert(!review.alphaSingleSitePolicy && !review.materialCohortProofs);
    assert.equal(sites.length, 2);
    assert.equal(sites.filter(cohort).length, 1, 'Expected an independent A and shared B');
    const b = sites.find(cohort), a = sites.find(s => !cohort(s)), s = b.scope;
    assert(a.scope.site !== s.site && a.scope.seed !== s.seed, 'A and B require independent seeds');
    assert.equal(prefab.evidence.authoredRole.artifactSha256, row.payloadSha256 ?? entry.sourceVersion);
    const identity = [entry.canonicalId,entry.sourceVersion,entry.role,hash(entry.placement)];
    for (const {subject} of [prefab, a, b]) {
      assert.deepEqual([subject.canonicalId,subject.sourceVersion,subject.role,subject.placementContractSha256],identity);
    }
    assert.equal(review.expectedScopes.length,2);
    for (const {scope} of sites) {
      assert.deepEqual([scope.classification,scope.biome,scope.turns,scope.placementAuthority,scope.servicePath],
        ['village',row.biome,0,'ordinary','ordinary']);
      assert(review.expectedScopes.some(e => isDeepStrictEqual(scope,e)), 'Unreviewed site scope');
    }
    assert.equal(shopCohortProofs?.length, 1);
    const [proof] = shopCohortProofs;
    if (proof.queueRevision!==undefined) assert.equal(proof.queueRevision,reservation.queueRevision);
    assert(sharedPins(proof).every(pin => typeof pin === 'string' && hex.test(pin)));
    assert.deepEqual([s.site,s.cohortOwnerPairSha256,s.cohortNativeSha256,s.cohortReportSha256,s.runtimeDependenciesSha256,reservation.reservationSha256],
      [proof.site,proof.ownerPairSha256,proof.nativeSha256,proof.reportSha256,proof.manifestSha256,proof.reservationSha256]);
    if (forest) {
      const pins=proof.roleProofSha256;
      assert.equal(proof.queueRevision,reservation.queueRevision);
      assert(Array.isArray(pins) && pins.length===2 && new Set(pins).size===2 &&
        pins.every(p=>typeof p==='string' && hex.test(p) && !sharedPins(proof).includes(p) &&
          p!==a.evidence.gameplay.artifactSha256),'Expected two distinct Forest gameplay proofs');
    }
    assert.deepEqual(['road','bearing','gameplay','settingsSave','offlineRecovery'].map(k => b.evidence[k]?.artifactSha256),
      [proof.ownerPairSha256,proof.nativeSha256,forest ? proof.roleProofSha256[index] : proof.reportSha256,
        proof.reportSha256,proof.coldAuditSha256]);
    const {origin, ...joint} = s;
    return {identity, origin, joint, proof, key:row.key};
  });
  const [x,y] = roles;
  assert.deepEqual(x.joint,y.joint,'Different saved worlds or installation scopes');
  assert.deepEqual(x.proof,y.proof,'Two different shared proof bundles');
  assert.notEqual(x.key,y.key,'Aliased shop workers');
  assert.notDeepEqual(x.origin,y.origin,'Duplicate shop origins');
  if (forest) {
    const {site,seed,generator}=x.joint;
    checkForestTarget({site,seed,generator},roles.map(({identity:[canonicalId,sourceVersion],origin}) =>
      ({canonicalId,sourceVersion,origin,turns:0})));
  }
  return {site:x.joint.site,roles:roles.map(r=>r.identity),authority:false};
}

async function verifyHistorical(review,used,approval) {
  const {entry,prefab,readStaffedArtifact:readArtifact} = review, site = review.sites.find(s => !cohort(s));
  const forge = entry.role === 'blacksmith', bakery = entry.role === 'baker';
  const files = forge ? review.reviewedFamilyForgeArtifacts :
    bakery ? review.reviewedVillageBakeryArtifacts : review.reviewedGeneralStoreArtifacts;
  assert.equal(files?.length,1,'Missing retained site files');
  const [artifact] = files;
  assert.equal(artifact.site,site.scope.site);
  const fresh=Object.hasOwn(artifact,'forestVisualMount');
  assert(fresh===(approval!==undefined)&&(!fresh||used&&!artifact.retainedResume),'Independent Forest A mount and approval required together');
  const pins = forge ? await verifyRetainedForestForgeSite({entry,prefab,site,artifact,readArtifact}) :
    bakery ? await verifyRetainedBakerySite({entry,prefab,site,artifact,readArtifact}) :
    await verifyReviewedGeneralStoreJob({canonicalId:entry.canonicalId, sourceVersion:entry.sourceVersion,site,artifact,readArtifact});
  assert(pins.length && pins.includes(site.evidence.gameplay.artifactSha256));
  if (used) {
    const visuals=fresh?
      await (await import('./reviewed-forest-a-mount.mjs')).verifyReviewedForestMount({entry,site,artifact,readArtifact,used,review:approval}):
      await verifyForestRetainedVisual({entry,site,artifact,readArtifact,used});
    for (const pin of artifact.visualImages) used.add(pin);
    pins.push(...visuals);
  }
  return pins;
}

export async function verifyReviewedShopCohort({reviews,current,reservation,forestVisualReviews={}}) {
  inspectShopCohortIntake(reviews,reservation);
  // Production receipts must have been opened with independent owner pins.
  for (const {entry,prefab,sites,expectedScopes} of reviews) {
    assert(!current.has(entry.canonicalId),'An existing admission cannot stand in for a new shop proof');
    assert.equal(assessOriginalProductionIntake({entry,prefab,sites,expectedScopes}).state,'ready-for-owner-write');
  }
  const {verifyShopCohort} = await import('./reviewed-shop-cohort.mjs');
  const forest=reviews[0].entry.role==='blacksmith';
  for(const [id,approval]of Object.entries(forestVisualReviews)){
    assert(forest&&forestRows.some(row=>row.canonicalId===id)&&approval.queueRevision>=reservation.queueRevision,
      'Wrong fresh visual owner or revision');
  }
  const first=forest ? reviews[0] : reviews.find(r=>r.entry.role==='baker'), [proof]=first.shopCohortProofs;
  const scope = first.sites.find(cohort).scope;
  const {members,pins} = await verifyShopCohort({scope,proof,readArtifact:first.readShopCohortArtifact,
    reservationSha256:reservation.reservationSha256,queueRevision:reservation.queueRevision});
  assert.equal(members.length,2);
  assert(Array.isArray(pins) && pins.length && pins.every(pin=>hex.test(pin)));
  const result = new Map();
  const used=forest ? new Set([...pins,...members.flatMap(m=>m.pins)]) : null;
  for (const [index,review] of reviews.entries()) {
    const {canonicalId,sourceVersion,role,placement} = review.entry, b = review.sites.find(cohort).scope;
    const m = members.find(o => o.canonicalId === canonicalId);
    assert(Array.isArray(m?.pins) && m.pins.length && m.pins.every(pin=>hex.test(pin)), 'Missing separate role proof');
    assert.deepEqual([m.sourceVersion,m.role,m.placementContractSha256,m.origin,m.turns],
      [sourceVersion,role,hash(placement),b.origin,b.turns]);
    if (forest) {
      assert(m===members[index] && m.pins.includes(proof.roleProofSha256[index]) &&
        !m.pins.includes(proof.roleProofSha256[1-index]),'Crossed forest role evidence');
    }
    const a = await verifyHistorical(review,used,forestVisualReviews[canonicalId]);
    // The writer uses the first pin for the typed forge functional reference.
    const roleProof = forest ? [proof.roleProofSha256[index]] : [];
    const ownPins=[...new Set([...roleProof,...a,...sharedPins(proof),...pins,...m.pins])];
    // The shared verifier may open both certificates. Each row can cite only
    // its own certificate, even when both appear in the common artifact list.
    result.set(canonicalId,forest ? ownPins.filter(pin=>pin!==proof.roleProofSha256[1-index]) : ownPins);
  }
  return result;
}
