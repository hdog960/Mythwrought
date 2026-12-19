// Assemble UNSIGNED draft typed Prestige site receipts for Screeledge at Craggrove (9:8) and Slatefield (8:18) from the
// committed evidence only. Nothing here is an owner pin or an approval. Every value is re-derived from exact bytes with
// the native decoders. The intake dry run opens drafts with in-memory self-digests ONLY to show that the shapes are
// accepted; it is labelled dryRun and is never written as a pin, decision or catalog change.
// Usage (repo root): node <this dir>/assemble-site-drafts.mjs PREFAB_PACKET.json OUT_DIR
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
const [packetPath, outDir] = process.argv.slice(2);
assert.ok(packetPath && outDir, 'Usage: node assemble-site-drafts.mjs PREFAB_PACKET.json OUT_DIR');
const here = new URL('.', import.meta.url);
const load = path => import(pathToFileURL(resolve(path)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => sha(JSON.stringify(value));
const local = async (name, gz = false) => { const bytes = await readFile(new URL(name, here)); return gz ? gunzipSync(bytes) : bytes; };
const [{ openVillagePlacementStage, consecutiveVillageRoadStages }, { openProductionQualificationReceipt, assessOriginalProductionIntake }] =
  await Promise.all(['src/civilization/placement-stage.mjs', 'tools/civilization/production-qualification-receipts.mjs'].map(load));

// Prefab subject from the exact unsigned packet (78c223c0…), cross-checked against the canonical approval contract.
const packetBytes = await readFile(packetPath);
assert.equal(sha(packetBytes), '78c223c00ec6ccb33cd89c5ccd60a97d0c5b6f234090be17be9aefd7623c7354');
const packet = JSON.parse(packetBytes);
assert.equal(packet.unsigned, true);
const [prefabRow] = packet.results;
assert.equal(prefabRow.status, 'ready-for-owner-review');
const { subject } = prefabRow;
const approvals = JSON.parse(gunzipSync(await readFile('assets/civilization/seed180-mountain/approvals.json.gz')));
const row = approvals.admissions.find(r => r.canonicalId === subject.canonicalId && r.sourceVersion === subject.sourceVersion);
assert.equal(hash(row.placement), subject.placementContractSha256);
assert.deepEqual(row.settlements, ['village']);
const payload = gunzipSync(await readFile('assets/civilization/seed180-mountain/' + subject.sourceVersion + '.json.gz'));
assert.equal(sha(payload), subject.sourceVersion);
const prefabReceiptBytes = Buffer.from(prefabRow.unsignedReceipt);
assert.equal(sha(prefabReceiptBytes), prefabRow.unsignedReceiptSha256);
assert.equal(JSON.stringify(JSON.parse(prefabRow.unsignedReceipt).subject), JSON.stringify(subject));

// Runtime lock: the served offline asset manifest, byte-identical at every commit the installed runs served.
const runtimeManifest = await readFile('nonblock-stage-assets.json');
const runtimeDependenciesSha256 = sha(runtimeManifest);
assert.equal(runtimeDependenciesSha256, '32f1cf5cdaf3a8343c4d677affd79abd9d5661fe637e492f3e210868aca845fe');
const sites = [
  { dir: '', region: [9, 8], name: 'Craggrove', plan: 'a2982fd70f1e6a6796fbb60882040f25d2d95da171948b8940f7c40793e8bc09',
    walkInput: '20a6e80d8a241905eddfe842d86f3cc777ffeddb19dfa34a2c5420516857f7d9' },
  { dir: 'slatefield-8-18/', region: [8, 18], name: 'Slatefield', plan: '4725fe00759d4361f9da5d604bb82cd800c0a358ec8eca3cae954e0b55130714',
    walkInput: '03cfc2c576984f142870f2fc08af464e0f00a99e5fb200c392eb5e1242cd627b' },
];
const at = (point, target) => point.onGround && Math.abs(point.x - target[0]) < .3 && Math.abs(point.z - target[2]) < .3 &&
  Math.abs(point.feet - target[1]) < .15;
const drafts = [];
for (const site of sites) {
  const scope = { site: 'civ:surface-v1:167826651:' + site.region.join(':'), seed: 167826651, generator: 'mythwrought-world-ascension-v120' };
  const planBytes = await local(site.dir + 'prestige-plan.json');
  assert.equal(sha(planBytes), site.plan);
  const plan = JSON.parse(planBytes);
  assert.deepEqual(plan.scope, scope);
  assert.deepEqual(plan.original, { canonicalId: subject.canonicalId, sourceVersion: subject.sourceVersion });
  const pairBytes = await local(site.dir + 'prestige-stage-pair.json.gz', true);
  const { placement, paving } = JSON.parse(pairBytes);
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
  const unpaved = openVillagePlacementStage(placement, scope).stage, paved = openVillagePlacementStage(paving, scope).stage;
  // The receiver binds the semantic before-image as decoded by the native stage reader.
  assert.equal(hash(unpaved.before), plan.beforeSha256);
  assert.equal(JSON.parse(unpaved.before.base[0]).edits.length, 0);
  assert.equal(unpaved.plots.length, 1);
  const [plot] = unpaved.plots;
  assert.deepEqual([plot.canonicalId, plot.sourceVersion, plot.origin, plot.turns],
    [subject.canonicalId, subject.sourceVersion, plan.pose.origin, plan.pose.turns]);
  const stagedImageSha256 = hash(paved.staged);
  const receiver = JSON.parse(await local(site.dir + 'receiver-report.json'));
  assert.deepEqual([receiver.placement.planSha256, receiver.placement.placementSha256, receiver.placement.pavingSha256,
    receiver.beforeSha256], [site.plan, sha(placement), sha(paving), plan.beforeSha256]);
  assert.equal(sha(await local(site.dir + 'installed-walk-input.json.gz', true)), site.walkInput);
  const runs = {};
  for (const [label, file, suffix] of [['bootstrap', 'installed-bootstrap.json', ''], ['coldReopen', 'installed-cold-reopen.json', 'AfterReopen']]) {
    const bytes = await local(site.dir + file);
    const run = JSON.parse(bytes), c = run.checks;
    assert.deepEqual([run.scope, run.inputSha256, run.prestigePlanSha256, run.release, run.errors, run.failure],
      [scope, site.walkInput, site.plan, '20261217-alpha-saffroncup-general-1376', [], undefined]);
    assert.deepEqual([c.receipts.placementSha256, c.receipts.pavedStageSha256], [sha(placement), sha(paving)]);
    assert.equal(c.fromServiceWorker, true);
    const walkIn = c['walkIn' + suffix], walkOut = c['walkOut' + suffix];
    assert.ok(walkIn.length >= 20 && walkIn.every(p => at(p.reached, p.point)) && walkOut.every(p => at(p.reached, p.point)));
    assert.equal(c.villageSaveBefore, stagedImageSha256);
    assert.equal(c.pavers, paved.road.length);
    const bathing = c['bathing' + suffix];
    assert.equal(bathing.message, 'You use the staffed bathing court at Screeledge Switchback Stone Baths.');
    assert.equal(bathing.attendant.id, scope.site + ':screeledge-switchback-stone-baths:bath-attendant');
    assert.equal(c.attendantAtCourt.restored, label === 'coldReopen');
    if (label === 'bootstrap') assert.deepEqual([c.saveStatus, c.villageSaveAfter], ['World edits verified and saved', stagedImageSha256]);
    else assert.ok(c.landmark.some(([, title]) => title === 'Screeledge Switchback Stone Baths'));
    runs[label] = { sha256: sha(bytes), walkIn: walkIn.length, walkOut: walkOut.length };
  }
  const reviewed = { ...scope, classification: 'village', biome: 'mountain', origin: plan.pose.origin, turns: plan.pose.turns,
    baselineSha256: plan.beforeSha256, placementSha256: sha(placement), pavingSha256: sha(paving), runtimeDependenciesSha256,
    placementAuthority: 'prestige', servicePath: 'ordinary', prestigePlanSha256: site.plan, prestigeBeforeSha256: plan.beforeSha256 };
  const checks = ['bearing', 'road', 'gameplay', 'settingsSave', 'offlineRecovery'];
  const artifactBytes = Buffer.from(JSON.stringify({ schema: 'mythwrought.prestige-site-evidence.v1', unsigned: true,
    name: site.name, reviewed, subject, plan: { sha256: site.plan, pose: plan.pose, cuts: plan.cuts.length,
      foundationCells: plan.foundation.reduce((n, r) => n + r.toYExclusive - r.fromY, 0), approachFill: plan.approachFill ?? null,
      road: plan.road.route }, stagedImageSha256, pavers: paved.road.length, walkInputSha256: site.walkInput, runs,
    installAuthority: 'existing scoped receiving path under isolated test authority',
    preflight: receiver.preflight.state + ': ' + receiver.preflight.rows.flatMap(r => r.conflicts.map(x => x.reason)).join(','),
    stockOrdinaryRefusal: JSON.parse(await local(site.dir + 'stock-ordinary-entry-refusal.json')).state }));
  const artifactSha256 = sha(artifactBytes);
  const receiptBytes = Buffer.from(JSON.stringify({ schema: 'mythwrought.production-qualification-receipt.v1', kind: 'site', subject,
    scope: reviewed, evidence: Object.fromEntries(checks.map(assertion => [assertion, { assertion, artifactSha256 }])) }));
  drafts.push({ name: site.name, reviewed, artifactBytes, artifactSha256, receiptBytes, receiptSha256: sha(receiptBytes) });
}
assert.equal(new Set(drafts.map(d => d.reviewed.site)).size, 2);
assert.equal(new Set(drafts.map(d => d.reviewed.prestigeBeforeSha256)).size, 1);

// DRY RUN ONLY: in-memory self-digests show the intake accepts these shapes. Not a pin; nothing is written from it.
const artifacts = new Map(drafts.map(d => [d.artifactSha256, d.artifactBytes]));
const prefabArtifact = await readFile(resolve(packetPath, '..', 'screeledge-evidence-compilation.json'));
artifacts.set(sha(prefabArtifact), prefabArtifact);
const dryOpen = bytes => openProductionQualificationReceipt({ bytes, expectedSha256: sha(bytes),
  readArtifact: digest => artifacts.get(digest) ?? null,
  verifyAssertion: ({ reference, bytes: evidenceBytes }) => sha(evidenceBytes) === reference.artifactSha256 });
const entry = { ...subject, classes: row.settlements, biome: 'mountain', turns: 0, placement: row.placement };
delete entry.placementContractSha256;
const request = { entry, prefab: await dryOpen(prefabReceiptBytes), sites: await Promise.all(drafts.map(d => dryOpen(d.receiptBytes))),
  expectedScopes: drafts.map(d => d.reviewed) };
const dry = assessOriginalProductionIntake(request);
assert.equal(dry.state, 'ready-for-owner-write');
assert.equal(assessOriginalProductionIntake({ ...request, sites: [request.sites[0]] }).state, 'needs-site-evidence');

await mkdir(outDir, { recursive: true });
const summary = { unsigned: true, pinned: false, note: 'Draft site receipts for owner review. Not approvals or pins.',
  prefab: { unsignedReceiptSha256: prefabRow.unsignedReceiptSha256, artifactSha256: prefabRow.artifactSha256, packetSha256: sha(packetBytes) },
  runtimeDependenciesSha256, prestigeBeforeSha256: drafts[0].reviewed.prestigeBeforeSha256,
  sites: drafts.map(d => ({ name: d.name, site: d.reviewed.site, receiptSha256: d.receiptSha256, artifactSha256: d.artifactSha256,
    prestigePlanSha256: d.reviewed.prestigePlanSha256, placementSha256: d.reviewed.placementSha256, pavingSha256: d.reviewed.pavingSha256 })),
  intakeDryRun: { dryRun: true, state: dry.state, oneSiteOnly: 'needs-site-evidence' } };
for (const [index, d] of drafts.entries()) {
  await writeFile(join(outDir, 'site-' + index + '-draft-receipt.json'), d.receiptBytes, { flag: 'wx' });
  await writeFile(join(outDir, 'site-' + index + '-draft-evidence.json'), d.artifactBytes, { flag: 'wx' });
}
await writeFile(join(outDir, 'draft-summary.json'), JSON.stringify(summary, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(summary));
