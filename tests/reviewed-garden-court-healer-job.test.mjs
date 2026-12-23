import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { createPlayerTreatment } from '../src/age-of-integration/player-health-lifecycle.mjs';
import { openWardHealth, wardHealthScope } from '../src/civilization/garden-court-health.mjs';
import { ordinaryGardenCourtWorkday } from '../src/civilization/ordinary-garden-court-healer.mjs';
import { gardenCourtHealthRecord, gardenCourtSource as source, receiveGardenCourtTown } from '../tools/civilization/garden-court-town.mjs';
import { reviewedGardenCourtPairs, verifyReviewedGardenCourt } from '../tools/civilization/reviewed-garden-court-healer-job.mjs';
import { writeOriginalServiceProduction } from '../tools/civilization/write-original-service-production.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const root = new URL('../', import.meta.url), sha = bytes => createHash('sha256').update(bytes).digest('hex');
const unpack = async path => gunzipSync(await readFile(new URL(path, root))), build = 'a'.repeat(64);
const towns = 'docs/developer-checkpoints/evidence/2026-12-22/garden-court-temperate-towns/';
// The exact unsigned inputs an owner completes with the installed runs.
const { entry, prefabAuthoredRole, sites: inputs } = JSON.parse(await readFile(new URL(towns + 'typed-inputs.json', root)));
const prefab = { subject: { role: entry.role }, evidence: { authoredRole: { artifactSha256: prefabAuthoredRole } } };

/** CONTROL INPUT, not evidence: a stand-in installed report around a health record that the stock owner really wrote. */
async function controlRun(name) {
  const bytes = await unpack(towns + name + '-pair.json.gz');
  const town = receiveGardenCourtTown(bytes, { pairSha256: sha(bytes) }), { scope, plot, patient, station, waiting, healerId, placementSha256, pavedStageSha256, pairSha256, approach } = town;
  const { indexedDB } = nativeJournalDatabases(), [, , generation] = gardenCourtHealthRecord(scope), namespace = generation.slice(4, -14), goblin = 'mob-control-1';
  const readTreatment = () => ({ clinic: source.canonicalId, sourceVersion: source.sourceVersion, healerId, registrationRevision: 1, placement: placementSha256, sourceRevision: 0, point: patient });
  const ward = await openWardHealth({ indexedDB, site: scope.site, ward: { scope: wardHealthScope(scope, namespace), namespace }, readTreatment,
    createTreatment: owner => createPlayerTreatment({ ...owner, source: 'civ:garden-court-aid', observe: readTreatment }), isCurrent: () => true, isPatientPresent: () => true,
    legacyHealth: () => 100, now: () => 0, candidateRespawn: () => false, authorizeDamage: () => true });
  assert.equal((await ward.health.settleDamage({ type: 'damage', target: 'player', source: goblin, amount: 7 })).status, 'committed');
  assert.ok((await ward.treat()).ok);
  ward.close();
  const journal = await new Promise((resolve, reject) => {
    const opened = indexedDB.open(GAMEPLAY_DB);
    opened.onerror = () => reject(opened.error);
    opened.onsuccess = () => {
      const transaction = opened.result.transaction(GAMEPLAY_STORE), read = transaction.objectStore(GAMEPLAY_STORE).get(JSON.stringify(gardenCourtHealthRecord(scope)));
      transaction.oncomplete = () => { opened.result.close(); resolve(read.result); };
    };
  });
  const { travel, rest } = ordinaryGardenCourtWorkday.intents, full = 'Your health is already full.', receipt = { placementSha256, pavedStageSha256, plots: [plot] };
  const healer = (intent, position) => ({ id: healerId, registrationRevision: 1, placementRevision: 1, intent, actor: { grounded: true, position: [...position] } });
  const pose = ([x, feet, z]) => ({ x: x + .5, feet, z: z + .5, onGround: true, creative: false, seed: scope.seed }), workdaySha256 = 'b'.repeat(64);
  const report = { scope, plot, pairSha256, manifestSha256: build, candidateOnly: true, installed: true, admitted: false, errors: [], saved: 'World edits verified and saved', originClosed: 'ECONNREFUSED',
    warm: { startedMs: 1, closedMs: 2, receipt, commute: healer(travel[0], waiting), healer: healer(rest[0], station), returned: healer(rest[1], waiting), goblin, walkedIn: approach.length, walkedOut: approach.length,
      beside: { healer: healer(rest[0], station), pose: pose([patient[0] + 1, patient[1], patient[2]]), treatment: null, offered: false },
      pose: pose(patient), aid: 'Garden-Court Healer restored 7 health.', again: full, health: 100, workdaySha256 },
    cold: { startedMs: 3, receipt, healer: healer(rest[0], station), pose: pose(patient), again: full, health: 100, workdaySha256, fromServiceWorker: true, glError: 0, contextLost: false } };
  return { town, bytes, journal, report };
}
/** The two typed site receipts and their artifacts, after one change. */
function review(runs, change = () => {}) {
  const changed = runs.map(({ town, journal, report }) => ({ received: town, journal, report: structuredClone(report) })), artifacts = new Map();
  change(...changed);
  const sites = changed.map(({ journal, report, received, site = () => {} }, index) => {
    if (report.cold.journalSha256 === undefined) report.cold.journalSha256 = sha(journal);
    report.warm.journalSha256 = sha(journal);
    const raw = JSON.stringify(report), pair = received.pairSha256, artifact = artifactSha256 => ({ artifactSha256 });
    artifacts.set(sha(raw), raw).set(sha(journal), journal).set(pair, runs[index].bytes);
    const { scope, evidence: { bearing, road } } = inputs[index], row = { scope: { ...scope, runtimeDependenciesSha256: build },
      evidence: { bearing: artifact(bearing), road: artifact(road), gameplay: artifact(sha(raw)), settingsSave: artifact(sha(raw)), offlineRecovery: artifact(sha(raw)) } };
    site(row);
    return row;
  });
  return { entry, prefab, sites, readArtifact: async pin => artifacts.get(pin) };
}
/** Change one stored receipt of the first Town. */
const receipt = (index, field, change) => town => { const row = JSON.parse(town.journal), at = row.receipts.at(index), [holder, key] = field === 'outcome' ? [at, 'outcome'] : [at.request, 'evidence'];
  const value = JSON.parse(holder[key]); change(value); holder[key] = JSON.stringify(value); town.journal = JSON.stringify(row); };
