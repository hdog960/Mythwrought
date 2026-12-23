import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import {
  assessOriginalProductionIntake, openProductionQualificationReceipt, verifyCompleteSettlementReceipt,
} from '../tools/civilization/production-qualification-receipts.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const artifact = Buffer.from(JSON.stringify({ asserts: ['structure', 'collision', 'entrance', 'foundationContract',
  'renderBudget', 'visual', 'authoredRole', 'bearing', 'road', 'gameplay', 'settingsSave', 'offlineRecovery', 'composition',
  'residents', 'connectedRoads', 'discovery'] }));
const verifyAssertion = ({check, bytes}) => JSON.parse(bytes).asserts.includes(check);
const artifactSha256 = sha(artifact);
const readArtifact = async digest => digest === artifactSha256 ? artifact : undefined;
const entry = {
  canonicalId: 'r1:tavern:desert:medium:001', sourceVersion: sha('example source'), role: 'staffed dry twig ledger',
  classes: ['town'], biome: 'desert', placement: { sample: 'example contract' }, prefabDependenciesSha256: sha('example prefab dependencies'),
};
const subject = { canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion, role: entry.role,
  placementContractSha256: sha(JSON.stringify(entry.placement)), prefabDependenciesSha256: entry.prefabDependenciesSha256 };
const assertionRefs = (...checks) => Object.fromEntries(checks.map(assertion => [assertion, { artifactSha256, assertion }]));
const prefab = { kind: 'prefab', subject, evidence: assertionRefs(
  'structure', 'collision', 'entrance', 'foundationContract', 'renderBudget', 'visual', 'authoredRole') };
const scope = {
  site: 'civ:surface-v1:-1247:2:3', seed: -1247, generator: 'mythwrought-world-ascension-v120', classification: 'town',
  biome: 'desert', baselineSha256: sha('example baseline'), runtimeDependenciesSha256: sha('example site dependencies'),
  placementAuthority: 'ordinary', servicePath: 'ordinary', origin: [1926, 13, 2734], turns: 0,
  placementSha256: sha('example placement'), pavingSha256: sha('example paving'),
};
const independent = { ...scope, site: 'civ:surface-v1:19:3:4', seed: 19, origin: [2744, 11, 3591],
  baselineSha256: sha('second baseline'), placementSha256: sha('second placement'), pavingSha256: sha('second paving'),
  servicePath: 'unverified' };
const site = { kind: 'site', subject, scope, evidence: assertionRefs('bearing', 'road', 'gameplay', 'settingsSave', 'offlineRecovery') };

function encoded(record) {
  return Buffer.from(JSON.stringify({ schema: 'mythwrought.production-qualification-receipt.v1', ...record }));
}

function open(record) {
  const bytes = encoded(record);
  return openProductionQualificationReceipt({ bytes, expectedSha256: sha(bytes), readArtifact, verifyAssertion });
}

test('authenticated prefab reuse and independent site coverage require distinct evidence', async () => {
  const prefabReceipt = await open(prefab);
  const eastern = await open(site);
  const heldOut = await open({ ...site, scope: independent, evidence: assertionRefs('bearing', 'road') });
  assert.deepEqual(assessOriginalProductionIntake({ entry, prefab: prefabReceipt, sites: [eastern, eastern], expectedScopes: [scope] }), {
    state: 'needs-site-evidence', missing: [{ classification: 'town', check: 'independent-ordinary-placement', count: 1 }],
  });
  const result = assessOriginalProductionIntake({ entry, prefab: prefabReceipt, sites: [eastern, heldOut],
    expectedScopes: [scope, independent] });
  assert.equal(result.state, 'ready-for-owner-write');
  assert.equal(result.siteReceiptSha256.length, 2);
  assert.match(result.writerEvidence.placementReceipt, new RegExp(heldOut.sha256 + '|' + eastern.sha256));
  assert.notEqual(result.writerEvidence.placementReceipt, result.writerEvidence.native);
  assert.ok(Object.isFrozen(prefabReceipt.subject));
});

test('reviewed site placement remains reviewed even with a passed ordinary installed dispatcher', async () => {
  const prefabReceipt = await open(prefab);
  const exact = { ...scope, placementAuthority: 'reviewed-site' };
  const eastern = await open({ ...site, scope: exact });
  assert.deepEqual(assessOriginalProductionIntake({ entry, prefab: prefabReceipt, sites: [eastern], expectedScopes: [exact] }), {
    state: 'needs-site-evidence', missing: [
      { classification: 'town', check: 'independent-ordinary-placement', count: 0 },
      { classification: 'town', check: 'ordinary-installed-gameplay-save-cold' },
    ],
  });
  const existing = { canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion, settlements: ['town'] };
  assert.deepEqual(assessOriginalProductionIntake({ entry, existing }), { state: 'existing', newlyAdmitted: 0 });
  assert.throws(() => assessOriginalProductionIntake({ entry: { ...entry, classes: ['city'] }, existing }), /Scope expansion/);
});

