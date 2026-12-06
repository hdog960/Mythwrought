import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { readVillagePlacementSave, villagePlacementSaveKeys } from '../../src/civilization/placement-save-repair.mjs';
import { encodeVillagePlacementStage, inspectVillagePlacementStage, openVillagePlacementStage,
  repairVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { saveFingerprint } from '../../src/persistence.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../../src/seeds.mjs';

const [input] = process.argv.slice(2);
assert.ok(input, 'Pass the exact second-town residence fixture');
const { record } = JSON.parse(await readFile(input, 'utf8'));
const evidence = JSON.parse(await readFile(new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-04/civ-v39-second-town-residence-native.json', import.meta.url), 'utf8'));
assert.equal(createHash('sha256').update(record).digest('hex'), evidence.residence.stage.sha256);
const scope = villagePlacementStageScope(record);
assert.equal(scope.site, evidence.site);
const { stage } = openVillagePlacementStage(record, scope);
assert.equal(encodeVillagePlacementStage({ ...stage, plans: stage.plots }), record);

// Only the directory is extended in this codec audit. The physical images
// remain those of the five genuinely qualified buildings in the input.
const plansAt = count => [...stage.plots, ...Array.from({ length: count - stage.plots.length }, (_, index) => ({
  canonicalId: `stage-audit:plot:${index + 1}`, sourceVersion: stage.plots[0].sourceVersion,
  origin: [index, 8, index], turns: 0,
}))];
function encode(site, count) {
  return encodeVillagePlacementStage({ ...stage, site, plans: plansAt(count) });
}
function roundTrip(site, count) {
  const packed = encode(site, count);
  assert.equal(JSON.parse(packed).version, 6);
  assert.deepEqual(openVillagePlacementStage(packed, { ...scope, site }), {
    state: 'verified', stage: { ...stage, site, plots: plansAt(count) },
  });
  return packed;
}

const town = roundTrip(scope.site, 12);
assert.ok(town.length < record.length);
const townLimit = roundTrip(scope.site, 16);
assert.throws(() => encode(scope.site, 17), /scope/);
const citySite = `civ:surface-v1:${scope.seed}:0:3`;
const cityLimit = roundTrip(citySite, 30);
assert.throws(() => encode(citySite, 31), /scope/);
assert.throws(() => encode(`civ:surface-v1:${scope.seed}:-4:-3`, 9), /scope/);
assert.equal(openVillagePlacementStage(town, { ...scope, site: citySite }).state, 'foreign-stage');
const broken = JSON.parse(town);
const body = JSON.parse(broken.raw);
assert.ok(Array.isArray(body.staged.base[0]));
body.staged.base[0][0] = stage.before.base[0].length + 1;
broken.raw = JSON.stringify(body);
broken.checksum = saveFingerprint(broken.raw);
assert.equal(openVillagePlacementStage(JSON.stringify(broken), scope).state, 'invalid-stage');

const bytes = new Map([[SELECTED_SEED_KEY, String(scope.seed)]]);
for (const [owner, keys] of Object.entries(villagePlacementSaveKeys(scope.seed))) {
  keys.forEach((key, index) => bytes.set(key, stage.staged[owner][index]));
}
const storage = {
  getItem: key => bytes.get(key) ?? null,
  setItem: (key, value) => bytes.set(key, value),
  removeItem: key => bytes.delete(key),
};
storage.setItem(worldSlotKey(scope.seed), stage.before.base[0]);
assert.equal(inspectVillagePlacementStage(storage, town, scope).state, 'journal-recoverable');
assert.deepEqual(repairVillagePlacementStage(storage, town, scope, () => false), { ok: false, state: 'write-authority' });
assert.deepEqual(repairVillagePlacementStage(storage, town, scope, () => true), { ok: true, state: 'staged', repaired: true });
assert.deepEqual(readVillagePlacementSave(storage, scope.seed), stage.staged);

console.log(JSON.stringify({ scope, physicalBuildings: stage.plots.length, legacyFormat: JSON.parse(record).version,
  legacyBytes: Buffer.byteLength(record), cohortFormat: JSON.parse(town).version, town12Bytes: Buffer.byteLength(town),
  town16Bytes: Buffer.byteLength(townLimit), city30Bytes: Buffer.byteLength(cityLimit), originalImagesExact: true,
  cityAndTownMaximumsEnforced: true, villageLimitEnforced: true, foreignScopeRefused: true,
  malformedSpanRefused: true, exactJournalRepair: true }, null, 2));