const run = change => ({ report }) => change(report), site = change => town => { town.site = change; };

test('only this original, role, contract and both reviewed Towns reach the evidence, and the owner writer refuses an unreviewed row', async () => {
  const unread = { prefab, readArtifact: async () => assert.fail('evidence was read') }, both = Object.keys(reviewedGardenCourtPairs).map(site => ({ scope: { site } }));
  for (const change of [{ canonicalId: 'r4:healers-house:snow:medium:01' }, { sourceVersion: 'f'.repeat(64) }, { role: 'librarian' }, { biome: 'snow' }, { classes: ['city'] }, { classes: ['town', 'city'] },
    { placement: { ...entry.placement, orientations: [2] } }, { source: { ...entry.source, blob: '0'.repeat(40) } }])
    await assert.rejects(verifyReviewedGardenCourt({ ...unread, entry: { ...entry, ...change }, sites: both }), /Only the exact Garden-Court Infirmary/);
  await assert.rejects(verifyReviewedGardenCourt({ ...unread, entry, sites: both, prefab: { ...prefab, evidence: { authoredRole: { artifactSha256: build } } } }), /rest on the original itself/);
  for (const sites of [both.slice(1), [both[0], both[0]], [...both, both[0]], [both[0], { scope: { site: 'civ:surface-v1:27193:-2:-4' } }]])
    await assert.rejects(verifyReviewedGardenCourt({ ...unread, entry, sites }), /Both reviewed Temperate Towns/);
  await assert.rejects(writeOriginalServiceProduction({ entries: [entry] }), /Garden-Court requires the typed two-site/);
});