test('missing ground, road, role and stale or wrong scope cannot fill the reviewed gates', async () => {
  await assert.rejects(open({ ...site, evidence: assertionRefs('road') }), /missing/);
  await assert.rejects(open({ ...site, evidence: assertionRefs('bearing') }), /missing/);
  await assert.rejects(open({ ...site, evidence: assertionRefs('bearing', 'road', 'gameplay') }), /normal Save/);
  const wrongAssertion = { ...prefab, evidence: { ...prefab.evidence, authoredRole: prefab.evidence.structure } };
  await assert.rejects(open(wrongAssertion), /explicit evidence assertion/);
  const prefabReceipt = await open(prefab);
  const current = await open(site);
  for (const changed of [{ runtimeDependenciesSha256: sha('updated service') }, { origin: [1927, 13, 2734] },
    { pavingSha256: sha('changed paving') }, { placementAuthority: 'reviewed-site' }])
    assert.throws(() => assessOriginalProductionIntake({ entry, prefab: prefabReceipt, sites: [current],
      expectedScopes: [{ ...scope, ...changed }] }), /differs/);
  for (const changed of [{ sourceVersion: sha('other source') }, { canonicalId: 'other original' }, { role: 'innkeeper' }])
    assert.equal(assessOriginalProductionIntake({ entry: { ...entry, ...changed }, prefab: prefabReceipt }).state, 'needs-prefab-receipt');
  const bytes = encoded(prefab);
  await assert.rejects(openProductionQualificationReceipt({ bytes, expectedSha256: sha('other receipt'), readArtifact }), /owner pin/);
  await assert.rejects(openProductionQualificationReceipt({ bytes, expectedSha256: sha(bytes),
    readArtifact: () => Buffer.from('changed artifact'), verifyAssertion }), /artifact differs/);
  await assert.rejects(openProductionQualificationReceipt({ bytes, expectedSha256: sha(bytes), readArtifact }), /assertion verifier/);
  await assert.rejects(openProductionQualificationReceipt({ bytes, expectedSha256: sha(bytes), readArtifact,
    verifyAssertion: args => args.check !== 'authoredRole' && verifyAssertion(args) }), /scoped assertion/);
});

test('settlement evidence is counted separately and binds exact ordinary site claims', async () => {
  const ordinary = await open(site);
  const complete = await open({ kind: 'settlement', scope, includedSiteReceiptSha256: [ordinary.sha256],
    evidence: assertionRefs('composition', 'residents', 'connectedRoads', 'discovery', 'settingsSave', 'offlineRecovery') });
  assert.equal(verifyCompleteSettlementReceipt(complete, [ordinary], scope), true);
  assert.equal(verifyCompleteSettlementReceipt(complete, [], scope), false);
  assert.equal(verifyCompleteSettlementReceipt(ordinary, [ordinary], scope), false);
  assert.equal(verifyCompleteSettlementReceipt(complete, [ordinary],
    { ...scope, runtimeDependenciesSha256: sha('changed world') }), false);
  assert.equal(assessOriginalProductionIntake({ entry, prefab: complete }).state, 'needs-prefab-receipt');
});

