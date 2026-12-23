import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { assessIntrinsicReuse, assessSiteEvidenceReuse, certifiedResidentialTurns, harnessClosure, intrinsicEvidenceScope }
  from '../tools/civilization/prefab-intrinsic-reuse.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hex40 = seed => sha(seed).slice(0, 40);
const builder = { head: hex40('head'), tree: hex40('tree'), fixtureSha256: sha('fixture'), clean: true };
const runtime = { node: 'v22.24.0', platform: 'linux', arch: 'x64' };
const contract = { canonicalId: 'r1:farm-barn:snow:small:003', sourceVersion: sha('source'), orientations: [0] };

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'mw-reuse-'));
  await mkdir(join(root, 'tools/civilization'), { recursive: true });
  await mkdir(join(root, 'src'), { recursive: true });
  const files = {
    'tools/civilization/qualify-original-building-families.mjs':
      "import { a } from '../../src/a.mjs';\nimport './side.mjs';\nimport assert from 'node:assert/strict';\n" +
      "const later = () => import('./later.mjs');\nimport { far } from '../../../outside.mjs';\n",
    'tools/civilization/side.mjs': "export const side = 1;\n",
    'tools/civilization/later.mjs': "export * from '../../src/b.mjs';\n",
    'src/a.mjs': "export const a = 1;\n",
    'src/b.mjs': "export const b = 2;\n",
    'src/closure-one.mjs': "export const one = 1;\n",
    'src/closure-two.mjs': "export const two = 2;\n",
  };
  for (const [path, text] of Object.entries(files)) await writeFile(join(root, path), text);
  const closure = [];
  for (const path of ['src/closure-one.mjs', 'src/closure-two.mjs']) closure.push([path, sha(await readFile(join(root, path)))]);
  const harness = await harnessClosure(root);
  const row = { canonicalId: contract.canonicalId, sourceVersion: contract.sourceVersion, state: 'native-compatible',
    producer: { path: 'src/building-pool/x.mjs', blob: hex40('blob') }, placement: contract, turns: 0,
    nativeSnapshot: sha('snapshot'), structuralBasis: { foundationContacts: 12 } };
  const report = { builderHead: builder.head, builderTree: builder.tree, originalFixtureSha256: builder.fixtureSha256,
    evidenceScope: intrinsicEvidenceScope, scopeMode: '--selected-hearth-services', inspected: 1, passed: 1,
    results: [row], dependencies: { files: closure, digest: sha(JSON.stringify(closure)) },
    harness: { entry: 'tools/civilization/qualify-original-building-families.mjs', files: harness, digest: sha(JSON.stringify(harness)) },
    runtime };
  return { root, report, cleanup: () => rm(root, { recursive: true, force: true }) };
}

const request = { canonicalId: contract.canonicalId, sourceVersion: contract.sourceVersion, mode: '--selected-hearth-services',
  placementContractSha256: sha(JSON.stringify(contract)), turns: 0 };

async function decide(root, report, overrides = {}) {
  const reportBytes = Buffer.from(JSON.stringify(report));
  return assessIntrinsicReuse({ root, reportBytes, reportSha256: overrides.pin ?? sha(reportBytes),
    request: { ...request, ...overrides.request }, builder: { ...builder, ...overrides.builder },
    approvedBuilderHead: overrides.approvedBuilderHead ?? builder.head, runtime: { ...runtime, ...overrides.runtime } });
}
const reasons = result => result.reasons.map(item => item.reason);

test('an exact pinned intrinsic report is reused without rerunning the qualifier', async () => {
  const { root, report, cleanup } = await fixture();
  try {
    const result = await decide(root, report);
    assert.equal(result.decision, 'reuse');
    assert.deepEqual(result.reasons, []);
    assert.equal(result.row.nativeSnapshot, report.results[0].nativeSnapshot);
    assert.equal(result.work.closureFilesRehashed, 2);
    assert.ok(result.work.harnessFilesRehashed >= 4);
    assert.equal(result.avoided.qualifierRuns, 1);
    // Evidence, never an approval: nothing that reads as a pin, signature or admission.
    const text = JSON.stringify(result);
    assert.doesNotMatch(text, /"(approved|approval|pinned|signature|ownerPin)"/);
    assert.match(result.note, /not an approval/);
    // Deterministic
    assert.deepEqual({ ...result, work: null }, { ...(await decide(root, report)), work: null });
  } finally { await cleanup(); }
});

