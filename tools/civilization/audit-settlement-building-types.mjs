import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { villagePlacementWitnessKey, withVillagePlacementOwner } from '../../src/civilization/placement-owner.mjs';
import { villagePlacementSaveKeys } from '../../src/civilization/placement-save-repair.mjs';
import { encodeVillagePlacementStage, openVillagePlacementStage,
  villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { saveFingerprint } from '../../src/persistence.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, fixture] = process.argv.slice(2);
assert.ok(builder && fixture, 'Pass the pinned Builder checkout and the shared six-building stage');
const parse = async path => JSON.parse(await readFile(path, 'utf8'));
const [{ builderHead, inherited }, { record }, proof] = await Promise.all([
  openPinnedBuilderSources(builder), parse(fixture), parse(new URL(
    '../../docs/developer-checkpoints/evidence/2026-12-04/v292-shared-second-residence-native.json', import.meta.url)),
]);
const digest = createHash('sha256').update(record).digest('hex');
assert.equal(digest, proof.replay.stage.sha256);
const scope = villagePlacementStageScope(record);
const { stage } = openVillagePlacementStage(record, scope);
assert.equal(stage.plots.length, 6);
assert.equal(stage.plots.filter(({ canonicalId }) => inherited.get(canonicalId)?.category === 'house').length, 4);
assert.equal(encodeVillagePlacementStage({ ...stage, plans: stage.plots }), record);

const entries = inherited.query();
const category = /^r[1-4][ab]?:([a-z0-9-]+):[a-z-]+:(small|medium|large):\d+$/;
assert.ok(entries.every(entry => category.exec(entry.canonicalId)?.[1] === entry.category));
const secondTemple = inherited.get('r2:temple:temperate:small:04');
const replaceTheater = plot => inherited.get(plot.canonicalId)?.category === 'theater' ?
  { ...plot, canonicalId: secondTemple.canonicalId, sourceVersion: secondTemple.sourceVersion } : plot;
assert.throws(() => encodeVillagePlacementStage({ ...stage, plans: stage.plots.map(replaceTheater) }),
  /Settlement repeats building type: temple/);

// Model a record made before admission checked building types. Its checksum
// is valid and recovery still recognizes its old bytes.
const envelope = JSON.parse(record);
const raw = JSON.parse(envelope.raw);
raw.plots = raw.plots.map(replaceTheater);
envelope.raw = JSON.stringify(raw);
envelope.checksum = saveFingerprint(envelope.raw);
const legacyRecord = JSON.stringify(envelope);
assert.equal(openVillagePlacementStage(legacyRecord, scope).state, 'verified');

const rows = new Map();
for (const [owner, keys] of Object.entries(villagePlacementSaveKeys(scope.seed))) {
  keys.forEach((key, index) => {
    if (stage.before[owner][index] !== null) rows.set(key, stage.before[owner][index]);
  });
}
const storage = { getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, value),
  removeItem: key => rows.delete(key) };
const locks = { request: (name, options, run) => run({ name, mode: 'exclusive' }) };
const host = { storage, locks, scope, isolated: false, verifyWriteAuthority: () => true };
const before = new Map(rows);
assert.deepEqual(await withVillagePlacementOwner(host, owner => owner.prepare(legacyRecord)),
  { state: 'duplicate-building-type', type: 'temple' });
assert.deepEqual(rows, before);
const key = villagePlacementWitnessKey(scope.seed);
storage.setItem(key, legacyRecord);
await withVillagePlacementOwner(host, owner => {
  assert.equal(owner.read().state, 'prior');
  assert.equal(owner.read().record, legacyRecord);
});
storage.removeItem(key);
await withVillagePlacementOwner(host, async owner => {
  const accepted = await owner.prepare(record);
  assert.equal(accepted.state, 'prior');
  assert.equal(accepted.record, record);
});
assert.equal(storage.getItem(key), record);

console.log(JSON.stringify({ builderHead, catalogTypesVerified: entries.length, site: scope.site,
  exactStageSha256: digest, distinctHouses: 4, duplicateTemples: ['r2:temple:temperate:small:03', secondTemple.canonicalId],
  duplicateTypeRefusedBeforeWrite: true, legacyWitnessReadable: true, originalSixBuildingWitnessAccepted: true }, null, 2));