test('typed Prestige sites count as independent placements only with their own installed evidence', async () => {
  const prefabReceipt = await open(prefab);
  const prestige = { ...independent, placementAuthority: 'prestige', servicePath: 'ordinary',
    prestigePlanSha256: sha('example prestige plan'), prestigeBeforeSha256: sha('example prestige before image') };
  const installed = assertionRefs('bearing', 'road', 'gameplay', 'settingsSave', 'offlineRecovery');
  const placed = await open({ ...site, scope: prestige, evidence: installed });
  const eastern = await open(site);
  const result = assessOriginalProductionIntake({ entry, prefab: prefabReceipt, sites: [eastern, placed], expectedScopes: [scope, prestige] });
  assert.equal(result.state, 'ready-for-owner-write');
  assert.deepEqual(result.siteReceiptSha256, [eastern.sha256, placed.sha256]);
  // Two Prestige sites with their own installed play also satisfy the class; one alone does not.
  const second = { ...prestige, site: 'civ:surface-v1:19:5:4', origin: [2600, 12, 2760], placementSha256: sha('third placement'),
    pavingSha256: sha('third paving'), baselineSha256: sha('third baseline'), prestigePlanSha256: sha('second prestige plan') };
  const both = [placed, await open({ ...site, scope: second, evidence: installed })];
  assert.equal(assessOriginalProductionIntake({ entry, prefab: prefabReceipt, sites: both, expectedScopes: [prestige, second] }).state,
    'ready-for-owner-write');
  assert.deepEqual(assessOriginalProductionIntake({ entry, prefab: prefabReceipt, sites: [placed], expectedScopes: [prestige] }), {
    state: 'needs-site-evidence', missing: [{ classification: 'town', check: 'independent-ordinary-placement', count: 1 }] });
  // A Prestige receipt cannot omit play, Save or recovery, an untyped plan, or an unverified service path.
  await assert.rejects(open({ ...site, scope: prestige, evidence: assertionRefs('bearing', 'road') }), /missing/);
  await assert.rejects(open({ ...site, scope: prestige, evidence: assertionRefs('bearing', 'road', 'gameplay', 'settingsSave') }), /missing/);
  const { prestigePlanSha256: _, ...untyped } = prestige;
  await assert.rejects(open({ ...site, scope: untyped, evidence: installed }), /Invalid qualification receipt scope/);
  await assert.rejects(open({ ...site, scope: { ...prestige, servicePath: 'unverified' }, evidence: installed }), /Invalid qualification receipt scope/);
  // Prestige fields cannot be attached to ordinary or reviewed-site claims, and a changed plan is not the reviewed placement.
  await assert.rejects(open({ ...site, scope: { ...scope, prestigePlanSha256: sha('x'), prestigeBeforeSha256: sha('y') } }),
    /Invalid qualification receipt scope/);
  assert.throws(() => assessOriginalProductionIntake({ entry, prefab: prefabReceipt, sites: [eastern, placed],
    expectedScopes: [scope, { ...prestige, prestigePlanSha256: sha('other plan') }] }), /differs/);
  // Reviewed-site evidence still earns nothing, and the prefab receipt is still required first.
  assert.equal(assessOriginalProductionIntake({ entry, prefab: null, sites: [], expectedScopes: [] }).state, 'needs-prefab-receipt');
});

test('variants within one generated site never count as a second independent site', async () => {
  const prefabReceipt = await open(prefab);
  const installed = assertionRefs('bearing', 'road', 'gameplay', 'settingsSave', 'offlineRecovery');
  const prestige = { ...independent, placementAuthority: 'prestige', servicePath: 'ordinary',
    prestigePlanSha256: sha('site plan'), prestigeBeforeSha256: sha('site before image') };
  const placed = await open({ ...site, scope: prestige, evidence: installed });
  const reordered = Object.fromEntries(Object.entries(installed).reverse());
  const variants = {
    'changed plan hash': { ...prestige, prestigePlanSha256: sha('replanned') },
    'changed before-image': { ...prestige, prestigeBeforeSha256: sha('other before image') },
    'changed pose': { ...prestige, origin: [2750, 11, 3597], turns: 1 },
    'changed placement and paving': { ...prestige, placementSha256: sha('moved placement'), pavingSha256: sha('moved paving') },
    'ordinary claim at the same site': { ...independent, servicePath: 'ordinary' },
  };
  const single = { state: 'needs-site-evidence', missing: [{ classification: 'town', check: 'independent-ordinary-placement', count: 1 }] };
  for (const [label, variant] of Object.entries(variants)) {
    assert.equal(variant.site, prestige.site, label);
    const other = await open({ ...site, scope: variant, evidence: installed });
    assert.notEqual(other.sha256, placed.sha256, label);
    assert.deepEqual(assessOriginalProductionIntake({ entry, prefab: prefabReceipt, sites: [placed, other],
      expectedScopes: [prestige, variant] }), single, label);
  }
  // A reissued receipt of the same scope, or the same receipt submitted twice, is still one site.
  const reissued = await open({ ...site, scope: prestige, evidence: reordered });
  assert.notEqual(reissued.sha256, placed.sha256);
  assert.deepEqual(assessOriginalProductionIntake({ entry, prefab: prefabReceipt, sites: [placed, reissued, placed],
    expectedScopes: [prestige] }), single);
  // A genuinely different generated site is what makes the second placement.
  const eastern = await open(site);
  assert.equal(assessOriginalProductionIntake({ entry, prefab: prefabReceipt, sites: [placed, eastern],
    expectedScopes: [prestige, scope] }).state, 'ready-for-owner-write');
});