test('an unpinned, altered or foreign record requests fresh proof', async () => {
  const { root, report, cleanup } = await fixture();
  try {
    assert.deepEqual(reasons(await decide(root, report, { pin: '0'.repeat(64) })), ['unpinned-or-altered-report']);
    assert.deepEqual(reasons(await decide(root, report, { pin: 'not-a-digest' })), ['unpinned-or-altered-report']);
    const site = { ...report, evidenceScope: 'Prestige installed site evidence' };
    assert.ok(reasons(await decide(root, site)).includes('foreign-record'));
    const noDeps = structuredClone(report); delete noDeps.dependencies;
    assert.ok(reasons(await decide(root, noDeps)).includes('foreign-record'));
    const selfInconsistent = structuredClone(report); selfInconsistent.dependencies.digest = sha('other');
    assert.ok(reasons(await decide(root, selfInconsistent)).includes('foreign-record'));
    const otherOriginal = structuredClone(report); otherOriginal.results[0].canonicalId = 'r1:tavern:snow:small:001';
    assert.ok(reasons(await decide(root, otherOriginal)).includes('no-exact-row'));
    const twice = structuredClone(report);
    twice.results.push({ ...structuredClone(report.results[0]), nativeSnapshot: sha('different') });
    assert.ok(reasons(await decide(root, twice)).includes('ambiguous-row'));
    const failed = structuredClone(report); failed.results[0].state = 'exception';
    assert.ok(reasons(await decide(root, failed)).includes('not-passed'));
  } finally { await cleanup(); }
});

test('a changed dependency, harness file or missing provenance needs a fresh intrinsic run', async () => {
  const { root, report, cleanup } = await fixture();
  try {
    await writeFile(join(root, 'src/closure-two.mjs'), 'export const two = 3;\n');
    const drift = await decide(root, report);
    assert.equal(drift.decision, 'fresh');
    assert.deepEqual(drift.reasons.find(item => item.reason === 'dependency-drift').detail, ['src/closure-two.mjs']);
    await writeFile(join(root, 'src/closure-two.mjs'), 'export const two = 2;\n');
    assert.equal((await decide(root, report)).decision, 'reuse');
    await writeFile(join(root, 'src/b.mjs'), 'export const b = 9;\n'); // reached only through the harness's dynamic import
    const harness = await decide(root, report);
    assert.deepEqual(harness.reasons.map(item => [item.reason, item.detail]), [['harness-drift', ['src/b.mjs']]]);
    await writeFile(join(root, 'src/b.mjs'), 'export const b = 2;\n');
    await rm(join(root, 'src/closure-one.mjs'));
    assert.deepEqual((await decide(root, report)).reasons.find(item => item.reason === 'dependency-drift').detail, ['src/closure-one.mjs']);
    await writeFile(join(root, 'src/closure-one.mjs'), 'export const one = 1;\n');
    const legacy = structuredClone(report); delete legacy.harness; delete legacy.runtime;
    const old = await decide(root, legacy);
    assert.deepEqual(reasons(old), ['missing-harness-provenance', 'missing-runtime-provenance']);
    assert.equal(old.closureUnchanged, true);
  } finally { await cleanup(); }
});

test('changed builder, runtime, mode, contract, orientation or source all refuse reuse in one pass', async () => {
  const { root, report, cleanup } = await fixture();
  try {
    const check = async (overrides, expected) => assert.deepEqual(reasons(await decide(root, report, overrides)), expected);
    await check({ builder: { head: hex40('other') } }, ['builder-changed']);
    await check({ builder: { tree: hex40('other') } }, ['builder-changed']);
    await check({ builder: { fixtureSha256: sha('other') } }, ['fixture-changed']);
    await check({ builder: { clean: false } }, ['builder-worktree-modified']);
    await check({ approvedBuilderHead: hex40('newer') }, ['builder-not-current-pin']);
    await check({ runtime: { node: 'v24.1.0' } }, ['runtime-changed']);
    await check({ request: { mode: '--hearth-services' } }, ['mode-changed']);
    await check({ request: { allowCompactPack1: true } }, ['mode-changed']);
    await check({ request: { placementContractSha256: sha('another contract') } }, ['contract-changed']);
    await check({ request: { turns: 1 } }, ['orientation-changed']);
    await check({ request: { sourceVersion: sha('edited') } }, ['no-exact-row']);
    await check({ request: { placementContractSha256: undefined } }, ['missing-requested-contract']);
    await check({ runtime: { node: 'v24.1.0' }, request: { turns: 2 }, builder: { clean: false } },
      ['builder-worktree-modified', 'runtime-changed', 'orientation-changed']);
  } finally { await cleanup(); }
});

