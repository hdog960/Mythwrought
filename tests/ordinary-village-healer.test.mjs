import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { deriveHealerStation } from '../src/civilization/healer-station.mjs';
import { ordinaryGardenCourtWorkday } from '../src/civilization/ordinary-garden-court-healer.mjs';
import { includesOrdinaryVillageHealer, ordinaryVillageHealerFor, ordinaryVillageHealerSources, villageHealerAidSource, villageHealerWorkday }
  from '../src/civilization/ordinary-village-healer.mjs';
import { verifyReviewedVillageHealer } from '../tools/civilization/reviewed-village-healer-job.mjs';
import { villageHealerHealthRecord, villageHealerInteriorWalk, verifyVillageHealerTreatment } from '../tools/civilization/village-healer-site.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const readGz = async url => gunzipSync(await readFile(url));
const [small] = ordinaryVillageHealerSources;
const smallBytes = await readGz(new URL('../docs/developer-checkpoints/evidence/2026-12-20/healer-small-01-' + small.sourceVersion + '.json.gz', import.meta.url));
const mediumVersion = '95a5f967619ca2426bafbf546e3797b785eb384672bc62efd0841353a2457e9e';
const mediumBytes = await readGz(new URL('../assets/civilization/seed27193-v55-temperate-town/' + mediumVersion + '.json.gz', import.meta.url));
const plain = value => JSON.parse(JSON.stringify(value));

test('the registered Village healer is the exact Alpha original and its frozen station is the one its bytes derive', () => {
  assert.deepEqual(alphaBuildingScope.originals.find(([id]) => id === small.canonicalId).slice(0, 3), [small.canonicalId, small.sourceVersion, 'alpha']);
  assert.equal(sha(smallBytes), small.sourceVersion);
  const { canonicalId, cells, entranceSteps, ...derived } = deriveHealerStation(JSON.parse(smallBytes));
  assert.deepEqual(plain(derived), plain(small.station));
  assert.equal(small.placementContractSha256, '1356f5be7a06345897376434cabfa0685b9d032a345bb7f34712aca61d3440d2', 'Exact frozen Builder institution contract, turn zero');
  const workday = villageHealerWorkday(small);
  assert.deepEqual([workday.occupation, workday.appearance, workday.publicShift, workday.fixtures, workday.turns],
    ['healer', 'aw:canopy-healer', 0, [], 0]);
  assert.deepEqual(plain(workday.intents), plain(ordinaryGardenCourtWorkday.intents), 'Same healer intents as the working Garden-Court ward');
  assert.equal(villageHealerAidSource, 'civ:village-healer-aid');
  assert.deepEqual(villageHealerHealthRecord({ seed: 7, generator: 'mythwrought-world-ascension-v120' }, 'temperate'),
    ['world:7', 'mythwrought-world-ascension-v120', 'civ:ordinary-temperate-village-player-health']);
});

test('the same derivation reproduces the working Garden-Court door fixtures and patient walk', () => {
  assert.equal(sha(mediumBytes), mediumVersion);
  const station = deriveHealerStation(JSON.parse(mediumBytes));
  assert.deepEqual(plain(station.doorway), { at: [9, 2, 6], facing: 'east', plannedClosure: 'pack2:020' });
  assert.deepEqual(station.patient, [6, 2, 6]);
  // garden-court-town.mjs hand walk: patient cell, back through the ward door, out the front door.
  const handWalk = [[6, 2, 6], [7, 2, 6], [8, 2, 6.1], [9, 2, 6.1], [10, 2, 6.1], [11, 2, 6], [11, 2, 5], [11, 2, 4], [11, 2, 3], [11, 2, 2], [11.1, 2, 1]];
  assert.deepEqual(villageHealerInteriorWalk(station), handWalk);
  const asRow = villageHealerWorkday({ ...small, canonicalId: 'x', station });
  assert.deepEqual(plain(asRow.fixtures), plain(ordinaryGardenCourtWorkday.fixtures.filter(fixture => fixture.pack2)));
  assert.deepEqual(villageHealerInteriorWalk(small.station),
    [[3, 2, 6], [4, 2, 6], [5, 2, 6], [6, 2, 6], [7, 2, 6], [8, 2, 6], [8, 2, 5], [8, 2, 4], [8, 2, 3], [9, 2, 3], [9, 2, 2], [9.1, 2, 1]]);
});