test('one matching wound, treatment, walk, Save and offline recovery at both Towns is required, and any single change is refused', async () => {
  const runs = [await controlRun('alderreach'), await controlRun('willowford')];
  const pins = await verifyReviewedGardenCourt(review(runs));
  assert.deepEqual([pins.length, pins[2], pins[5]], [6, ...Object.values(reviewedGardenCourtPairs)]);
  for (const [why, [change, reason]] of Object.entries({
    'a smaller heal': [receipt(-1, 'outcome', row => { row.healthAfter = 99; }), /restore full health/], 'another healer': [receipt(-1, 'evidence', row => { row.healerId += 'x'; }), /this healer, at this site/],
    'another patient cell': [receipt(-1, 'evidence', row => { row.point[0]++; }), /this healer, at this site/], 'another wound source': [receipt(2, 'evidence', row => { row.source = 'mob-other'; }), /same stock goblin/],
    'a larger wound': [receipt(2, 'evidence', row => { row.amount = 8; }), /seven-point hit/], 'no wound': [town => { const row = JSON.parse(town.journal); row.receipts.splice(1, 3); town.journal = JSON.stringify(row); }, /real wound must come before/],
    'a second treatment': [town => { const row = JSON.parse(town.journal); row.receipts.push(...row.receipts.slice(-1), ...row.receipts.slice(-1), ...row.receipts.slice(-1)); town.journal = JSON.stringify(row); }, /exactly one treatment/],
    'the other Town\'s health record': [(a, b) => { a.journal = b.journal; }, /different world or ward/], 'the other Town\'s run': [(a, b) => { a.report = b.report; a.journal = b.journal; }, /detached installed run/],
    'only one Town installed': [(_, b) => { b.report.installed = false; }, /detached installed run/], 'a healer off the station': [run(({ warm }) => { warm.healer.actor.position[2]++; }), /authored stop for staff-treatment/],
    'an unfinished shift': [run(({ warm }) => { warm.returned.intent = 'return-to-waiting'; }), /seen to staff-waiting/], 'no commute': [run(({ warm }) => { warm.commute.intent = 'staff-waiting'; }), /seen to walk-to-treatment/],
    'a short walk': [run(({ warm }) => { warm.walkedIn--; }), /whole road and both doors/], 'treatment one cell away': [run(({ warm }) => { warm.beside.offered = true; }), /One cell away/],
    'a patient elsewhere': [run(({ warm }) => { warm.pose.x += 2; }), /stand in the ward/], 'a Creative patient': [run(({ warm }) => { warm.pose.creative = true; }), /in Survival/],
    'treated again at full health': [run(({ warm }) => { warm.again = 'Garden-Court Healer restored 0 health.'; }), /refuse a healthy patient/], 'no Save': [run(report => { report.saved = 'UNSAVED'; }), /Settings Save/],
    'a server still running': [run(report => { report.originClosed = 'still open'; }), /origin stopped/], 'a changed offline record': [run(({ cold }) => { cold.journalSha256 = build; }), /same treatment and workday/],
    'a changed offline workday': [run(({ cold }) => { cold.workdaySha256 = build; }), /same treatment and workday/], 'the same browser': [run(({ cold }) => { cold.startedMs = 1; }), /separate later process/],
    'a page error': [run(report => { report.errors.push('x'); }), /detached installed run/], 'another build': [run(report => { report.manifestSha256 = 'c'.repeat(64); }), /different build/],
    'a moved lot': [site(row => { row.scope.origin = [0, 0, 0]; }), /native pair/], 'another baseline': [site(row => { row.scope.baselineSha256 = build; }), /native pair/], 'reviewed-only authority': [site(row => { row.scope.placementAuthority = 'reviewed-site'; }), /native pair/],
    'a road from the other Town': [(a, b) => { a.site = row => { row.evidence.road.artifactSha256 = b.received.pairSha256; }; }, /native pair/], 'a Save from another run': [site(row => { row.evidence.settingsSave.artifactSha256 = build; }), /one installed run/],
  })) await assert.rejects(verifyReviewedGardenCourt(review(runs, change)), reason, why);
  const lost = review(runs), report = lost.sites[1].evidence.gameplay.artifactSha256, read = lost.readArtifact;
  await assert.rejects(verifyReviewedGardenCourt({ ...lost, readArtifact: async pin => pin === report ? undefined : read(pin) }), /missing or changed/);
});