test('the harness closure follows static, side-effect and literal dynamic imports inside the checkout only', async () => {
  const { root, cleanup } = await fixture();
  try {
    const files = (await harnessClosure(root)).map(([path]) => path);
    assert.deepEqual(files, ['src/a.mjs', 'src/b.mjs', 'tools/civilization/later.mjs',
      'tools/civilization/qualify-original-building-families.mjs', 'tools/civilization/side.mjs']);
  } finally { await cleanup(); }
});

test('site-scoped proof never transfers between distinct sites', () => {
  const scope = { site: 'civ:surface-v1:167826651:11:8', seed: 167826651, generator: 'mythwrought-world-ascension-v120',
    classification: 'village', biome: 'mountain', origin: [10, 64, -3], turns: 0, baselineSha256: sha('base'),
    runtimeDependenciesSha256: sha('runtime'), placementSha256: sha('placement'), pavingSha256: sha('paving'),
    placementAuthority: 'prestige', servicePath: 'ordinary', prestigePlanSha256: sha('plan'), prestigeBeforeSha256: sha('before') };
  const subject = { canonicalId: 'r1:bathhouse:mountain:small:001', sourceVersion: sha('s'), role: 'bath-attendant' };
  const prior = { subject, scope, checks: ['bearing', 'road', 'gameplay', 'settingsSave', 'offlineRecovery'] };
  const same = assessSiteEvidenceReuse({ prior, requested: { subject, scope: { ...scope } } });
  assert.equal(same.decision, 'same-site');
  assert.equal(same.countsAsNewSite, false);
  for (const field of ['site', 'baselineSha256', 'prestigePlanSha256', 'prestigeBeforeSha256', 'placementSha256',
    'pavingSha256', 'runtimeDependenciesSha256', 'turns']) {
    const changed = { ...scope, [field]: field === 'turns' ? 1 : field === 'site' ? 'civ:surface-v1:167826651:9:8' : sha(field) };
    const result = assessSiteEvidenceReuse({ prior, requested: { subject, scope: changed } });
    assert.equal(result.decision, 'fresh', field);
    assert.deepEqual(result.fresh, prior.checks, field);
  }
  const moved = assessSiteEvidenceReuse({ prior, requested: { subject, scope: { ...scope, origin: [11, 64, -3] } } });
  assert.equal(moved.decision, 'fresh');
  const other = assessSiteEvidenceReuse({ prior, requested: { subject: { ...subject, role: 'innkeeper' }, scope } });
  assert.equal(other.decision, 'fresh');
  assert.deepEqual(other.reasons, ['different-subject']);
});

test('a pending house reuses only its independently certified requested turn', async () => {
  const { root, report, cleanup } = await fixture();
  try {
    const [base] = report.results;
    report.scopeMode='--selected-houses';
    base.canonicalId='r1:house:temperate:medium:001';
    base.placement={...base.placement,canonicalId:base.canonicalId};
    base.fixtureOverrides=[];
    const rotated={...base,turns:3,placement:{...base.placement,orientations:[3]},nativeSnapshot:sha('west'),
      rooms:[{room:'bedroom'}],nativeAccess:{exteriorWalks:[{frames:95}]}};
    assert.deepEqual(certifiedResidentialTurns(base),[]); // unchanged legacy singleton
    base.residentialTurns=[rotated];
    assert.deepEqual(certifiedResidentialTurns(base).map(r=>r.turns),[3]);
    const opts={request:{canonicalId:base.canonicalId,mode:report.scopeMode,turns:3,
      placementContractSha256:sha(JSON.stringify(rotated.placement))}};
    const valid=await decide(root,report,opts);
    assert.equal(valid.decision,'reuse');
    assert.equal(valid.row.nativeSnapshot,rotated.nativeSnapshot);
    assert.equal(valid.baseRow.turns,0);
    const changed=structuredClone(report);
    delete changed.results[0].residentialTurns[0].nativeAccess.exteriorWalks;
    assert.ok(reasons(await decide(root,changed,opts)).includes('unproven-residential-turn'));
    const duplicates=structuredClone(report);
    duplicates.results[0].residentialTurns.push(rotated);
    assert.deepEqual(certifiedResidentialTurns(duplicates.results[0]),[]);
    assert.ok(reasons(await decide(root,duplicates,opts)).includes('missing-or-ambiguous-residential-turn'));
    assert.ok(reasons(await decide(root,report,{request:{...opts.request,
      placementContractSha256:sha(JSON.stringify(base.placement))}})).includes('contract-changed'));
  } finally { await cleanup(); }
});