test('only the exact registered version, unturned, is a Village healer', () => {
  const plot = { canonicalId: small.canonicalId, sourceVersion: small.sourceVersion, turns: 0, origin: [0, 0, 0] };
  assert.equal(includesOrdinaryVillageHealer([plot]), true);
  assert.equal(includesOrdinaryVillageHealer([{ ...plot, turns: 1 }]), false);
  assert.equal(includesOrdinaryVillageHealer([{ ...plot, sourceVersion: '0'.repeat(64) }]), false);
  assert.equal(ordinaryVillageHealerFor({ canonicalId: 'r4:healers-house:temperate:medium:01', sourceVersion: mediumVersion }), null,
    'Garden-Court keeps its own Town owner');
});

test('the owner intake refuses before reading anything if the placement contract differs', async () => {
  const entry = { canonicalId: small.canonicalId, sourceVersion: small.sourceVersion, role: 'healer', biome: 'temperate', classes: ['village'], placement: {} };
  const prefab = { subject: { role: 'healer' }, evidence: { authoredRole: { artifactSha256: '0'.repeat(64) } } };
  const reads = [], readArtifact = async artifact => { reads.push(artifact); return null; };
  await assert.rejects(verifyReviewedVillageHealer({ entry, prefab, sites: [], readArtifact }), /catalog placement contract differs/);
  await assert.rejects(verifyReviewedVillageHealer({ entry: { ...entry, role: 'passive-public-access' }, prefab, sites: [], readArtifact }), /one exact Village row/);
  await assert.rejects(verifyReviewedVillageHealer({ entry: { ...entry, classes: ['town'] }, prefab, sites: [], readArtifact }), /one exact Village row/);
  await assert.rejects(verifyReviewedVillageHealer({ entry: { ...entry, canonicalId: 'r4:healers-house:temperate:medium:01', sourceVersion: mediumVersion },
    prefab, sites: [], readArtifact }), /Only a registered Village healers-house/);
  assert.deepEqual(reads, []);
});

// A report shaped as the installed treatment run writes it, for one invented site. It checks the checker; it is not evidence.
function treatmentFixture() {
  const site = 'civ:surface-v1:11:2:3', seed = 11, generator = 'mythwrought-world-ascension-v120';
  const scope = { site, seed, generator }, plot = { canonicalId: small.canonicalId, sourceVersion: small.sourceVersion, turns: 0, origin: [100, 20, 200] };
  const patient = [103, 22, 206], station = [102.5, 22, 206.5], waiting = [108.5, 22, 203.5], healerId = site + ':' + small.key + ':healer';
  const received = { scope, plot, source: small, placementSha256: 'a'.repeat(64), pavedStageSha256: 'b'.repeat(64), pairSha256: 'c'.repeat(64),
    patient, station, waiting, healerId, approach: Array.from({ length: 20 }, (_, index) => [index, 22, 0]) };
  const healer = (intent, position) => ({ id: healerId, registrationRevision: 1, placementRevision: 1, intent, actor: { grounded: true, position } });
  const pose = ([x, feet, z]) => ({ onGround: true, creative: false, seed, x: x + .5, feet, z: z + .5 });
  const receipt = { placementSha256: received.placementSha256, pavedStageSha256: received.pavedStageSha256, plots: [plot] };
  const [worldId, profileId, generation] = villageHealerHealthRecord(scope, 'temperate'), goblin = 'mob-goblin-1';
  const row = (source, evidence, outcome) => ({ request: { source, evidence: JSON.stringify(evidence) }, outcome: JSON.stringify(outcome) });
  const receipts = [row('ordinary-temperate-village:initialize-health', {}, {}),
    row('health:reserve', {}, {}), row('health:event', { kind: 'damage', amount: 7, source: goblin }, { kind: 'damage', healthBefore: 100, healthAfter: 93 }), row('health:clear', {}, {}),
    row(villageHealerAidSource, { clinic: small.canonicalId, sourceVersion: small.sourceVersion, healerId, registrationRevision: 1, placement: received.placementSha256,
      point: patient, sourceRevision: 4 }, { kind: 'heal', healthBefore: 93, healthAfter: 100 })];
  const journal = JSON.stringify({ scope: JSON.stringify([worldId, profileId, generation]), receipts,
    state: JSON.stringify({ settlement: site, health: { health: 100 }, healthPending: null }) });
  const full = 'Your health is already full.', workdaySha256 = 'd'.repeat(64);
  const report = { scope, plot, pairSha256: received.pairSha256, manifestSha256: 'e'.repeat(64), candidateOnly: true, installed: true, admitted: false, errors: [],
    saved: 'World edits verified and saved', originClosed: 'ECONNREFUSED',
    warm: { receipt, goblin, commute: healer('walk-to-treatment', [105, 22, 206]), healer: healer('staff-treatment', station),
      returned: healer('staff-waiting', waiting), pose: pose(patient), walkedIn: 20, walkedOut: 20,
      beside: { healer: healer('staff-treatment', station), pose: pose([104, 22, 206]), treatment: null, offered: false },
      aid: 'Village Healer restored 7 health.', again: full, health: 100, journalSha256: sha(journal), workdaySha256, closedMs: 10 },
    cold: { receipt, healer: healer('staff-treatment', station), pose: pose(patient), again: full, health: 100, journalSha256: sha(journal), workdaySha256,
      fromServiceWorker: true, glError: 0, contextLost: false, startedMs: 11 } };
  return { report, journal, received };
}

test('the installed treatment check accepts the full shape and refuses each missing part', () => {
  const pass = treatmentFixture();
  assert.equal(verifyVillageHealerTreatment(pass), true);
  const refuse = (change, pattern) => {
    const fixture = treatmentFixture();
    change(fixture);
    assert.throws(() => verifyVillageHealerTreatment(fixture), pattern);
  };
  refuse(({ report }) => { report.warm.healer.actor.position = [103.5, 22, 206.5]; }, /derived stop/);
  refuse(({ report }) => { report.warm.returned.intent = 'staff-treatment'; }, /staff-waiting/);
  refuse(({ report }) => { report.cold.healer.registrationRevision = 2; }, /registered healer/);
  refuse(({ report }) => { report.warm.pose.x += 1; }, /treatment room/);
  refuse(({ report }) => { report.warm.beside.treatment = {}; }, /no treatment/);
  refuse(({ report }) => { report.warm.walkedOut = 19; }, /whole road/);
  refuse(({ report }) => { report.saved = 'Saved'; }, /Settings Save/);
  refuse(({ report }) => { report.originClosed = 'still open'; }, /origin stopped/);
  refuse(({ report }) => { report.cold.workdaySha256 = 'f'.repeat(64); }, /same treatment and workday/);
  refuse(({ report }) => { report.cold.startedMs = 9; }, /separate later process/);
  refuse(({ report }) => { report.warm.aid = 'Garden-Court Healer restored 7 health.'; }, /one treatment/);
  refuse(fixture => { fixture.journal = fixture.journal.replace('"healthAfter\\":93', '"healthAfter\\":92'); }, /raw health record/);
  refuse(fixture => { fixture.received = { ...fixture.received, healerId: 'other' }; }, /registered healer/);
  refuse(fixture => {
    const raw = JSON.parse(fixture.journal);
    raw.receipts.at(-1).request.source = 'civ:garden-court-aid';
    fixture.journal = JSON.stringify(raw);
    fixture.report.warm.journalSha256 = fixture.report.cold.journalSha256 = sha(fixture.journal);
  }, /exactly one treatment/);
  refuse(fixture => {
    const raw = JSON.parse(fixture.journal);
    raw.scope = JSON.stringify(['world:11', 'mythwrought-world-ascension-v120', 'civ:ordinary-temperate-town-player-health']);
    fixture.journal = JSON.stringify(raw);
    fixture.report.warm.journalSha256 = fixture.report.cold.journalSha256 = sha(fixture.journal);
  }, /different world or ward/);
});
